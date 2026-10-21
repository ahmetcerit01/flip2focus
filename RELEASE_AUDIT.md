# Flip2Focus v1.0 — Release Audit

> **Güncelleme (2026-10-22, düzeltme turu):** Aşağıdaki bölüm 0 uygulanan düzeltmeleri ve güncel durumu özetler. Eski bölümlerde "düzeltildi" işaretli maddeler için bölüm 0 geçerlidir.

## 0. Düzeltme turu sonucu

**Güncel hazırlık skoru: 68 / 100** (kod/uyumluluk tarafı yükseldi; dış konfigürasyon engelleri aynı).

### Tamamlanan düzeltmeler
| # | Düzeltme | Kanıt |
|---|---|---|
| 1 | About/Help yer tutucu metinleri kaldırıldı. Merkezi yapılandırma: `src/config/legal.ts` (`PRIVACY_POLICY_URL`, `TERMS_OF_USE_URL`, `SUPPORT_URL`, `SUPPORT_EMAIL`). Değer yoksa ilgili satır **gizlenir**, sahte URL yok. Ortak açıcı `src/lib/openLink.ts`. | `about.tsx`, `help.tsx`, `legal.ts`; `npm run release:check` eksikleri listeler |
| 2 | Paywall/onboarding Pro listesi yalnızca çalışan 3 özellik: Sınırsız odak seansı, Serbest Odak, Özel süre. "Tam seans geçmişi" ve "Öncelikli destek" kaldırıldı (EN/TR). | `proFeatures.ts`, `en.ts`/`tr.ts`; i18n testi uzunluk=3 doğrular; simülatörde paywall görüntüsü |
| 3 | Kaldırma/ekran kilidi metinleri gerçek iOS davranışına göre yeniden yazıldı (EN/TR): ekran açıkken tolerans; kilitli/askıdayken algılanamaz, süreli seans devam eder, uygulamalar süre dolana/bitirene kadar engelli. | `help.step3.body`, `help.faq2.a` |
| 4 | Özel süre minimumu 15 dk (`duration-sheet.tsx`). **Ek gerçek hata bulundu ve düzeltildi:** planlanan 15 dk'lık seans, `startShielding` çağrıldığında 15 dk'nın birkaç yüz ms altında kaldığı için OS zamanlamasına hiç girmiyordu. `ScreenTimeController.swift` artık ≥14 dk kalan seansta aralığı 15 dk asgariye **uzatır** (hiçbir zaman kısaltmaz; shield erken kalkmaz, uygulama ölüyse en fazla ~1 dk geç kalkar). | Swift dosyaları `swiftc -typecheck` (iphonesimulator SDK) hatasız; **cihazda doğrulanmadı** |
| 5 | `NSMotionUsageDescription` açık metin + EN/TR `InfoPlist.strings`; `app.json` expo-sensors eklentisi ve `src/locales/tr.json` aynı metinle (prebuild tutarlılığı). | `Info.plist`, `Supporting/{en,tr}.lproj/InfoPlist.strings` (plutil OK) |
| 6 | `eas.json`: `development` (dev client, Debug), `development-simulator`, `preview` (internal, Release), `production` (store, Release, autoIncrement, remote sürüm). Gizli değer yok; `EXPO_PUBLIC_*` EAS environment'ından gelmeli. | `eas.json` |
| 7 | DEV özellikleri Release paketinde doğrulandı (`expo export` → Hermes bytecode `strings` taraması, `__DEV__=false`): "DEV — Unlock Pro", "Developer Tools", "Dev only" **yok**. **Ek bulgu:** `dev-tools.tsx` ve `motion-debug.tsx` dosya-rota olduğu için pakette kalıyordu ve `motion-debug` korumasızdı (derin bağlantıyla erişilebilirdi). Uygulamalar `src/dev/` altına taşındı; rota dosyaları `if (__DEV__) require(...)` sarmalayıcı oldu → ikinci taramada "Motion Diagnostics", "Force Pro/Free" **0**. Dev mağaza metotları (`devComplete…`, `devSimulateCompletion`) artık `!__DEV__`'de çalışmaz. Debug simülatörde dev-tools hâlâ açılıyor. | export taramaları, simülatör görüntüsü |
| 8 | RevenueCat yapılandırması yokken Premium: `isPro=false` (`purchasesStore.refreshEntitlement` → bilgi yok → false); `effectiveEntitlement` dev override yalnızca `__DEV__`. Bozuk satın alma ekranı: üretimde ölü/disabled CTA artık yok (yalnızca yükleniyor göstergesi), "Restore" yalnızca yapılandırılmışken görünür, Ayarlar'da "Pro/Restore" bölümü yapılandırma yoksa gizli, mesaj "Flip2Focus Pro şu anda kullanılamıyor…". Debug simülatörde Pro kilitli ve Restore gizli görüldü. | `paywall.tsx`, `settings.tsx`; **üretim görünümü Release'de görsel doğrulanmadı** (disk doldu, aşağıya bak) |
| 9 | tsc ✔, eslint ✔, 31/31 test ✔, hardcoded-string denetimi ✔. | komut çıktıları |
| 10 | 98 commit'siz dosya incelendi, **hiçbiri silinmedi/ezilmedi**; commit planı bölüm 14'te. | `git status` |

