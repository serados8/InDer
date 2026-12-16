import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { NoteWithReminder } from '../models/Note';
import { formatDate } from '../utils/DateUtils';

export function NoteCard({ note, now, onPress }: { note: NoteWithReminder; now: number; onPress: () => void }) {
  const deadline = note.Reminder?.ReminderDateTime;
  return <Pressable accessibilityRole="button" onPress={onPress}
    style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
    <View style={styles.body}>
      <Text style={styles.title} numberOfLines={1}>{note.Title}</Text>
      {!!note.Content && <Text style={styles.preview} numberOfLines={1}>{note.Content}</Text>}
      {deadline && <Text style={styles.reminder} numberOfLines={1}>
        {new Date(deadline).getTime() <= now ? 'Terlewat' : 'Pengingat'} · {formatDate(deadline)}
      </Text>}
    </View>
    {note.IsCompleted && <Text accessibilityLabel="Selesai" style={styles.reminder}>✓</Text>}
  </Pressable>;
}

const styles = StyleSheet.create({
  row: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 14,
    backgroundColor: '#202826', paddingHorizontal: 15, paddingVertical: 12 },
  pressed: { backgroundColor: '#303B38' },
  body: { flex: 1, gap: 3 },
  title: { color: '#F6F8F7', fontSize: 17, fontWeight: '600' },
  preview: { color: '#ACB8B4', fontSize: 14 },
  reminder: { color: '#8DE0C1', fontSize: 13 },
});
