/**
 * Вигляд віджетів. Це не звичайні компоненти React Native: бібліотека перетворює їх на картинку Android,
 * тому тут лише її власні елементи (FlexWidget, TextWidget) і без гачків.
 */
import React from 'react';
import { FlexWidget, TextWidget } from 'react-native-android-widget';

import { formatClock, formatDuration } from '../domain/format';
import { darkColors, lightColors, type Palette } from '../theme/colors';
import type { WidgetSnapshot } from './model';
import { WIDGET_TEXT } from './strings';

type Color = `#${string}`;
const hex = (value: string) => value as Color;

const FONT = { regular: 'Inter-Regular', medium: 'Inter-Medium', semibold: 'Inter-SemiBold', bold: 'Inter-Bold' };
/** Дотик по кнопці «Записати» відкриває форму запису (див. useWidgets). */
export const ADD_URI = 'sleeptracker://add';

interface ViewProps {
  snapshot: WidgetSnapshot;
  colors: Palette;
  /** Розмір віджета на екрані, dp. */
  width: number;
  height: number;
}

function Panel({ colors, children }: { colors: Palette; children?: React.ReactNode }) {
  return (
    <FlexWidget
      clickAction="OPEN_APP"
      style={{
        height: 'match_parent',
        width: 'match_parent',
        flexDirection: 'column',
        justifyContent: 'space-between',
        backgroundColor: hex(colors.card),
        borderRadius: 24,
        padding: 14,
      }}
    >
      {children}
    </FlexWidget>
  );
}

function Label({ text, colors }: { text: string; colors: Palette }) {
  return <TextWidget text={text} maxLines={1} truncate="END" style={{ fontSize: 13, fontFamily: FONT.medium, color: hex(colors.secondaryLabel) }} />;
}

export function TodayView({ snapshot, colors }: ViewProps) {
  const { lastNight, goalMinutes } = snapshot;
  const reached = lastNight !== null && lastNight >= goalMinutes;
  return (
    <Panel colors={colors}>
      <Label text={WIDGET_TEXT.lastNight} colors={colors} />
      {lastNight === null ? (
        <TextWidget text={WIDGET_TEXT.noRecord} maxLines={2} style={{ fontSize: 17, fontFamily: FONT.semibold, color: hex(colors.label) }} />
      ) : (
        <TextWidget
          text={formatClock(lastNight)}
          maxLines={1}
          style={{ fontSize: 36, fontFamily: FONT.bold, color: hex(colors.label) }}
        />
      )}
      {lastNight === null ? (
        <FlexWidget
          clickAction="OPEN_URI"
          clickActionData={{ uri: ADD_URI }}
          style={{ width: 'match_parent', height: 34, borderRadius: 17, backgroundColor: hex(colors.accent), alignItems: 'center', justifyContent: 'center' }}
        >
          <TextWidget text={WIDGET_TEXT.record} style={{ fontSize: 14, fontFamily: FONT.semibold, color: hex(colors.onAccent) }} />
        </FlexWidget>
      ) : (
        <TextWidget
          text={reached ? WIDGET_TEXT.goalReached : WIDGET_TEXT.goal(formatDuration(goalMinutes))}
          maxLines={1}
          truncate="END"
          style={{ fontSize: 13, fontFamily: FONT.medium, color: hex(reached ? colors.positive : colors.secondaryLabel) }}
        />
      )}
    </Panel>
  );
}

export function WeekView({ snapshot, colors, height }: ViewProps) {
  const { week, average, goalMinutes } = snapshot;
  // Заголовок, відступи й підписи днів займають близько 70 dp; решта — стовпчики.
  const plot = Math.max(24, Math.round(height - 74));
  const top = Math.max(goalMinutes, ...week.map((day) => day.minutes ?? 0));
  return (
    <Panel colors={colors}>
      <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', justifyContent: 'space-between' }}>
        <Label text={WIDGET_TEXT.week} colors={colors} />
        <TextWidget
          text={average === null ? WIDGET_TEXT.noData : WIDGET_TEXT.average(formatDuration(average))}
          maxLines={1}
          style={{ fontSize: 13, fontFamily: FONT.semibold, color: hex(colors.label) }}
        />
      </FlexWidget>
      <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'flex-end' }}>
        {week.map((day) => (
          <FlexWidget key={day.date} style={{ flex: 1, flexDirection: 'column', alignItems: 'center' }}>
            <FlexWidget
              style={{
                width: 14,
                height: day.minutes === null ? 4 : Math.max(6, Math.round((day.minutes / top) * plot)),
                borderRadius: 5,
                backgroundColor: hex(day.minutes === null ? colors.fillStrong : day.minutes >= goalMinutes ? colors.positive : colors.chartBar),
              }}
            />
            <TextWidget
              text={day.label}
              style={{ fontSize: 11, marginTop: 4, fontFamily: FONT.medium, color: hex(colors.secondaryLabel) }}
            />
          </FlexWidget>
        ))}
      </FlexWidget>
    </Panel>
  );
}

export function TipView({ snapshot, colors, height }: ViewProps) {
  const { tip } = snapshot;
  return (
    <Panel colors={colors}>
      <Label text={tip?.kind === 'fact' ? WIDGET_TEXT.fact : WIDGET_TEXT.tip} colors={colors} />
      <FlexWidget style={{ flex: 1, width: 'match_parent', justifyContent: 'center' }}>
        <TextWidget
          text={tip?.text ?? ''}
          maxLines={Math.max(2, Math.floor((height - 50) / 20))}
          truncate="END"
          style={{ fontSize: 15, fontFamily: FONT.medium, color: hex(colors.label) }}
        />
      </FlexWidget>
    </Panel>
  );
}

export const THEMES = { light: lightColors, dark: darkColors };