### Doğrulanamayanlar / sınırlar (dürüst durum)
- **iOS Release build tekrarı yapılamadı:** Mac'te disk neredeyse doluydu (<1 GB boş), Release derlemesi ve ardından Debug yeniden derlemesi `ENOSPC` ile düştü. Önceki turda Release (imzasız) derleme başarılıydı; bu turdaki Swift değişikliği yalnızca `swiftc -typecheck` ile doğrulandı. **Disk alanı açıldıktan sonra Release derlemesi tekrarlanmalı.** (Başarısız Debug yazımı yerel DerivedData'daki `.app`'i bozmuş olabilir; sonraki derleme onarır.)
- Üretim paywall/Ayarlar görünümü yalnızca kod + bundle taramasıyla doğrulandı; Debug'ta `__DEV__` bu dalları farklı gösterir.
- About/Help'te yeni link satırları görsel olarak doğrulanmadı (env tanımsız → satırlar gizli; bu beklenen durum).
- Hâlâ **fiziksel cihaz testi yok** (flip, timer, Screen Time shield, bildirim, satın alma).
- Free Focus ve 15 dk altı/uygulama-yönetimli durumlarda shield, uygulama ölüyse bir sonraki öne gelişe/manuel bitişe kadar kalır (OS bunu zamanlayamaz; Free Focus için kaçınılmaz).
- ~~Onboarding "Pro" adımı yapılandırma yokken ölü ekran gösteriyordu~~ → bölüm 15'te düzeltildi.

### Kalan engeller (güncel)
1. Family Controls **Distribution** izni + 3 dağıtım profili (Apple).
2. RevenueCat public key + App Store Connect ürünleri + offering/`pro` entitlement. (`npm run release:check` bunu raporlar.)
3. Privacy Policy URL + Support URL (+ isteğe bağlı e-posta) — artık yalnızca env değeri eksik; kod hazır.
4. Fiziksel cihaz testi.
5. Release derlemesinin disk açıldıktan sonra yeniden doğrulanması ve imzalı arşivde entitlement kontrolü.

### Senden gerekenler
- Gerçek Privacy Policy ve Support URL'lerini (ve varsa destek e-postası) ver; `.env.local` / EAS environment'a `EXPO_PUBLIC_PRIVACY_POLICY_URL`, `EXPO_PUBLIC_SUPPORT_URL`, `EXPO_PUBLIC_SUPPORT_EMAIL` olarak yazılacak.
- RevenueCat **public** iOS key'i (`appl_…`).
- Apple: Family Controls Distribution talebi; App Store Connect: abonelik ürünleri; RevenueCat: offering.
- Mac'te disk alanı aç (≥10 GB) ve fiziksel iPhone ile test turu.
- Commit planına (bölüm 14) onay.

---

Tarih: 2026-10-22 · Branch: `feat/flip2focus-mvp` · Denetim yalnızca okuma/doğrulama içindir; bu denetim sırasında kodda **hiçbir düzeltme yapılmadı**, hiçbir şey yüklenmedi veya gönderilmedi.

Kanıt düzeyleri: **DOĞRULANDI** = komutla/simülatörde gözlendi · **TEST EDİLMEDİ** = kod var, çalıştığı gösterilmedi · **KISMİ** · **EKSİK** · **BOZUK**.
Fiziksel iPhone'da hiçbir test yapılmadı. Aşağıda "cihazda doğrulandı" ifadesi hiçbir satırda yoktur.

---

## 1. Hazırlık skoru: 55 / 100

| Alan | Puan | Not |
|---|---|---|
| Kod kalitesi / çekirdek akış | 80/100 | tsc, eslint, 31 test temiz; Debug + Release (imzasız) derleniyor |
| Screen Time (native) | 60/100 | Kod tam, **dağıtım izni yok**, cihazda hiç denenmedi |
| Monetizasyon | 35/100 | SDK ve akış var; **anahtar, ürünler, offering yok** → paywall ölü |
| Mağaza uyumluluğu | 40/100 | Gizlilik/Destek URL'si yok, ekranlarda yer tutucu metin var |
| Yayın altyapısı | 40/100 | `eas.json` yok, dağıtım profili yok, 93 dosya commit'siz |

**Sonuç:** Şu an App Review'a gönderilemez. Engellerin hepsi dış konfigürasyon (Apple/RevenueCat/URL) ve birkaç küçük kod/metin düzeltmesidir; mimariyi yeniden yazmak gerekmiyor.

---

## 2. Özellik durumu tablosu

