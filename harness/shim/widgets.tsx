/** Імітація react-native-android-widget: FlexWidget і TextWidget як div, оновлення віджетів лише записуються. */
import React from 'react';

declare const window: any;

const size = (v: any) => (v === 'match_parent' ? '100%' : v === 'wrap_content' ? 'auto' : v);

export function FlexWidget({ style = {}, children }: any) {
  const { flex, width, height, ...rest } = style;
  return (
    <div style={{ display: 'flex', flexDirection: 'row', boxSizing: 'border-box', flex: flex ? `${flex} 1 0` : '0 0 auto', width: size(width), height: size(height), ...rest }}>
      {children}
    </div>
  );
}

export function TextWidget({ text, maxLines, style = {} }: any) {
  const { fontFamily, ...rest } = style;
  const weight = { 'Inter-Regular': 400, 'Inter-Medium': 500, 'Inter-SemiBold': 600, 'Inter-Bold': 700 }[fontFamily as string] ?? 400;
  return (
    <div style={{ fontFamily: 'Inter', fontWeight: weight, lineHeight: 1.25, overflow: 'hidden', display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: maxLines, ...rest }}>
      {text}
    </div>
  );
}

export async function requestWidgetUpdate({ widgetName, renderWidget }: any) {
  (window.__widgets ??= {})[widgetName] = renderWidget({ width: 250, height: 110 });
}
export function registerWidgetTaskHandler() {}
