import { Alert, Linking } from 'react-native';

/** Opens a configured link; surfaces a localized message instead of failing silently. */
export function openLink(url: string, unavailableMessage: string): void {
  if (!url) {
    Alert.alert(unavailableMessage);
    return;
  }
  Linking.openURL(url).catch(() => Alert.alert(unavailableMessage));
}
