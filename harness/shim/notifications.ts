/* Імітація expo-notifications: пам'ятає заплановане й дає «торкнутись» сповіщення з тесту. */
declare const window: any;
declare const location: any;

const q = new URLSearchParams(location.search);
const state = (window.__notif = {
  permission: q.get('perm') ?? 'granted', // granted | undetermined | denied | blocked
  scheduled: new Map<string, any>(),
  channels: [] as string[],
  requests: 0,
  listeners: new Set<(r: any) => void>(),
  tap(id: string) {
    for (const listener of state.listeners) listener({ notification: { request: { identifier: id } } });
  },
});

const permission = () => ({
  granted: state.permission === 'granted',
  status: state.permission === 'blocked' ? 'denied' : state.permission,
  canAskAgain: state.permission !== 'blocked',
});

export const AndroidImportance = { HIGH: 6 };
export const SchedulableTriggerInputTypes = { DATE: 'date', TIME_INTERVAL: 'timeInterval' };
export const setNotificationHandler = () => undefined;
export const setNotificationChannelAsync = async (id: string) => { state.channels.push(id); };
export const getPermissionsAsync = async () => permission();
export const requestPermissionsAsync = async () => {
  state.requests += 1;
  if (state.permission === 'undetermined') state.permission = 'granted';
  return permission();
};
export const scheduleNotificationAsync = async (request: any) => { state.scheduled.set(request.identifier, request); };
export const getAllScheduledNotificationsAsync = async () => [...state.scheduled.values()];
export const cancelScheduledNotificationAsync = async (id: string) => { state.scheduled.delete(id); };
export const getPresentedNotificationsAsync = async () => [];
export const dismissNotificationAsync = async () => undefined;
export const getLastNotificationResponse = () => null;
export const clearLastNotificationResponse = () => undefined;
export const addNotificationResponseReceivedListener = (listener: (r: any) => void) => {
  state.listeners.add(listener);
  return { remove: () => state.listeners.delete(listener) };
};
