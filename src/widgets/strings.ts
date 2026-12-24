/** Усі тексти віджетів — в одному місці, щоб згодом їх було легко перекласти. */
export const WIDGET_TEXT = {
  lastNight: 'Сон за ніч',
  goal: (value: string) => `Ціль ${value}`,
  goalReached: 'Ціль досягнуто',
  noRecord: 'Ще не записано',
  record: 'Записати',
  week: '7 ночей',
  average: (value: string) => `середнє ${value}`,
  noData: 'Немає записів',
  tip: 'Порада',
  fact: 'Факт',
  hours: 'год',
  minutes: 'хв',
} as const;