| Özellik | Durum | Kanıt | Gerekli aksiyon |
|---|---|---|---|
| TypeScript | DOĞRULANDI | `npx tsc --noEmit` hatasız | — |
| ESLint | DOĞRULANDI | `npx eslint .` hatasız (önceki 2 hata giderilmişti) | — |
| Birim testleri | DOĞRULANDI | `npm test`: 31/31 geçti (flip state machine, session outcome, streak, i18n, paywall metni) | Entegrasyon/UI testi yok (bkz. §8) |
| Debug derleme + simülatör | DOĞRULANDI | `xcodebuild` Debug → BUILD SUCCEEDED; "Flip2Focus QA" simülatöründe açıldı | — |
| Release derleme (imzasız) | DOĞRULANDI | `xcodebuild -configuration Release -destination generic/platform=iOS CODE_SIGNING_ALLOWED=NO` → BUILD SUCCEEDED; 2 uzantı gömülü, sürüm 1.0.0 (1) | İmzalı arşiv denenmedi (profil yok) |
| Onboarding (7 adım + Screen Time) | KISMİ | `src/app/onboarding/*`, `src/components/onboarding/scenes/*`; simülatörde splash + 1. adım görüldü | Adım 2–7, Screen Time ekranı ve geri dönüş yolları elle sürülmedi |
| Onboarding kalıcılığı | TEST EDİLMEDİ | `src/app/index.tsx` → `onboardingComplete` (AsyncStorage persist, `settingsStore.ts`) | Cihazda: kapat/aç ve güncelleme sonrası döngü yok mu |
| Flip algılama (başlat) | KISMİ | `flipStateMachine.ts` (unarmed→idle→candidate→1 sn→fired) + testleri geçti; `useFlipToStartDetector.ts` yalnızca ön planda | **Gerçek cihazda hiç denenmedi**; eşikler (`motionEngine.ts` `FLIP_THRESHOLDS`) sahada kalibre edilmedi |
| Bırakma/kaldırma (pickup → grace) | KISMİ | `usePickupDetector.ts` yalnızca Active ekran açık/ön planda çalışır | Bkz. §5 — ekran kilitlenince algılanamaz |
| Odak zamanlayıcı (başlat/bitir) | KISMİ | `focusStore.ts`, `sessionRepository.ts` (SQLite), zaman `targetEndAt` zaman damgasından hesaplanıyor (sürüklenme yok) | Cihazda: arka plan, kilit, uygulama sonlandırma |
| Duraklat/Devam | EKSİK | Yok; yalnızca "grace" (kaldırınca 5 sn tolerans) ve "Resume" (interrupted sonrası yeni seans) var | Ürün kararı: v1.0'da gerekmiyorsa metinlerde vaat edilmemeli |
| Kısa/uzun mola | KISMİ | Tek sabit 5 dk mola (`BREAK_SECONDS`), yalnızca Summary'den manuel başlıyor (`summary.tsx`) | Ürün kararı |
| Özel süre | DOĞRULANDI (UI) | `duration-sheet.tsx` 10–180 dk, Pro kapısı `useStartSession.ts`; simülatörde sheet görüldü | **15 dk altı seansta shield otomatik kalkmaz** (bkz. §5) |
| Seans tamamlanma / yeniden açılış | TEST EDİLMEDİ | `reconcileOnLaunch/Foreground`, `isTimedSessionExpired` (unit test var) | Cihazda uygulamayı öldürüp süre dolunca aç |
| Geçmiş / istatistik | KISMİ | `statsStore.ts`, `history.tsx`, `streakEngine.ts` (test var); gün/hafta/ay segmentleri simülatörde (boş durum) görüldü | Dolu veriyle ekran doğrulanmadı; hesaplar yalnızca unit düzeyinde |
| Yerel kalıcılık | DOĞRULANDI (kısmen) | SQLite `flip2focus.db` simülatör konteynerinde var; dil ayarı AsyncStorage'dan okundu | Çökme/yarıda kesme senaryosu cihazda yok |
| Bildirimler (yerel) | TEST EDİLMEDİ | `notificationsService.ts` (odak/mola bitişi, TR/EN) | Cihazda izin + teslim; arka planda tetiklenme |
| Kimlik doğrulama / hesap | MEVCUT DEĞİL (tasarım gereği) | Hesap/backend yok → hesap silme gerekmez | Gizlilik metni bunu net söylemeli |
| Lokalizasyon EN/TR | DOĞRULANDI (simülatör) | `src/i18n/*`, TR ve EN cihaz dilinde ekran görüntüleri; kalıcı dil seçimi okundu | Dil seçiciye dokunarak canlı geçiş otomatik doğrulanamadı |
| Ayarlar | DOĞRULANDI (görsel) | TR/EN ekran görüntüleri | Dokunma akışları otomatik test edilemedi |
| RevenueCat SDK + akış | TEST EDİLMEDİ | `react-native-purchases@9.15.2`; `purchasesService.ts`, `purchasesStore.ts`; Podfile.lock'ta RevenueCat 5.67.1 | Anahtar yok → hiç başlatılmadı (§4) |
| Paywall | KISMİ | `paywall.tsx`: fiyat `product.priceString`, dönem, yenileme metni, Restore, Terms/Privacy bağlantıları; ürünsüz simülatörde "Satın alma kullanılamıyor" gösteriyor | Ürünlerle gerçek test yok; Privacy URL boş |
| AdMob | EKSİK | SDK/ID/consent yok; yalnızca `src/features/ads/shouldShowAds.ts` iskeleti (kullanılmıyor) | v1.0 için güvenle devre dışı (§4) |
| Screen Time (Family Controls / Managed Settings / DeviceActivity) | KISMİ | Modül + 2 uzantı mevcut ve derleniyor (§3) | **Dağıtım izni yok, cihaz testi yok** |
| Geliştirici özellikleri | KISMİ | §6 | Üretim paketinden arındırma doğrulaması |
| `eas.json` / EAS | EKSİK | Dosya yok | Karar: Xcode arşivi ya da EAS (§9) |

---

## 3. Screen Time durumu (kesin)

