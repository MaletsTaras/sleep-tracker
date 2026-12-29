import * as Clipboard from 'expo-clipboard';
import Constants from 'expo-constants';
import { Alert, Share, View } from 'react-native';

import { createBackup, parseBackup } from '../domain/backup';
import { formatDuration, formatMoment, formatRecords } from '../domain/format';
import {
  GOAL_MAX_MINUTES,
  GOAL_MIN_MINUTES,
  GOAL_STEP_MINUTES,
  isDemoRecord,
  type ThemePreference,
  type WeekStart,
} from '../domain/types';
import { useApp } from '../state/AppContext';
import { useDemoControls } from '../state/useDemoControls';
import { useRemoteTips } from '../state/useRemoteTips';
import { useTheme } from '../theme/ThemeProvider';
import { fontFamilies } from '../theme/typography';
import { successHaptic, warningHaptic } from '../ui/haptics';
import { ListGroup, ListRow } from '../ui/ListGroup';
import { Screen } from '../ui/Screen';
import { SegmentedControl, type SegmentOption } from '../ui/SegmentedControl';
import { Stepper } from '../ui/Stepper';
import { Text } from '../ui/Text';
import { Toggle } from '../ui/Toggle';
import { useToast } from '../ui/Toast';
import { LatencySettingsPanel } from './LatencyPanel';
import { RemindersGroup } from './RemindersGroup';
import { tr, type LanguagePreference } from '../i18n';
import { Icon } from '../ui/Icon';

function SoonPill() {
  const { colors } = useTheme();
  return (
    <View style={{ backgroundColor: colors.accentSoft, borderRadius: 10, paddingHorizontal: 9, paddingVertical: 3 }}>
      <Text variant="caption" color="tint" style={{ fontFamily: fontFamilies.semibold }}>
        {tr().settings.soon}
      </Text>
    </View>
  );
}

