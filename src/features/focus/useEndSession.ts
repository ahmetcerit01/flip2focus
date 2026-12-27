import { router } from 'expo-router';
import { useCallback } from 'react';
import { Alert } from 'react-native';

import { useI18n } from '@/i18n';
import { useFocusStore } from '@/stores/focusStore';

/**
 * The only way for the user to leave a running focus session. Asks for
 * confirmation, then ends the session once (the store ignores repeated calls),
 * releases the app blocking and returns home.
 */
export function useEndSession() {
  const { t: tr } = useI18n();
  return useCallback(() => {
    Alert.alert(tr('end.title'), tr('end.message'), [
      { text: tr('end.continue'), style: 'cancel' },
      {
        text: tr('end.confirm'),
        style: 'destructive',
        onPress: async () => {
          await useFocusStore.getState().endSessionManually();
          router.replace('/(tabs)/home');
        },
      },
    ]);
  }, [tr]);
}