**Kod / mimari — mevcut:**
- `FamilyControls`: `AuthorizationCenter.requestAuthorization(for: .individual)`, durum okuma — `modules/flip2focus-screen-time/ios/ScreenTimeController.swift`.
- Kullanıcı uygulama seçimi: Apple'ın `FamilyActivityPicker` sunumu (`ActivityPickerPresenter.swift`, `ActivityPickerSheet.swift`); seçim JS'e geçmiyor, yalnızca sayı geçiyor.
- `ManagedSettings`: shield uygulama/temizleme `Flip2FocusShared.swift`.
- `DeviceActivity`: seans ≥15 dk ve ≤20 saat ise `DeviceActivitySchedule` kaydediliyor; `Flip2FocusMonitor` uzantısı `intervalDidEnd`'de shield'i temizliyor — uygulama ölse bile OS düzeyinde.
- `ShieldConfiguration` uzantısı: `ios/Flip2FocusShield/ShieldConfigurationExtension.swift` (özel kalkan ekranı).
- Yeniden açılışta tutarlılık: `reconcileShield` (`focusStore.ts`) yetim shield'i temizliyor, düşmüş shield'i geri uyguluyor.
- Native uzantılar gerekli ve eklenmiş: `Flip2FocusMonitor`, `Flip2FocusShield` (hedefler pbxproj'da; Release derlemesinde `PlugIns/` altında).

**Entitlement / izin durumu:**
- `com.apple.developer.family-controls` + App Group `group.com.ahmetcerit.flip2focus` üç hedefte de entitlements dosyalarında var.
- **Geliştirme:** Bu Mac'te üç bundle ID için "iOS Team Provisioning Profile" (geliştirme) var; üçünde `family-controls`, App Group, `get-task-allow` var; son kullanma 2027-10-19; 1 kayıtlı cihaz. → Cihaza geliştirme yüklemesi mümkün görünüyor (denenmedi).
- **Dağıtım:** `Apple Distribution: Ahmet Cerit (2J56XX8UHL)` sertifikası anahtar zincirinde var, **ancak flip2focus için hiçbir dağıtım ("Store") profili yok**. Bu, Family Controls (Distribution) iznin henüz verilmediği/profile yansımadığı anlamına gelir. **Doğrulanmadı: Apple'da talebin durumu** (Capability Requests ekranını yalnızca sen görebilirsin).
- Üç bundle ID (`com.ahmetcerit.flip2focus`, `.DeviceActivityMonitor`, `.ShieldConfiguration`) için ayrı ayrı gerekli.

**Fiziksel iPhone:** Shield'in gerçekten uygulama kilitlediği, seçicinin açıldığı, uzantının süre sonunda temizlediği **hiç test edilmedi**. Simülatör Family Controls'u desteklemez (Blocked Apps ekranı "izin gerekli" gösterdi).

**Bilinen sınırlar (kodda mevcut):**
1. Seans < 15 dk veya Free Focus ise OS otomatik temizliği yok ("appManaged"); shield uygulama bir sonraki öne gelişinde veya manuel bitişte kalkar. Özel süre minimumu 10 dk (`duration-sheet.tsx`) → 10–14 dk Pro seansta uygulama kapalıyken süre dolsa da uygulamalar kilitli kalabilir.
2. DeviceActivity zaman aralığı dakika granülaritesinde ve yukarı yuvarlanıyor (kasıtlı).
3. Uygulama askıdayken kaldırma algılanamaz (iOS sınırı).

**Kalan iş:** Dağıtım izni → dağıtım profilleri → imzalı arşivde entitlement doğrulaması → fiziksel cihazda uçtan uca test → (1) için minimum süre/kopya kararı.

---

## 4. Monetizasyon durumu

**RevenueCat**
- SDK kurulu, başlatma `purchasesStore.init()` (`useAppBootstrap` içinden arka planda), `Purchases.configure` yalnızca anahtar varsa (`purchasesService.ts`).
- Anahtar: `EXPO_PUBLIC_REVENUECAT_IOS_KEY` → **tanımlı değil** (`.env*` yok). Repoda gizli anahtar taraması temiz (`appl_`/`sk_` bulunmadı).
- Entitlement kimliği kodda `pro` (`src/config/purchases.ts`). Dashboard'daki kimlikle birebir eşleşmeli — **doğrulanamadı**.
- Offering: kod `offerings.current` okuyor ve `ANNUAL` paketi varsayılan seçiyor. Offering/paket yapılandırması **doğrulanamadı** (dashboard erişimi yok).
- Ürün kimlikleri: kodda yok (RevenueCat paketlerinden geliyor) → uydurulmadı. App Store Connect'te aylık/yıllık ürünler **doğrulanamadı**.

**Premium güvenliği (kanıtlı):**
- Premium yalnızca `customerInfo.entitlements.active['pro']` ile veriliyor (`customerInfoHasPro`). Satın alma ve restore sonrası + uygulama öne gelince yeniden okunuyor; anlık listener var → Free↔Pro geçişi ve süre dolumu aynı yoldan yayılıyor (`purchasesStore.ts`, `_layout.tsx`).
- Sahte premium yalnızca `__DEV__`: `effectiveEntitlement.ts` (`devProOverride` yalnızca dev'de etkili, kalıcı değil), `paywall.tsx` "DEV — Unlock Pro" düğmesi `__DEV__` içinde. Üretim derlemesinde sabit kodlu premium **görülmedi** (kod incelemesi; Release paketinde metin taraması yapılmadı).
- Satın alma Apple IAP'yi RevenueCat üzerinden kullanıyor (`Purchases.purchasePackage`, `restorePurchases`). Gerçek satın alma hiç denenmedi.

**Paywall uyumluluğu (kod):** fiyat/dönem StoreKit `priceString` (sabit fiyat yok); yenileme/iptal açıklaması; Restore; Terms/Privacy bağlantısı. **Eksik:** Privacy URL boş (`src/config/legal.ts`), bu yüzden bağlantı "kullanılamıyor" uyarısı veriyor.

**Paywall vaatleri ile gerçek kapılar uyuşmuyor** (`proFeatures.ts` vs `useStartSession.ts`):
- Kapı VAR: sınırsız seans (ücretsiz günlük 3), Serbest Odak, Özel süre.
- Kapı YOK: "Tam seans geçmişi" (Geçmiş ekranı herkese tüm kayıtları gösteriyor), "Öncelikli destek" (destek kanalı hiç yok). → yanıltıcı Pro vaadi riski.

**AdMob:** Tamamen yok (SDK, App ID, birim kimliği, UMP/ATT). v1.0'da **güvenle çıkarılabilir**: çekirdek deneyimi etkilemiyor, ATT/izleme beyanı gerekmiyor (`NSPrivacyTracking=false`). Çıkarırsan paywall/mağaza metinlerinde "reklamsız" vaadi **verme**. Sonradan eklenirse `shouldShowAds()` kapısı hazır; ayrıca UMP consent + ATT gerekir.

---

## 5. Çekirdek işlevsellik değerlendirmesi (dürüstlük)

- Flip ile başlatma **yalnızca Home ön plandayken** çalışır (iOS arka planda hareket verisi vermez). Help SSS bunu doğru söylüyor ("uygulama açık ve Ana Sayfa ekranda olmalı").
- Seans başladıktan sonra uygulama **ekran kilidini engellemiyor** (keep-awake yok). Telefon yüzüstü ~30 sn sonra kilitlenir → uygulama askıya alınır → **kaldırma algılanamaz**; süre zaman damgasıyla doğru işler, shield OS düzeyinde sürer. Sonuç: telefon kilitliyken kaldırılıp tekrar konsa bile seans "kesildi" sayılmaz. Help metni (“Picking the phone up briefly gives you a short grace period…”) bunu "ekran açıkken" diye belirtmiyor → **vaat fazla geniş**. Çözüm: metni dürüstleştir veya keep-awake kararı ver (pil etkisi).
- Yanlış tetiklemeye karşı: "unarmed" ön koşulu (zaten yüzüstü başlayan telefon tetiklemez), 1 sn stabil bekleme, tek ateşleme — **birim testlerle doğrulandı**; sensör gürültüsü/eşikler gerçek cihazda **doğrulanmadı**.
- Zaman hesabı: `targetEndAt` mutlak zaman → arka plan/yeniden açılış mantığı kodda doğru görünüyor, **cihazda test edilmedi**.

---

## 6. Geliştirici özelliklerinin temizliği

Hepsi `__DEV__` ile korunuyor; üretim kullanıcısı bunlara ulaşamaz (kod incelemesi). **Release paketinde taranmadı** (bundle içi metin doğrulaması önerilir).

| Öğe | Konum | Durum |
|---|---|---|
| Developer Tools ekranı (Pro override, shield reset) | `settings/dev-tools.tsx`, `_layout.tsx:97`, ayrıca ekran içi `Redirect` koruması | Güvenli; ekran dosyası pakette kalır |
| Motion Diagnostics | `settings/motion-debug.tsx`, `_layout.tsx` (`__DEV__`) | Güvenli |
| About'taki dev bağlantıları | `settings/about.tsx:55` `__DEV__` | Güvenli |
| Paywall "DEV — Unlock Pro" | `paywall.tsx:197` `__DEV__` | Güvenli |
| Görsel test rotaları | `?visualTest=` (`active/complete/summary/interrupted`) `__DEV__` | Güvenli |
| `dev*` mağaza metotları (`devCompleteCurrentSession`, `devSimulateCompletion`…) | `focusStore.ts`, `sessionRepository.ts` (`insertSimulatedCompletedSession`) | Üretim paketinde ölü kod olarak kalır; UI'dan erişilemez. Temizlik önerilir (düşük) |
| `resetAllShields` | native + `screenTimeService.ts` | Dev ekranından çağrılıyor; üretimde erişilemez |
| Yer tutucu metinler | `about.tsx` ("URL burada yayınlanacak"), `help.tsx` ("destek bilgileri eklenecek") → TR/EN | **ÜRETİMDE GÖRÜNÜR — kaldırılmalı** |
| Sahte/mock reklam, mock satın alma, test kullanıcı kısayolu | — | Bulunamadı |
| `console.*` | yalnızca `purchasesService.ts` 3 `console.warn` (hassas veri yok) | Kabul edilebilir |
| Repo temizliği | `ss/`, `docs/ui-reference.png`, `CLAUDE_MASTER_PROMPT.md` kökte | Mağaza paketini etkilemez; yine de commit'e dikkat |

Taze kurulum akışı: `index.tsx` → `onboardingComplete=false` → splash (otomatik ilerler) → flow → screentime → home. Simülatörde splash ve 1. adım görüldü; **tam akış uçtan uca sürülmedi**. Mevcut kullanıcı (ayar kayıtlı) doğrudan Home'a gider; "Replay Onboarding" Ayarlar'da isteğe bağlı (meşru).

---

## 7. App Store reddi riskleri (en yüksekten)

1. **Yer tutucu/eksik içerik ve iletişim** — Destek ve Gizlilik URL'si yok; About/Help'te "yayınlanacak" metinleri. (Guideline 1.5, 2.1, 5.1.1) — **KRİTİK**
2. **Ölü/çalışmayan paywall** — ASC ürünleri + RevenueCat key/offering yok; "Satın alma kullanılamıyor" görünür. IAP'ler ikili ile birlikte inceleme için gönderilmeli. (2.1, 3.1.1) — **KRİTİK**
3. **Family Controls dağıtım izni ve imzalı build yok** — izinsiz arşiv imzalanamaz/çalışmaz; ayrıca incelemecinin cihazda test edebilmesi için inceleme notu (STORE_SETUP.md'de taslak var). (2.1, 2.5) — **KRİTİK**
4. **Yanıltıcı Pro vaatleri** — "Tam seans geçmişi", "Öncelikli destek" gerçekte yok. (2.3.1, 3.1.2) — **YÜKSEK**
5. **Abonelik açıklamaları ASC ile tutarlı olmalı** — deneme süresi/fiyat metni App Store Connect intro offer ile aynı olmalı; özel EULA kullanılacaksa ASC'de de verilmeli. (3.1.2) — ORTA
6. **Aşırı geniş "kaldırma" vaadi** (§5) ve kilitli ekranda çalışmama. (2.3.1) — ORTA
7. **Kısa seansta kilitli kalan uygulamalar** (<15 dk özel süre). Kullanıcıyı kilitleme riski. (4.0/2.1) — ORTA
8. **İzin metinleri**: `NSMotionUsageDescription` genel İngilizce ("Allow $(PRODUCT_NAME) to access your device motion"), yerelleştirilmedi. — DÜŞÜK
9. **Gizlilik beyanı (ASC "App Privacy")**: RevenueCat "Purchase History/Identifiers"; PrivacyInfo.xcprivacy'de toplanan veri boş — RevenueCat kendi manifestini getiriyor, ASC anketi yine de doldurulmalı. — DÜŞÜK/ORTA
10. İhracat uyumluluğu: `ITSAppUsesNonExemptEncryption=false` eklendi (beyan senin onayına tabi). — DÜŞÜK

Tamam görünen: ikon 1024×1024, alfa yok; görünen ad Flip2Focus; bundle `com.ahmetcerit.flip2focus`; sürüm 1.0.0 (1) tüm hedeflerde tutarlı; `supportsTablet:false`; `UIBackgroundModes` boş (dürüst); minimum iOS 16.4; ATS kapalı-arbitrary.

---

## 8. Kalite güvencesi

Çalıştırılanlar: tsc ✔, eslint ✔, 31 test ✔, hardcoded-string denetimi ✔ (`scripts/audit-hardcoded-strings.mjs`), Debug+Release derleme ✔, `expo export --platform ios` ✔ (önceki oturum), `expo-doctor`: 3 uyarı (19 paketin yama sürümü eski; `expo-modules-core` doğrudan bağımlılık; native klasörler var → `app.json` alanları otomatik senkronlanmaz).

Yok: entegrasyon/UI testleri, çökme raporlama, çevrimdışı test.

**Otomatik yapılamayanlar (fiziksel cihaz):** flip başlatma ve eşikler; kilitli/arka plan davranışı; Screen Time yetkilendirme, seçici, shield, uzantı temizliği; bildirim izni ve teslim; gerçek (sandbox) satın alma, iptal, restore, süre dolumu; çevrimdışı; uygulamayı öldürüp yeniden açma; izin reddi akışları; ekran dönüşleri/dinamik yazı boyutu.

Simülatör dışı gözlemler: dev ortamında her açılışta `[expo-notifications] Error reading persisted server registration info` console.error toast'ı çıktı (push token kaydı; yerel bildirimle ilgisiz, kaynağı kesinleşmedi; Release'te görünmemesi beklenir ama cihazda bakılmalı).

---

## 9. Üretim derlemesi hazırlığı

| Hedef | Durum |
|---|---|
| Üretim iOS build | **HAZIR DEĞİL** — dağıtım profilleri yok; imzasız Release derleniyor |
| TestFlight yükleme | **HAZIR DEĞİL** — aynı neden + ASC kaydı doğrulanamadı |
| App Store Connect yapılandırması | **Doğrulanamadı** (erişim yok) — ürünler, metadata, gizlilik anketi, ekran görüntüleri |
| App Review gönderimi | **HAZIR DEĞİL** — §10 |

- `eas.json` yok; native `ios/` commit'li ve elle düzenlenmiş (Screen Time hedefleri). `expo prebuild --clean` **çalıştırılmamalı** (uzantıları siler). Yol A: Xcode Archive (Apple Distribution sertifikası bu Mac'te var). Yol B: `eas.json` + yerel `ios/` ile EAS (kimlik bilgileri EAS'a verilmeli).
- Sürüm/derleme: 1.0.0 (1); `app.json` ile `Info.plist` elle senkron tutuluyor.
- `EXPO_PUBLIC_*` değerleri Release'de `.env.local`/ortamdan gömülür (anahtar gizli değil, public SDK key).
- Çalışma ağacında **93 değişmemiş/commit'siz dosya** — sürüm etiketi öncesi commit edilmeli.

---

## 10. Kritik engeller (yalnızca gerçekten yayını durduranlar)

1. Family Controls **Distribution** izni + 3 bundle ID için dağıtım profilleri (Apple Developer).
2. RevenueCat public iOS SDK key + App Store Connect aylık/yıllık abonelik ürünleri + RevenueCat offering/entitlement `pro` bağlantısı. (Alternatif: v1.0'ı ücretsiz yayınlayıp paywall'u gizlemek — ürün kararı; şu hâlde paywall çalışmıyor.)
3. Gerçek **Gizlilik Politikası URL'si** ve **Destek URL'si/e-postası** (ASC + uygulama).
4. Uygulama içi yer tutucu metinlerin (About, Help) gerçek içerikle değişmesi.
5. Pro vaatlerinin gerçeğe uygun hale getirilmesi (history/priority support: ya kapıla ya listeden çıkar).
6. Fiziksel iPhone'da çekirdek akışın (flip, timer, Screen Time shield, bildirim, satın alma) doğrulanması.

---

## 11. Gerekli manuel aksiyonlar (geliştirici)

**Apple Developer**
- [ ] Family Controls (Distribution) talebini 3 ID için gönder/takip et (Capability Requests → Assigned).
- [ ] App ID'lerde Family Controls + App Groups etkin; dağıtım provisioning profilleri oluştur.
- [ ] Gerekirse Push capability'sini kaldır/doğrula (yalnızca yerel bildirim kullanılıyor; `aps-environment` entitlement'ı var).

**App Store Connect**
- [ ] Uygulama kaydı (`com.ahmetcerit.flip2focus`), TR+EN metadata, ekran görüntüleri, yaş derecelendirmesi.
- [ ] Abonelik grubu + aylık/yıllık ürünler (fiyatlar ve varsa 3 günlük deneme ASC'de; uygulama fiyatı koda yazılmaz).
- [ ] Gizlilik URL'si, Destek URL'si, App Privacy anketi (RevenueCat Purchase History), İhracat uyumluluğu.
- [ ] İnceleme notu: Screen Time akışı için STORE_SETUP.md'deki taslak; abonelikleri inceleme için ikiliyle gönder.

**RevenueCat**
- [ ] iOS uygulaması + ASC bağlantısı, App Store Connect API/In-App Purchase key'i RevenueCat'e (uygulamaya değil).
- [ ] Entitlement `pro`; ürünleri entitlement'a, offering `current` içine paketlere bağla.
- [ ] Public SDK key'i (`appl_...`) → `.env.local` (`EXPO_PUBLIC_REVENUECAT_IOS_KEY`). Secret key'ler hiçbir yere eklenmez.

**AdMob:** v1.0'da yok → yapılacak bir şey yok.

---

## 12. Otomatik düzeltilebilir sorunlar (onayınla yapılabilir)

1. About/Help yer tutucu metinlerini gerçek URL/e-posta env'lerine bağlamak ve yoksa bölümü gizlemek.
2. Paywall/onboarding Pro özelliklerini gerçekle hizalamak (history ve "priority support" satırlarını kaldır ya da history'yi kapıla).
3. Pickup/kilit ekranı vaadi metnini dürüstleştirmek (TR/EN).
4. Özel süre minimumunu 15 dk yapmak (veya <15 dk için uyarı).
5. `NSMotionUsageDescription` metnini açıklayıcı hale getirip TR yerelleştirmek.
6. `eas.json` taslağı (profiller) veya Xcode arşiv betiği; `.env.example`.
7. Ölü `dev*` mağaza metotlarını `__DEV__` altına almak; Release paketinde dev metin taraması betiği.
8. Duraklat/mola konusunda kapsam belirleme (ürün kararı sonrası).
9. Paket yama sürümü yükseltmesi — **riskli** (native yeniden derleme + patch-package yaması); ayrı karar.

---

## 13. v1.0 nihai kontrol listesi

- [ ] Karar: v1.0 abonelikli mi, ücretsiz mi?
- [ ] Gizlilik + Destek URL'leri hazır, uygulama ve ASC'de aynı.
- [ ] Yer tutucu metinler kaldırıldı; Pro vaatleri gerçek.
- [ ] Family Controls Distribution onayı + 3 dağıtım profili.
- [ ] RevenueCat anahtarı + ürünler + offering + `pro` entitlement.
- [ ] 93 dosyalık çalışma ağacı commit'lendi, sürüm etiketi.
- [ ] tsc / eslint / test / Release derleme yeşil.
- [ ] Fiziksel cihaz: taze kurulum → onboarding → izinler → Home → flip → seans → bitiş/bildirim.
- [ ] Fiziksel cihaz: shield uygulanıyor, süre sonunda kalkıyor (uygulama kapalıyken de), <15 dk durumu.
- [ ] Fiziksel cihaz: sandbox satın alma, iptal, restore, Pro↔Free.
- [ ] TR ve EN: taşma, dil değişimi, navigasyon (cihazda).
- [ ] İmzalı arşivde entitlement doğrulaması (`codesign -d --entitlements`).
- [ ] TestFlight iç test turu.
- [ ] ASC metadata, gizlilik anketi, ihracat beyanı, inceleme notu tamam.
- [ ] Onay sonrası: gönderim (bu denetimde yapılmadı).


---

## 14. Commit öncesi plan (98 commit'siz dosya — hiçbiri commit edilmedi)

Mevcut durum korunuyor: silinen eski dosyalar (`onboarding/tutorial.tsx`, `onboarding/value.tsx`, `FocusOrb.tsx`, `WaveBackground.tsx`, `OnboardingLayout.tsx`) önceki çalışmadan kaynaklanıyor, geri yüklenmedi. `ss/` (ekran görüntüleri, 2 MB) izlenmiyor; commit'e **dahil etme** önerilir (`.gitignore`'a ekleme kararı sana ait).

Önerilen mantıksal gruplar (sırayla):
1. **Çekirdek odak/yeni UI:** `src/app/focus/*`, `src/components/{focus,home,session,world,stats,ui}`, `src/theme/*`, `src/features/{focus,home,streak}`, `src/services/motion/*`, `src/stores/{focusStore,statsStore}`, `src/assets/animations`.
2. **Onboarding yeniden yapımı:** `src/app/onboarding/*`, `src/components/onboarding/*`, `src/features/onboarding/*` (+ silinen eski ekranlar).
3. **Screen Time native:** `modules/flip2focus-screen-time/*`, `src/services/screenTime/*`, `ios/` (pbxproj, Podfile.lock, `add_screen_time_targets.rb`), uzantı hedefleri.
4. **RevenueCat / Pro / paywall:** `src/services/purchases/*`, `src/stores/purchasesStore.ts`, `src/features/entitlement/*`, `src/app/paywall.tsx`, `src/features/ads/*`, `src/config/*`.
5. **i18n (EN/TR):** `src/i18n/*`, `src/locales/*`, dil seçici, `ios/.../Supporting/{en,tr}.lproj`, çevrilmiş ekran değişiklikleri (ekran dosyalarında 1–4 ile iç içe — gerekirse tek commit).
6. **Release hazırlığı:** `eas.json`, `scripts/*`, `src/dev/*` + rota sarmalayıcıları, `src/config/legal.ts`, `src/lib/openLink.ts`, `app.json`, `package.json`, `STORE_SETUP.md`, `RELEASE_AUDIT.md`.

Not: i18n değişiklikleri çoğu ekran dosyasına dağıldığı için grup 1/2/4 ile **aynı dosyalarda** kesişir; temiz ayrım için `git add -p` gerekir. Daha güvenli alternatif: önce tek bir "feat: MVP + i18n + release prep" commit'i, ardından etiket. Onayını bekliyorum.


---

## 15. Güncelleme — onboarding Pro adımı, disk analizi, commit hazırlığı (2026-10-22)

**Onboarding Pro adımı (düzeltildi, tasarım korundu):** `src/features/onboarding/proStep.ts`. Pro adımı yalnızca `RevenueCat yapılandırılmış && plan yüklenmiş` ise gösterilir. Aksi halde akış önceki adımda biter (ilerleme çubuğu 6 segment, "Skip" son adımda gizli, son adımdaki CTA onboarding'i bitirip Screen Time kurulumuna gider). Dev build'lerde adım tasarım incelemesi için her zaman görünür. Birim testleri eklendi (`proStep.test.ts`; toplam 33/33). **Görsel olarak üretim modunda doğrulanmadı** (dev her zaman gösterir; Release build disk nedeniyle bekliyor).

**Disk (read-only analiz, silme yapılmadı):** Veri biriminde 412 MB boş. En büyük kalemler: `/Library/Developer/CoreSimulator` 77 GB (iOS 18.0, 18.3.1, 26.2 runtime'ları ≈ 23,7 GB disk imajı + cryptex/cache), `~/Library/Application Support` 26 GB (Claude 12 GB, Google, Code, Steam…), `~/.gradle` 11 GB, `~/Library/Caches` 4,4 GB, DerivedData 3,6 GB, `~/.cache` 1,6 GB. Önerilen yeniden oluşturulabilir temizlik listesi sohbet raporunda; onay bekleniyor. Not: Bir App Store Connect abonelik anahtarı (`.p8`) `/tmp` içinde duruyor — gizli dosya, dokunulmadı; güvenli yere taşınması/RevenueCat'e yüklenip silinmesi önerilir.

**Commit hazırlığı:** Tek commit ("MVP + i18n + release prep"), `ss/` hariç, 140 dosya (5 silme, 51 değişiklik, 84 yeni), gizli dosya adı yok, içerik taraması (`appl_`, `sk_`, özel anahtar) temiz. Henüz commit edilmedi; onay bekleniyor.

---

## 16. Yerel imzasız Release build (2026-10-22)

- `xcodebuild -configuration Release -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO` → **BUILD SUCCEEDED**; derleme sırasında boş alan en düşük ~6 GB, hata/uyarı yok (proje kodunda).
- Swift hedefleri derlendi: `Flip2FocusScreenTime` (modül, `ScreenTimeController.swift` yeni 15 dk mantığı dahil), `Flip2FocusMonitor` (DeviceActivityMonitor), `Flip2FocusShield` (ShieldConfiguration). Pakette `PlugIns/Flip2FocusMonitor.appex` (`com.apple.deviceactivity.monitor-extension`) ve `Flip2FocusShield.appex` (`com.apple.ManagedSettingsUI.shield-configuration-service`) var; `en.lproj` + `tr.lproj` var.
- Release paketinde (`main.jsbundle`) "DEV — Unlock Pro", "Developer Tools", "Motion Diagnostics", "Force Pro/Free", "Dev only" **yok**. Yalnızca korumalı, ulaşılamaz ölü kod izleri kalır (`devProOverride`, `insertSimulatedCompletedSession`, `resetAllShields`).
- RevenueCat anahtarı yokken Release'te onboarding ilerleme çubuğu 6 segment (Pro adımı yok) — simülatörde görüntü alındı; adımları tek tek geçip Screen Time'a düşüşü dokunma otomasyonu olmadığı için sürülmedi.
- Entitlements (kaynak dosyalar): üç hedefte `com.apple.developer.family-controls` + App Group `group.com.ahmetcerit.flip2focus`; ana uygulamada ayrıca `aps-environment=development`. İmzasız build'de gömülü entitlement doğrulanamaz. **Dağıtım ("Store") profili yok** — yalnızca 3 geliştirme profili.
- Fiziksel cihazda doğrulanan hiçbir özellik yok.

---

## 17. RevenueCat kod incelemesi ve sağlamlaştırma (2026-10-22)

Kod seviyesinde yapılanlar (gerçek ürün/anahtar olmadan **çalıştırılıp doğrulanmadı**; yalnızca birim testi, tsc, eslint):
- **Premium yalnızca doğrulanmış entitlement ile:** `purchasePackage` artık "çağrı döndü" diye başarı saymaz; `customerInfo.entitlements.active['pro']` aktifse `success`, değilse `notActive` (kullanıcıya "Restore'u dene" mesajı, paywall kapanmaz, premium açılmaz). Onboarding de aynı sonuca bağlı. Restore da yalnızca aktif entitlement varsa başarı sayar.
- **Hata sınıflandırması** (`purchaseErrors.ts`, saf ve testli): iptal (sessiz), bekleyen/Ask to Buy (bilgi mesajı, başarı değil), ağ/çevrimdışı/zaman aşımı (ağ mesajı), zaten satın alınmış (Restore yönlendirmesi), satın alma kapalı, ürün/mağaza sorunu; hepsi EN/TR yerelleştirilmiş, SDK'nın İngilizce mesajı kullanıcıya gösterilmez.
- **Ürünler yüklenemediğinde:** paywall "plan yok" mesajı + **Tekrar dene** düğmesi (`loadOffering` yeniden dener); sahte plan/fiyat yok.
- **Fiyatlar:** yalnızca aylık ve yıllık paketler (`planPackages.ts`) gösterilir, her biri bir kez; fiyat `product.priceString` (StoreKit/RevenueCat) — kodda sabit fiyat/ID yok. Haftalık/ömür boyu/özel paketler yanlış etiketlenmesin diye elenir. Gerçek ürünlerle görsel doğrulama **yapılmadı**.
- **Süre dolumu:** entitlement dinleyicisi + uygulama öne gelince yenileme (önceden vardı); çevrimdışıyken SDK önbelleği kullanılır. Pro → Free geçişi aynı store'dan yayılır.
- **Yarış durumu düzeltildi:** açılışta ilk entitlement okuması bitmeden Pro kullanıcı paywall'a yönlendirilebiliyordu; `ensureEntitlementLoaded()` seans başlatma ve Home süre seçiminde bekler.
- **Akışlar:** Onboarding → satın alma → `leaveOnboarding` → Screen Time kurulumu → Home (kod incelemesi); Home'dan paywall → başarıda `router.back`. Ayarlar'da Pro kullanıcıya "Pro'ya yükselt" satırı gizlenir, "Restore" kalır.
- Testler: 35/35 (yeni: hata sınıflandırma + paket seçimi).
- **Doğrulanmadı:** gerçek sandbox satın alma/iptal/restore/ask-to-buy/süre dolumu, App Store Connect ürünleri, RevenueCat offering/entitlement kimliği (`pro`). Cihaz gerekli.