export function SettingsScreen() {
  const toast = useToast();
  const { colors } = useTheme();
  const text = tr().settings;
  const { common } = tr();
  const themeOptions: readonly SegmentOption<ThemePreference>[] = [
    { value: 'system', label: text.auto },
    { value: 'light', label: text.light },
    { value: 'dark', label: text.dark },
  ];
  const weekOptions: readonly SegmentOption<'1' | '0'>[] = [
    { value: '1', label: tr().dates.weekdaysCap[0] },
    { value: '0', label: tr().dates.weekdaysCap[6] },
  ];
  // Назви мов пишуться кожна своєю мовою, щоб свою можна було знайти з будь-якої.
  const languages: readonly { value: LanguagePreference; label: string }[] = [
    { value: 'system', label: text.languageSystem },
    { value: 'uk', label: 'Українська' },
    { value: 'en', label: 'English' },
  ];
  const { records, settings, today, hasDemo, tipsStore, language, updateSettings, restoreBackup, eraseEverything } = useApp();
  const remoteTips = useRemoteTips(tipsStore, language);
  const demoControls = useDemoControls();

  const realRecordCount = records.filter((record) => !isDemoRecord(record)).length;

  /** Виконує дію й показує зрозуміле повідомлення, якщо щось пішло не так. */
  const attempt = async (action: () => Promise<void>) => {
    try {
      await action();
    } catch (failure) {
      toast.show(failure instanceof Error ? failure.message : common.actionFailed, 'info');
    }
  };

  const updateTips = async () => {
    if (remoteTips.busy) return;
    try {
      const { count } = await remoteTips.refresh();
      successHaptic();
      toast.show(text.fromNet(count));
    } catch {
      toast.show(text.netFailed, 'info');
    }
  };

  const tipsStatus = remoteTips.busy
    ? text.netLoading
    : remoteTips.status
      ? text.netUpdated(text.fromNet(remoteTips.status.count), formatMoment(remoteTips.status.fetchedAt, today))
      : text.netNothing;

  const changeGoal = (delta: number) =>
    attempt(() =>
      updateSettings({ goalMinutes: Math.min(GOAL_MAX_MINUTES, Math.max(GOAL_MIN_MINUTES, settings.goalMinutes + delta)) }),
    );

  const shareBackup = () =>
    attempt(async () => {
      if (realRecordCount === 0) {
        toast.show(text.noRecordsForBackup, 'info');
        return;
      }
      await Share.share({ title: text.backupTitle, message: createBackup(records, settings) });
    });

  const copyBackup = () =>
    attempt(async () => {
      if (realRecordCount === 0) {
        toast.show(text.noRecordsForBackup, 'info');
        return;
      }
      await Clipboard.setStringAsync(createBackup(records, settings));
      successHaptic();
      toast.show(text.copied);
    });

  const restoreFromClipboard = () =>
    attempt(async () => {
      const parsed = parseBackup(await Clipboard.getStringAsync());
      if (!parsed.ok) {
        Alert.alert(text.restoreFailed, parsed.error);
        return;
      }
      const skipped = parsed.skipped > 0 ? ` ${text.skipped(parsed.skipped)}` : '';
      Alert.alert(
        text.restoreTitle,
        `${text.restoreText(formatRecords(parsed.records.length))}${skipped}`,
        [
          { text: common.cancel, style: 'cancel' },
          {
            text: text.restore,
            onPress: () =>
              attempt(async () => {
                const result = await restoreBackup(parsed.records, parsed.settings);
                successHaptic();
                toast.show(text.restored(result.inserted, result.updated));
              }),
          },
        ],
      );
    });

  const confirmErase = () => {
    warningHaptic();
    Alert.alert(
      text.eraseTitle,
      text.eraseText,
      [
        { text: common.cancel, style: 'cancel' },
        {
          text: text.eraseAll,
          style: 'destructive',
          onPress: () =>
            attempt(async () => {
              await eraseEverything();
              toast.show(text.erased);
            }),
        },
      ],
    );
  };

  return (
    <Screen title={text.title}>
      <ListGroup header={text.sleep} footer={text.goalFooter}>
        <ListRow
          icon="target"
          title={text.goal}
          subtitle={formatDuration(settings.goalMinutes)}
          right={
            <Stepper
              onDecrement={() => changeGoal(-GOAL_STEP_MINUTES)}
              onIncrement={() => changeGoal(GOAL_STEP_MINUTES)}
              canDecrement={settings.goalMinutes > GOAL_MIN_MINUTES}
              canIncrement={settings.goalMinutes < GOAL_MAX_MINUTES}
              decrementLabel={text.goalLess}
              incrementLabel={text.goalMore}
            />
          }
        />
        <ListRow
          icon="calendar"
          title={text.weekStart}
          right={
            <SegmentedControl
              style={{ width: 120 }}
              options={weekOptions}
              value={String(settings.weekStartsOn) as '1' | '0'}
              onChange={(value) => attempt(() => updateSettings({ weekStartsOn: Number(value) as WeekStart }))}
            />
          }
        />
      </ListGroup>

      <ListGroup header={text.language}>
        {languages.map((item) => (
          <ListRow
            key={item.value}
            icon={item.value === 'system' ? 'sliders' : 'info'}
            title={item.label}
            right={settings.language === item.value ? <Icon name="check" size={20} color={colors.tint} strokeWidth={2.4} /> : undefined}
            onPress={() => attempt(() => updateSettings({ language: item.value }))}
          />
        ))}
      </ListGroup>

      <LatencySettingsPanel />

      <RemindersGroup />

      <ListGroup header={text.appearance}>
        <ListRow
          icon="moon"
          title={text.theme}
          right={
            <SegmentedControl
              style={{ width: 204 }}
              options={themeOptions}
              value={settings.theme}
              onChange={(value) => attempt(() => updateSettings({ theme: value }))}
            />
          }
        />
        <ListRow
          icon="bulb"
          title={text.tipsOnHome}
          subtitle={text.tipsOnHomeText}
          right={
            <Toggle
              value={settings.showTips}
              onValueChange={(value) => attempt(() => updateSettings({ showTips: value }))}
              accessibilityLabel={text.showTips}
            />
          }
        />
        {remoteTips.available ? (
          <>
            <ListRow
              icon="sparkles"
              title={text.netTips}
              subtitle={text.netTipsText}
              right={
                <Toggle
                  value={settings.remoteTips}
                  onValueChange={(value) => attempt(() => updateSettings({ remoteTips: value }))}
                  accessibilityLabel={text.netTipsA11y}
                />
              }
            />
            {settings.remoteTips ? <ListRow icon="refresh" title={text.refresh} subtitle={tipsStatus} onPress={updateTips} /> : null}
          </>
        ) : null}
      </ListGroup>

      <ListGroup header={text.connections} footer={text.connectionsFooter}>
        <ListRow icon="watch" title={text.watch} subtitle="Da Fit → Health Connect" right={<SoonPill />} />
      </ListGroup>

      <ListGroup
        header={text.data}
        footer={text.dataFooter}
      >
        <ListRow icon="upload" title={text.send} subtitle={formatRecords(realRecordCount)} onPress={shareBackup} chevron />
        <ListRow icon="copy" title={text.copy} onPress={copyBackup} chevron />
        <ListRow icon="download" title={text.restoreClipboard} onPress={restoreFromClipboard} chevron />
        <ListRow
          icon="sparkles"
          title={hasDemo ? text.removeDemo : text.fillDemo}
          subtitle={hasDemo ? undefined : text.fillDemoText}
          onPress={hasDemo ? demoControls.remove : demoControls.load}
        />
      </ListGroup>

      <ListGroup>
        <ListRow icon="trash" title={text.eraseRow} destructive onPress={confirmErase} />
      </ListGroup>

      <ListGroup header={text.about}>
        <ListRow
          icon="info"
          title={text.version}
          right={
            <Text variant="body" color="secondaryLabel">
              {Constants.expoConfig?.version ?? '1.0.0'}
            </Text>
          }
        />
        <ListRow icon="shield" title={text.privacy} subtitle={text.privacyText} />
      </ListGroup>
    </Screen>
  );
}
