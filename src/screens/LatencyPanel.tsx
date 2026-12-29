import { ScrollView, View } from 'react-native';

import { formatDuration, formatTimeOfDay } from '../domain/format';
import { LATENCY_READY_AT, estimateLatency, type LatencyEstimate } from '../domain/latency';
import { LATENCY_MAX, LATENCY_STEP, fellAsleepAt } from '../domain/sleepTimes';
import { useApp } from '../state/AppContext';
import { useTheme } from '../theme/ThemeProvider';
import { fontFamilies } from '../theme/typography';
import { Chip } from '../ui/Chip';
import { Icon } from '../ui/Icon';
import { ModeSurface } from '../ui/ModeSurface';
import { SegmentedControl, type SegmentOption } from '../ui/SegmentedControl';
import { Stepper } from '../ui/Stepper';
import { Text } from '../ui/Text';
import { useToast } from '../ui/Toast';
import { tr } from '../i18n';

const CHIPS = [5, 10, 15, 20, 30, 45, 60] as const;

/** Висота нижньої поверхні панелі: однакова для обох режимів, щоб перемикання не зсувало форму. */
export const LATENCY_BODY_HEIGHT = 126;

function subtitleFor(auto: boolean, estimate: LatencyEstimate): string {
  const text = tr().latency;
  if (auto) return text.byApp;
  return estimate.phase === 'ready' ? text.autoReady : text.byYou;
}

interface HeaderProps {
  auto: boolean;
  estimate: LatencyEstimate;
  onAutoChange: (auto: boolean) => void;
}

/** Заголовок панелі з перемикачем: він завжди на звичайному фоні, а змінюється поверхня під ним. */
function LatencyHeader({ auto, estimate, onAutoChange }: HeaderProps) {
  const modeOptions: readonly SegmentOption<'auto' | 'manual'>[] = [
    { value: 'auto', label: tr().latency.auto },
    { value: 'manual', label: tr().latency.manual },
  ];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
      <View style={{ flex: 1, marginRight: 12 }}>
        <Text variant="headline" accessibilityRole="header">
          {tr().latency.title}
        </Text>
        <Text variant="footnote" color={!auto && estimate.phase === 'ready' ? 'tint' : 'secondaryLabel'} numberOfLines={1}>
          {subtitleFor(auto, estimate)}
        </Text>
      </View>
      <SegmentedControl options={modeOptions} value={auto ? 'auto' : 'manual'} onChange={(value) => onAutoChange(value === 'auto')} style={{ width: 156 }} />
    </View>
  );
}

/** Скільки ночей програма вже бачила: крапки до сімох і підпис. `light` — для світлого тексту на градієнті. */
function LearningProgress({ estimate, light }: { estimate: LatencyEstimate; light?: boolean }) {
  const { colors } = useTheme();
  const filled = Math.min(LATENCY_READY_AT, estimate.observations);
  const on = light ? colors.heroText : colors.tint;
  const off = light ? colors.heroChip : colors.fillStrong;
  const color = light ? 'heroTextSecondary' : 'secondaryLabel';

  let text: string;
  if (estimate.phase === 'empty') text = tr().latency.need(LATENCY_READY_AT);
  else if (estimate.phase === 'learning') text = tr().latency.learning(estimate.observations, LATENCY_READY_AT);
  else {
    const error = estimate.typicalError === null ? '' : ` · ±${Math.max(1, Math.round(estimate.typicalError))} ${tr().units.min}`;
    text = `${tr().latency.trained(estimate.observations)}${error}`;
  }

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }} accessible accessibilityLabel={text}>
      <View style={{ flexDirection: 'row', marginRight: 8 }}>
        {Array.from({ length: LATENCY_READY_AT }, (_, index) => (
          <View
            key={index}
            style={{ width: 7, height: 7, borderRadius: 3.5, marginRight: 4, backgroundColor: index < filled ? on : off }}
          />
        ))}
      </View>
      <Text variant="footnote" color={color} numberOfLines={1} style={{ flexShrink: 1 }}>
        {text}
      </Text>
    </View>
  );
}

