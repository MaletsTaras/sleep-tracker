import { useMemo } from 'react';
import { Linking } from 'react-native';

import { formatMoment } from '../domain/format';
import { planReminders } from '../domain/reminders';
import { sendTestNotification } from '../integrations/notifications';
import { useApp } from '../state/AppContext';
import { useNotificationPermission } from '../state/useReminders';
import { ListGroup, ListRow } from '../ui/ListGroup';
import { Toggle } from '../ui/Toggle';
import { useToast } from '../ui/Toast';

export function RemindersGroup() {
  const toast = useToast();
  const { records, settings, today, updateSettings } = useApp();
  const { permission, request } = useNotificationPermission();
  const enabled = settings.reminders;
  const denied = permission !== null && permission !== 'granted';
  const next = useMemo(() => (enabled ? planReminders(records)[0] : undefined), [records, enabled, today]);

  const fail = () => toast.show('Не вдалося налаштувати сповіщення', 'info');

  /** Питає дозвіл, а якщо система вже не показує запит — відкриває налаштування телефону. */
  const allow = async () => {
    try {
      if (permission === 'blocked') await Linking.openSettings();
      else if ((await request()) === 'blocked') await Linking.openSettings();
    } catch {
      fail();
    }
  };

  const toggle = async (value: boolean) => {
    try {
      await updateSettings({ reminders: value });
      if (value && denied) await allow();
    } catch {
      fail();
    }
  };

  const test = async () => {
    try {
      if (denied) {
        await allow();
        return;
      }
      await sendTestNotification();
      toast.show('Сповіщення прийде за кілька секунд');
    } catch {
      fail();
    }
  };

  const footer = !enabled
    ? 'Застосунок не надсилатиме жодних сповіщень.'
    : `Вранці, коли ви зазвичай прокидаєтесь, потім через 4 години й о 20:30, доки ніч не записано. Наступного ранку нагадаємо й про пропущену.${
        next ? ` Найближче: ${formatMoment(next.at, today)}.` : ''
      }`;

  return (
    <ListGroup header="Нагадування" footer={footer}>
      <ListRow
        icon="bell"
        title="Нагадувати записати ніч"
        right={<Toggle value={enabled} onValueChange={toggle} accessibilityLabel="Нагадувати записати ніч" />}
      />
      {enabled && denied ? (
        <ListRow icon="info" title="Дозволити сповіщення" subtitle="Без дозволу телефон їх не покаже" onPress={allow} chevron />
      ) : null}
      {enabled ? <ListRow icon="sparkles" title="Надіслати пробне сповіщення" onPress={test} chevron /> : null}
    </ListGroup>
  );
}
