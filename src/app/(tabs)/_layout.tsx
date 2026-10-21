import { Tabs } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/ui/Icon';
import { useI18n } from '@/i18n';
import { useAppTheme } from '@/theme/ThemeProvider';
import { useWorldTheme } from '@/theme/worldTheme';

/** Rounded, floating bar drawn behind the tab items; the bar's own background matches the screen. */
function FloatingBarBackground() {
  const t = useWorldTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.pill,
        {
          bottom: Math.max(insets.bottom - 10, 8),
          backgroundColor: t.tabBar,
          borderColor: t.tabBarBorder,
          shadowColor: t.shadow,
          shadowOpacity: t.scheme === 'dark' ? 0.4 : 0.12,
        },
      ]}
    />
  );
}

export default function TabsLayout() {
  const { colors } = useAppTheme();
  const t = useWorldTheme();
  const insets = useSafeAreaInsets();
  const { t: tr } = useI18n();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: t.tabActive,
        tabBarInactiveTintColor: t.tabInactive,
        tabBarLabelStyle: styles.label,
        tabBarAllowFontScaling: false,
        tabBarBackground: () => <FloatingBarBackground />,
        tabBarStyle: [
          styles.tabBar,
          { backgroundColor: colors.background, height: 64 + Math.max(insets.bottom - 10, 8), paddingBottom: Math.max(insets.bottom - 10, 8) + 6 },
        ],
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: tr('tabs.home'),
          tabBarIcon: ({ color, size }) => <Icon name="house.fill" size={size} color={String(color)} />,
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: tr('tabs.history'),
          tabBarIcon: ({ color, size }) => <Icon name="clock.fill" size={size} color={String(color)} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: tr('tabs.settings'),
          tabBarIcon: ({ color, size }) => <Icon name="gearshape.fill" size={size} color={String(color)} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    borderTopWidth: 0,
    elevation: 0,
    paddingTop: 8,
    paddingHorizontal: 14,
  },
  pill: {
    position: 'absolute',
    left: 12,
    right: 12,
    top: 0,
    borderRadius: 28,
    borderWidth: StyleSheet.hairlineWidth * 2,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
  },
  label: {
    fontSize: 11.5,
    fontWeight: '600',
  },
});
