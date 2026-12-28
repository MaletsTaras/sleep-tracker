import { Alert } from 'react-native';

import { formatRecords } from '../domain/format';
import { useToast } from '../ui/Toast';
import { useApp } from './AppContext';
import { tr } from '../i18n';

/**
 * Дії з демонстраційними даними для всіх екранів. Якщо користувач змінював демонстраційні ночі,
 * «Прибрати» питає, що з ними робити, — інакше вони лишались би мовчки й «демо не видалялось повністю».
 */
export function useDemoControls() {
  const toast = useToast();
  const { demo, loadDemoData, removeDemoData } = useApp();

  const guard = async (action: () => Promise<void>) => {
    try {
      await action();
    } catch (failure) {
      toast.show(failure instanceof Error ? failure.message : tr().common.actionFailed, 'info');
    }
  };

  const load = () => guard(async () => toast.show(tr().demo.added(formatRecords(await loadDemoData()))));

  const run = (includeEdited: boolean) =>
    guard(async () => toast.show(tr().demo.removed(formatRecords(await removeDemoData({ includeEdited })))));

  const remove = () => {
    if (demo.edited === 0) {
      void run(false);
      return;
    }
    const texts = tr().demo;
    const cancel = { text: tr().common.cancel, style: 'cancel' as const };
    if (demo.pure === 0) {
      Alert.alert(texts.removeTitle, texts.allEdited(demo.edited), [
        cancel,
        { text: texts.removeN(demo.edited), style: 'destructive', onPress: () => void run(true) },
      ]);
      return;
    }
    Alert.alert(texts.removeTitle, texts.someEdited(demo.edited), [
      cancel,
      { text: texts.onlyDemo(demo.pure), onPress: () => void run(false) },
      { text: texts.withEdited(demo.pure + demo.edited), style: 'destructive', onPress: () => void run(true) },
    ]);
  };

  return { counts: demo, load, remove };
}
