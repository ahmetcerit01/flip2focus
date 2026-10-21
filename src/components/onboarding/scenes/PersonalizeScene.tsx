import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { useReveal } from '@/components/onboarding/flow/motion';
import { SceneCopy, SceneShell, useSceneT } from '@/components/onboarding/flow/SceneShell';
import { SelectionCard } from '@/components/onboarding/flow/SelectionCard';
import { intentOptions, onboardingStep } from '@/features/onboarding/onboardingContent';
import { haptics } from '@/services/haptics';
import { useI18n } from '@/i18n';
import { useSettingsStore } from '@/stores/settingsStore';
import { obLayout } from '@/theme/onboardingTokens';

import type { SceneProps } from './types';

export function PersonalizeScene({ index, active }: SceneProps) {
  const { t: tr } = useI18n();
  const step = onboardingStep(tr, 'personalize');
  const t = useSceneT(index);
  const compact = useWindowDimensions().height < 720;
  const reveal = useReveal(active, 1200, 160);
  const intent = useSettingsStore((s) => s.focusIntent);
  const setFocusIntent = useSettingsStore((s) => s.setFocusIntent);
  const setDailyGoalMinutes = useSettingsStore((s) => s.setDailyGoalMinutes);

  const hero = (
    <View style={styles.grid} accessibilityRole="radiogroup">
      {intentOptions(tr).map((option, i) => (
        <SelectionCard
          key={option.id}
          index={i}
          icon={option.icon}
          label={option.label}
          detail={option.detail}
          selected={intent === option.id}
          dimmed={intent != null && intent !== option.id}
          reveal={reveal}
          compact={compact}
          onPress={() => {
            if (intent === option.id) return;
            haptics.selection();
            setFocusIntent(option.id);
            // Choosing an intent pre-tunes the next screen.
            setDailyGoalMinutes(option.suggestedGoal);
          }}
        />
      ))}
    </View>
  );

  return (
    <SceneShell
      index={index}
      active={active}
      layout="copy-first"
      hero={hero}
      heroStyle={styles.heroArea}
      copy={<SceneCopy t={t} eyebrow={step.eyebrow} title={step.title} subtitle={step.subtitle} />}
    />
  );
}

const styles = StyleSheet.create({
  heroArea: {
    justifyContent: 'center',
    paddingHorizontal: obLayout.gutter,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },
});
