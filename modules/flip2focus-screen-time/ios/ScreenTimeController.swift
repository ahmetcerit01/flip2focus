import DeviceActivity
import FamilyControls
import Foundation
import ManagedSettings

/// Owns every Screen Time side effect for the main app process: requesting
/// Family Controls authorization, presenting Apple's real activity picker,
/// applying/clearing the ManagedSettings shield, and scheduling the
/// DeviceActivityMonitor interval that lets the shield clear itself even
/// when this app is not running. FamilyActivitySelection itself never
/// crosses the JS bridge — only a selected-app count does.
@MainActor
final class ScreenTimeController {
    static let shared = ScreenTimeController()

    private let activityCenter = DeviceActivityCenter()

    /// Sessions longer than this are treated as open-ended (Free Focus):
    /// the shield is applied immediately but no DeviceActivitySchedule is
    /// registered, since DeviceActivitySchedule expresses a time-of-day
    /// window rather than an arbitrary far-future timestamp. Manual end or
    /// app-relaunch reconciliation clears these instead.
    private let maxScheduledSessionSeconds: Double = 20 * 60 * 60

    func requestAuthorization() async -> String {
        do {
            try await AuthorizationCenter.shared.requestAuthorization(for: .individual)
        } catch {
            // Authorization can also have been granted/denied by a prior
            // request; fall through and report the resulting status either way.
        }
        return await currentAuthorizationStatus()
    }

    func currentAuthorizationStatus() async -> String {
        switch AuthorizationCenter.shared.authorizationStatus {
        case .notDetermined:
            return "notDetermined"
        case .denied:
            return "denied"
        case .approved:
            return "approved"
        @unknown default:
            return "notDetermined"
        }
    }

    func presentActivityPicker() async -> Int {
        let selection = await ActivityPickerPresenter.shared.present()
        Flip2FocusShared.saveSelection(selection)
        return Flip2FocusShared.selectedCount(selection)
    }

    func selectedCount() async -> Int {
        Flip2FocusShared.selectedCount(Flip2FocusShared.loadSelection())
    }

    /// DeviceActivity rejects schedules shorter than 15 minutes
    /// (`DeviceActivityCenter.MonitoringError.intervalTooShort`).
    private let minScheduledSessionSeconds: Double = 15 * 60

    /// Returns how the shield will be cleared:
    /// - "scheduled": the DeviceActivityMonitor extension clears it at the end
    ///   time even if the app is suspended/killed.
    /// - "appManaged": shield is applied but there is no OS-level auto-clear
    ///   (open-ended Free Focus, sessions < 15 min, or scheduling failed). It
    ///   is cleared when the app is next foregrounded after the end time.
    /// - "notAuthorized" / "noSelection": nothing was shielded.
    func startShielding(sessionId: String, endsAt: Double) async -> String {
        guard AuthorizationCenter.shared.authorizationStatus == .approved else { return "notAuthorized" }
        let selection = Flip2FocusShared.loadSelection()
        guard Flip2FocusShared.selectedCount(selection) > 0 else { return "noSelection" }

        Flip2FocusShared.applyShield(selection: selection)
        activityCenter.stopMonitoring([Flip2FocusShared.deviceActivityName])

        let endDate = Date(timeIntervalSince1970: endsAt / 1000)
        let secondsUntilEnd = endDate.timeIntervalSinceNow
        // A session that was *planned* as ≥15 min is already a few hundred ms
        // short of 15 min by the time we get here, so allow a small slack and
        // stretch the monitoring interval (never shorten it) to the 15-minute
        // minimum. The shield therefore can only outlive the session by under
        // a minute if the app is dead; it can never lift early.
        let minimumSlackSeconds = minScheduledSessionSeconds - 60
        let schedulable = secondsUntilEnd >= minimumSlackSeconds && secondsUntilEnd <= maxScheduledSessionSeconds

        guard schedulable else {
            Flip2FocusShared.setActiveSession(id: sessionId, endsAt: secondsUntilEnd > 0 && secondsUntilEnd <= maxScheduledSessionSeconds ? endsAt : nil)
            return "appManaged"
        }

        Flip2FocusShared.setActiveSession(id: sessionId, endsAt: endsAt)
        let calendar = Calendar.current
        // The monitor works at minute granularity: round the end UP so the
        // shield never lifts before the session is actually over, and make
        // sure the interval is at least the 15-minute DeviceActivity minimum.
        let minimumEnd = Date().addingTimeInterval(minScheduledSessionSeconds + 1)
        let latestEnd = max(endDate, minimumEnd)
        let roundedEnd = Date(timeIntervalSince1970: (latestEnd.timeIntervalSince1970 / 60).rounded(.up) * 60)
        let startComponents = calendar.dateComponents([.hour, .minute, .second], from: Date())
        let endComponents = calendar.dateComponents([.hour, .minute, .second], from: roundedEnd)
        let schedule = DeviceActivitySchedule(intervalStart: startComponents, intervalEnd: endComponents, repeats: false)
        do {
            try activityCenter.startMonitoring(Flip2FocusShared.deviceActivityName, during: schedule)
            return "scheduled"
        } catch {
            return "appManaged"
        }
    }

    func stopShielding() async {
        activityCenter.stopMonitoring([Flip2FocusShared.deviceActivityName])
        Flip2FocusShared.clearShield()
        Flip2FocusShared.clearActiveSession()
    }

    /// Developer reset: clears every ManagedSettings store this app can touch.
    func resetAllShields() async {
        activityCenter.stopMonitoring()
        Flip2FocusShared.clearShield()
        ManagedSettingsStore().clearAllSettings()
        Flip2FocusShared.clearActiveSession()
    }

    func shieldState() async -> [String: Any] {
        let defaults = Flip2FocusShared.sharedDefaults
        return [
            "active": Flip2FocusShared.isShieldingActive(),
            "sessionId": defaults?.string(forKey: Flip2FocusShared.Keys.activeSessionID) ?? "",
            "endsAt": defaults?.double(forKey: Flip2FocusShared.Keys.activeSessionEndsAt) ?? 0,
            "monitoring": !activityCenter.activities.isEmpty,
        ]
    }
}
