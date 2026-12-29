<div align="center">

<img src="images/logo.png" width="128" alt="Sleep Tracker logo">

# Sleep Tracker

Спокійний офлайн-щоденник сну для Android

**Версія 1.4.0**

[![Release](https://img.shields.io/badge/release-v1.4.0-0984E3)](https://github.com/MaletsTaras/sleep-tracker/releases/tag/v1.4.0)
[![Downloads](https://img.shields.io/github/downloads/MaletsTaras/sleep-tracker/total)](https://github.com/MaletsTaras/sleep-tracker/releases)
![Android](https://img.shields.io/badge/Android-7.0%2B-3DDC84?logo=android&logoColor=white)
[![License](https://img.shields.io/github/license/MaletsTaras/sleep-tracker)](../LICENSE)

[![APK](https://img.shields.io/badge/%D0%97%D0%B0%D0%B2%D0%B0%D0%BD%D1%82%D0%B0%D0%B6%D0%B8%D1%82%D0%B8-APK-6C5CE7?style=for-the-badge&logo=android&logoColor=white)](https://github.com/MaletsTaras/sleep-tracker/releases/latest/download/sleep-tracker.apk)

---

[English](../README.md) | **Українська** | [Deutsch](README_de.md)

</div>

---

Sleep Tracker — тихий і приватний щоденник сну. Щоранку ви записуєте, скільки спали, а застосунок перетворює записи на зрозумілу статистику за тиждень, місяць і рік. Працює повністю офлайн, без акаунта, реклами й аналітики. Ваші записи лишаються у телефоні.

## Що нового у 1.4.0

- **Англійський інтерфейс.** Оберіть англійську, українську або мову телефону в *Параметри → Мова*.
- **Переклад усього:** дати, числа, сповіщення, повідомлення про помилки, демо-дані та віджети.
- **Назви застосунку й віджетів** у переліку віджетів відповідають мові телефону.
- **391 порада й факт англійською**, а також англійська стрічка порад з інтернету.

## Можливості

- **Швидкий запис**: Введіть минулу ніч за тривалістю або за часом сну й пробудження. Можна записати сьогодні чи будь-який минулий день.
- **Засинання**: Вкажіть, скільки засинали, або нехай застосунок визначить типове значення за вашими записами.
- **Статистика**: Середній і типовий сон, ціль, недосип, регулярність, ночі за діапазонами годин, закономірності за днями тижня і порівняння з попереднім періодом.
- **Рік у крапках**: Увесь рік на одній сітці, квадратик на кожну ніч, тож закономірності видно одразу.
- **Нагадування**: М’яка підказка, якщо ніч ще не записана.
- **Віджети**: «Сон за ніч», «Сім ночей» і «Порада дня» на головному екрані, у світлій і темній темах.
- **Поради й факти**: 391 вбудована порада й факт, а також необов’язкова онлайн-стрічка, яка оновлюється раз на добу.
- **Ваші дані**: Резервна копія текстом і відновлення, а також демо-режим, щоб спробувати застосунок до власних записів.

[Усі релізи та зміни](../CHANGELOG.md)

## Скриншоти

> Скриншоти поки англійською.

### Запис сну

Вкажіть, коли лягли спати й прокинулися, або введіть тривалість напряму. Історія завжди за один дотик.

<p align="center">
  <img src="screenshots/sleeprecord_time_dark.jpg" width="32%" alt="sleeprecord_time_dark">
  <img src="screenshots/sleeprecord_hours_dark.jpg" width="32%" alt="sleeprecord_hours_dark">
  <img src="screenshots/history_dark.jpg" width="32%" alt="history_dark">
</p>

### Статистика

Тиждень, місяць і рік одним поглядом: середні значення, прогрес до цілі, регулярність і весь рік у крапках.

<p align="center">
  <img src="screenshots/statistics_week_dark.jpg" width="24%" alt="statistics_week_dark">
  <img src="screenshots/statistics_year_dark.jpg" width="24%" alt="statistics_year_dark">
  <img src="screenshots/statistics_yeardots_dark.jpg" width="24%" alt="statistics_yeardots_dark">
  <img src="screenshots/statistics_sleeproutine_dark.jpg" width="24%" alt="statistics_sleeproutine_dark">
</p>

### Світла й темна теми

Застосунок слідує системній темі, або ж її можна вибрати в налаштуваннях.

<p align="center">
  <img src="screenshots/main_light.jpg" width="24%" alt="main_light">
  <img src="screenshots/main_dark.jpg" width="24%" alt="main_dark">
  <img src="screenshots/sleeprecord_time_light.jpg" width="24%" alt="sleeprecord_time_light">
  <img src="screenshots/sleeprecord_time_dark.jpg" width="24%" alt="sleeprecord_time_dark">
</p>

### Мови

Застосунок має **українську** та **англійську**. Німецьку заплановано.

<p align="center">
  <img src="screenshots/settings1_dark.jpg" width="32%" alt="settings1_dark">
</p>

## Встановлення

1. Завантажте **sleep-tracker.apk** з [останнього релізу](https://github.com/MaletsTaras/sleep-tracker/releases/latest/download/sleep-tracker.apk).
2. Відкрийте файл на телефоні та дозвольте **встановлення невідомих застосунків** для браузера чи файлового менеджера.
3. Якщо Play Protect попереджає про невідомого розробника: **Детальніше → Все одно встановити**.

Щоб оновити, встановіть новий APK поверх старого. Записи збережуться. Потрібен Android 7.0 або новіший.

## Приватність

Без акаунта, реклами й аналітики. Застосунок ніколи не надсилає ваші записи. Він лише завантажує публічний файл із порадами, і це можна вимкнути в налаштуваннях.

## Плани

- Німецька мова
- Дані про сон зі смарт-годинника через Health Connect

## Для розробників

Зроблено на Expo і React Native (TypeScript). Документація для розробників англійською.

[Зібрати APK](APK_ua.md) · [Архітектура](ARCHITECTURE_ua.md) · [Історія змін (англ.)](../CHANGELOG.md) · [Уся документація](INDEX.md)

## Як створено

Застосунок написано за допомогою штучного інтелекту (Claude від Anthropic). Автор визначає вимоги, тестує застосунок на справжньому телефоні та приймає рішення щодо продукту.

## Ліцензія

[MIT](../LICENSE). Шрифт Inter має ліцензію [SIL Open Font License](../assets/fonts/LICENSE-Inter.txt).
