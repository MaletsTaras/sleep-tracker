/**
 * Назва застосунку й віджетів у списку телефона — мовою ТЕЛЕФОНА (перемикач у застосунку на них не впливає):
 * `values/` — англійська (для всіх мов), `values-uk/` — українська.
 *
 * У app.json цей плагін має стояти ПЕРЕД react-native-android-widget: Expo виконує такі зміни
 * у зворотному порядку, тож тоді ми правимо вже створені бібліотекою віджети.
 */
const fs = require('fs');
const path = require('path');
const { AndroidConfig, withAndroidManifest, withDangerousMod, withStringsXml } = require('expo/config-plugins');

const APP_NAME = { en: 'Sleep Tracker', uk: 'Трекер сну' };
const WIDGETS = {
  SleepToday: { en: ['Last night', 'Last night and your goal'], uk: ['Сон за ніч', 'Остання ніч і ціль'] },
  SleepWeek: { en: ['Seven nights', 'Weekly chart and average'], uk: ['Сім ночей', 'Графік за тиждень і середнє'] },
  SleepTip: { en: ['Tip of the day', 'A tip or fact about sleep and health'], uk: ['Порада дня', 'Порада чи факт про сон і здоров’я'] },
};

/** Пари «ім’я ресурсу — текст» для однієї мови. */
function stringsFor(language) {
  const items = [['app_name', APP_NAME[language]]];
  for (const [name, texts] of Object.entries(WIDGETS)) {
    const [label, description] = texts[language];
    items.push([`widget_${name.toLowerCase()}_label`, label]);
    items.push([`widget_${name.toLowerCase()}_description`, description]);
  }
  return items.map(([key, value]) => [key, value.replace(/'/g, "\\'")]);
}

module.exports = function withLocalizedNames(config) {
  config = withStringsXml(config, (mod) => {
    for (const [name, value] of stringsFor('en')) {
      // Без translatable="false" (його ставить бібліотека): інакше збірка не прийме переклад.
      mod.modResults = AndroidConfig.Strings.setStringItem([{ $: { name }, _: value }], mod.modResults);
    }
    return mod;
  });

  config = withAndroidManifest(config, (mod) => {
    const application = AndroidConfig.Manifest.getMainApplicationOrThrow(mod.modResults);
    for (const name of Object.keys(WIDGETS)) {
      const receiver = (application.receiver ?? []).find((item) => item.$['android:name'].endsWith(`.${name}`));
      if (!receiver) throw new Error(`withLocalizedNames: не знайдено віджет ${name} (перевірте порядок плагінів)`);
      receiver.$['android:label'] = `@string/widget_${name.toLowerCase()}_label`;
    }
    return mod;
  });

  return withDangerousMod(config, [
    'android',
    (mod) => {
      const dir = path.join(mod.modRequest.platformProjectRoot, 'app/src/main/res/values-uk');
      fs.mkdirSync(dir, { recursive: true });
      const lines = stringsFor('uk').map(([name, value]) => `  <string name="${name}">${value}</string>`);
      fs.writeFileSync(path.join(dir, 'strings.xml'), `<resources>\n${lines.join('\n')}\n</resources>\n`);
      return mod;
    },
  ]);
};
