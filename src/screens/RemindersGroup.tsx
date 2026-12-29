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
import { tr } from '../i18n';

export function RemindersGroup() {
  const toast = useToast();
  const { records, settings, today, updateSettings, language } = useApp();
  const text = tr().reminders;
  const { permission, request } = useNotificationPermission();
  const enabled = settings.reminders;
  const denied = permission !== null && permission !== 'granted';
  const next = useMemo(() => (enabled ? planReminders(records)[0] : undefined), [records, enabled, today, language]);

  const fail = () => toast.show(text.failed, 'info');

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
      toast.show(text.testSoon);
    } catch {
      fail();
    }
  };

  const footer = !enabled ? text.off : `${text.on}${next ? text.nextAt(formatMoment(next.at, today)) : ''}`;

  return (
    <ListGroup header={text.header} footer={footer}>
      <ListRow
        icon="bell"
        title={text.toggle}
        right={<Toggle value={enabled} onValueChange={toggle} accessibilityLabel={text.toggle} />}
      />
      {enabled && denied ? (
        <ListRow icon="info" title={text.allow} subtitle={text.allowText} onPress={allow} chevron />
      ) : null}
      {enabled ? <ListRow icon="sparkles" title={text.test} onPress={test} chevron /> : null}
    </ListGroup>
  );
}
