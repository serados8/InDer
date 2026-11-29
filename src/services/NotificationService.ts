import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AndroidImportance, IosAuthorizationStatus } from 'expo-notifications';
import { Note } from '../models/Note';
import { validateReminderDate } from '../utils/ValidationUtils';

class NotificationError extends Error {}

async function scheduleVerified(request: Notifications.NotificationRequestInput, date: Date) {
  validateReminderDate(date);
  let identifier = request.identifier;
  try {
    identifier = await Notifications.scheduleNotificationAsync(request);
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    if (date.getTime() > Date.now() && !scheduled.some(item => item.identifier === identifier)) {
      throw new Error('Jadwal tidak ditemukan.');
    }
  } catch {
    if (identifier) {
      try { await Notifications.cancelScheduledNotificationAsync(identifier); }
      catch {
        throw new NotificationError('Notifikasi gagal diverifikasi dan jadwal gagal dibersihkan. Notifikasi mungkin masih berbunyi.');
      }
    }
    throw new NotificationError('Notifikasi gagal dijadwalkan atau diverifikasi. Coba simpan pengingat lagi.');
  }
}

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false,
    }),
  });
}

export const NotificationService = {
  async permission(request = false): Promise<boolean> {
    if (Platform.OS === 'web') return false;
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('pengingat', {
        name: 'Pengingat catatan', importance: AndroidImportance.HIGH,
      });
    }
    const status = request
      ? await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } })
      : await Notifications.getPermissionsAsync();
    return status.granted || status.ios?.status === IosAuthorizationStatus.PROVISIONAL;
  },
  async cancel(noteId: number) {
    try {
      if (Platform.OS !== 'web') await Notifications.cancelScheduledNotificationAsync(`inder-note-${noteId}`);
    } catch {
      throw new Error('Notifikasi gagal dibatalkan. Pengingat belum dihapus. Silakan coba lagi.');
    }
  },
  async schedule(note: Note, date: Date) {
    await scheduleVerified({
      identifier: `inder-note-${note.Id}`,
      content: {
        title: note.Title,
        body: note.Content.trim() || 'Saatnya memeriksa catatan ini di InDer.',
        sound: 'default', data: { NoteId: note.Id },
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date,
        ...(Platform.OS === 'android' ? { channelId: 'pengingat' } : {}) },
    }, date);
  },
  async diagnostics() {
    if (Platform.OS === 'web') return ['Notifikasi lokal tersedia di iPhone dan Android.'];
    const status = await Notifications.getPermissionsAsync();
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    const lines = [`Pengingat dalam antrean perangkat: ${scheduled.filter(item => item.identifier.startsWith('inder-note-')).length}`];
    if (status.ios) {
      const describe = (value: boolean | null) => value === null ? 'Tidak diketahui' : value ? 'Aktif' : 'Nonaktif';
      if (status.ios.status === IosAuthorizationStatus.PROVISIONAL) {
        lines.push('Izin sementara: notifikasi dapat masuk tanpa banner atau suara.');
      }
      lines.push(`Banner: ${describe(status.ios.allowsAlert)}`, `Suara: ${describe(status.ios.allowsSound)}`,
        `Layar terkunci: ${describe(status.ios.allowsDisplayOnLockScreen)}`);
    }
    return lines;
  },
  async isScheduled(noteId: number) {
    if (Platform.OS === 'web') return false;
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    return scheduled.some(item => item.identifier === `inder-note-${noteId}`);
  },
  onReceived(callback: () => void) {
    if (Platform.OS === 'web') return { remove() {} };
    return Notifications.addNotificationReceivedListener(notification => {
      if (notification.request.identifier === 'inder-test') callback();
    });
  },
  async test() {
    try {
      if (!await NotificationService.permission(true)) throw new NotificationError('Izin notifikasi diperlukan untuk menjalankan uji.');
      await Notifications.cancelScheduledNotificationAsync('inder-test');
      const date = new Date(Date.now() + 10000);
      await scheduleVerified({
        identifier: 'inder-test',
        content: { title: 'Uji pengingat InDer', body: 'Notifikasi lokal berhasil diterima.', sound: 'default' },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date,
          ...(Platform.OS === 'android' ? { channelId: 'pengingat' } : {}) },
      }, date);
    } catch (error) {
      if (error instanceof NotificationError) throw error;
      throw new Error('Uji notifikasi gagal. Periksa izin notifikasi dan coba lagi.');
    }
  },
};