function AutoBody({ estimate, bed }: { estimate: LatencyEstimate; bed: number | null }) {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, padding: 14, justifyContent: 'space-between' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Icon name="sparkles" size={17} color={colors.heroText} />
        <Text variant="footnote" color="heroTextSecondary" style={{ marginLeft: 6, fontFamily: fontFamilies.semibold }}>
          {tr().latency.estimate}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <Text variant="title2" color="heroText" tabular style={{ fontFamily: fontFamilies.bold }}>
          {`≈ ${formatDuration(estimate.minutes)}`}
        </Text>
        {bed !== null ? (
          <Text variant="footnote" color="heroTextSecondary" numberOfLines={1} style={{ marginBottom: 2 }}>
            {tr().latency.sleepStarts(formatTimeOfDay(fellAsleepAt(bed, estimate.minutes)))}
          </Text>
        ) : null}
      </View>
      <LearningProgress estimate={estimate} light />
    </View>
  );
}

interface EntryPanelProps {
  auto: boolean;
  onAutoChange: (auto: boolean) => void;
  estimate: LatencyEstimate;
  /** Ручне значення засинання, хв. */
  value: number;
  onChange: (minutes: number) => void;
  /** Коли людина лягла (хвилини від півночі): за ним показуємо, о котрій починається сон. */
  bed: number;
}

/**
 * Панель засинання у формі запису. Перемикач «Авто / Вручну» змінює не лише значення: нижня поверхня
 * з нейтральної стає градієнтною, і одразу видно, хто зараз визначає засинання — програма чи користувач.
 */
export function LatencyEntryPanel({ auto, onAutoChange, estimate, value, onChange, bed }: EntryPanelProps) {
  const step = (delta: number) => onChange(Math.min(LATENCY_MAX, Math.max(0, value + delta)));
  return (
    <View style={{ paddingHorizontal: 20 }}>
      <LatencyHeader auto={auto} estimate={estimate} onAutoChange={onAutoChange} />
      <ModeSurface
        on={auto}
        height={LATENCY_BODY_HEIGHT}
        offContent={
          <View style={{ flex: 1, paddingVertical: 14, justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14 }}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text variant="title2" tabular style={{ fontFamily: fontFamilies.bold }} accessibilityLiveRegion="polite">
                  {formatDuration(value)}
                </Text>
                <Text variant="footnote" color="secondaryLabel" numberOfLines={1}>
                  {tr().latency.sleepStarts(formatTimeOfDay(fellAsleepAt(bed, value)))}
                </Text>
              </View>
              <Stepper
                onDecrement={() => step(-LATENCY_STEP)}
                onIncrement={() => step(LATENCY_STEP)}
                canDecrement={value > 0}
                canIncrement={value < LATENCY_MAX}
                decrementLabel={tr().latency.less}
                incrementLabel={tr().latency.more}
              />
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 14 }}>
              {CHIPS.map((chip) => (
                <View key={chip} style={{ marginRight: 8 }}>
                  <Chip label={String(chip)} selected={value === chip} onPress={() => onChange(chip)} accessibilityLabel={tr().latency.chip(chip)} />
                </View>
              ))}
            </ScrollView>
          </View>
        }
        onContent={<AutoBody estimate={estimate} bed={bed} />}
      />
    </View>
  );
}

/** Така сама панель у «Параметрах»: перемикач тут постійний, а тло показує, що зараз увімкнено. */
export function LatencySettingsPanel() {
  const toast = useToast();
  const { settings, today, latencyData, updateSettings } = useApp();
  const estimate = estimateLatency(latencyData, today);
  const auto = settings.autoLatency;

  const change = async (next: boolean) => {
    try {
      await updateSettings({ autoLatency: next });
    } catch (failure) {
      toast.show(failure instanceof Error ? failure.message : tr().common.settingsFailed, 'info');
    }
  };

  return (
    <View style={{ marginTop: 20 }}>
      <LatencyHeader auto={auto} estimate={estimate} onAutoChange={change} />
      <ModeSurface
        on={auto}
        height={96}
        offContent={
          <View style={{ flex: 1, padding: 14, justifyContent: 'space-between' }}>
            <Text variant="subhead" numberOfLines={2}>
              {tr().latency.manualHint}
            </Text>
            <LearningProgress estimate={estimate} />
          </View>
        }
        onContent={
          <View style={{ flex: 1, padding: 14, justifyContent: 'space-between' }}>
            <Text variant="subhead" color="heroText" numberOfLines={2}>
              {tr().latency.autoHint(formatDuration(estimate.minutes))}
            </Text>
            <LearningProgress estimate={estimate} light />
          </View>
        }
      />
      <Text variant="footnote" color="secondaryLabel" style={{ marginTop: 8, paddingHorizontal: 8 }}>
        {tr().latency.footnote}
      </Text>
    </View>
  );
}
