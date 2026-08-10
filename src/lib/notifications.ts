import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

/**
 * Local (in-app) notifications only.
 *
 * Remote push via expo-notifications is unavailable in Expo Go on Android since
 * SDK 53 and needs a development build; local notifications keep working, which
 * is all this app schedules.
 */

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

let permissionChecked = false;
let permissionGranted = false;

export async function ensureNotificationPermission() {
  if (Platform.OS === 'web') return false;
  if (permissionChecked) return permissionGranted;
  permissionChecked = true;

  try {
    const current = await Notifications.getPermissionsAsync();
    permissionGranted = current.granted;
    if (!permissionGranted && current.canAskAgain) {
      const asked = await Notifications.requestPermissionsAsync();
      permissionGranted = asked.granted;
    }

    if (permissionGranted && Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'General',
        importance: Notifications.AndroidImportance.DEFAULT,
        lightColor: '#6C5CE7',
      });
    }
  } catch {
    permissionGranted = false;
  }

  return permissionGranted;
}

/** Fires a banner immediately (null trigger) if permission allows. */
export async function pushLocalNotification(title: string, body: string) {
  if (Platform.OS === 'web') return;
  const granted = await ensureNotificationPermission();
  if (!granted) return;

  await Notifications.scheduleNotificationAsync({
    content: { title, body },
    trigger: null,
  });
}

/** Daily reminder to log the day's spending. */
export async function scheduleDailyReminder(hour = 20, minute = 0) {
  const granted = await ensureNotificationPermission();
  if (!granted) return null;

  return Notifications.scheduleNotificationAsync({
    content: {
      title: 'Log today’s spending',
      body: 'Take 30 seconds to record today’s transactions.',
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
    },
  });
}

export async function cancelAllScheduled() {
  if (Platform.OS === 'web') return;
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
}

/* -------------------------------------------------------------------------- */
/* Khata due-date reminders                                                    */
/* -------------------------------------------------------------------------- */

/** Days after the due date at which to nudge again. 0 = the due date itself. */
const ESCALATION_DAYS = [0, 3, 7];

/**
 * Schedules escalating reminders for one unsettled entry: on the due date at
 * 09:00, then again 3 and 7 days later. Instants already in the past are
 * skipped, so back-dating an entry never fires a burst of stale alerts.
 *
 * Returns the scheduled ids to store on `entry.reminderIds`.
 */
export async function scheduleDueReminders(params: {
  dueDate: string;
  partyName: string;
  amountLabel: string;
}) {
  if (Platform.OS === 'web') return [];
  const granted = await ensureNotificationPermission();
  if (!granted) return [];

  const due = new Date(params.dueDate);
  const ids: string[] = [];

  for (const offset of ESCALATION_DAYS) {
    const when = new Date(due);
    when.setDate(when.getDate() + offset);
    when.setHours(9, 0, 0, 0);
    if (when.getTime() <= Date.now()) continue;

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title:
          offset === 0
            ? `${params.amountLabel} due today`
            : `${params.amountLabel} overdue by ${offset} day${offset === 1 ? '' : 's'}`,
        body:
          offset === 0
            ? `${params.partyName} owes you ${params.amountLabel}. Send a reminder?`
            : `${params.partyName} still hasn't paid ${params.amountLabel}.`,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: when,
      },
    }).catch(() => null);

    if (id) ids.push(id);
  }

  return ids;
}

/**
 * Cancels specific scheduled reminders. Deliberately narrower than
 * `cancelAllScheduled()`, which would also kill the daily spending reminder.
 */
export async function cancelReminders(ids?: string[]) {
  if (Platform.OS === 'web' || !ids?.length) return;
  await Promise.all(
    ids.map((id) => Notifications.cancelScheduledNotificationAsync(id).catch(() => {})),
  );
}
