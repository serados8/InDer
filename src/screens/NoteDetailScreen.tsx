import { ScrollView, Text, View } from 'react-native';
import { useEffect, useState } from 'react';
import { NotificationService } from '../services/NotificationService';
import { useNow } from '../hooks/useNow';
import { NoteWithReminder } from '../models/Note';
import { notesColors, notesStyles as ui } from '../constants/NotesTheme';
import { NotesAction } from '../components/NotesAction';
import { formatDate } from '../utils/DateUtils';

interface NoteDetailScreenProps {
  note: NoteWithReminder;
  busy: boolean;
  onBack: () => void;
  onEdit: () => void;
  onComplete: () => void;
  onReminder: () => void;
  onDeleteReminder: () => void;
  onDelete: () => void;
}

export function NoteDetailScreen(props: NoteDetailScreenProps) {
  const { note, busy } = props;
  const now = useNow();
  const [scheduleStatus, setScheduleStatus] = useState('Memeriksa jadwal perangkat…');
  useEffect(() => {
    let active = true;
    if (!note.Reminder) return;
    void NotificationService.isScheduled(note.Id).then(scheduled => {
      if (active) setScheduleStatus(scheduled ? ''
        : 'Jadwal belum aktif. Coba simpan ulang pengingat.');
    }).catch(() => { if (active) setScheduleStatus('Jadwal perangkat gagal diperiksa.'); });
    return () => { active = false; };
  }, [note.Id, note.Reminder, now]);
  const deadline = note.Reminder?.ReminderDateTime;
  const expired = !!deadline && Date.parse(deadline) <= now;

  return <ScrollView style={ui.page} contentContainerStyle={ui.content}>
    <View style={ui.toolbar}>
      <NotesAction label="‹ Kembali" onPress={props.onBack} disabled={busy} />
      <NotesAction label="Edit" onPress={props.onEdit} disabled={busy} />
    </View>
    <Text accessibilityRole="header" style={ui.title} selectable>{note.Title}</Text>
    <Text style={ui.muted}>{formatDate(note.UpdatedAt)} · {note.IsCompleted ? 'Selesai' : 'Belum selesai'}</Text>
    {!!note.Content && <Text style={{ color: notesColors.text, fontSize: 17, lineHeight: 25 }} selectable>{note.Content}</Text>}

    <View style={ui.panel}>
      <View style={{ paddingVertical: 14, gap: 5 }}>
        <Text style={ui.heading}>Pengingat</Text>
        {deadline && <Text style={ui.muted}>{expired ? 'Terlewat · ' : ''}{formatDate(deadline)}</Text>}
        {!!deadline && !expired && !!scheduleStatus && <Text style={ui.muted}>{scheduleStatus}</Text>}
      </View>
      <View style={ui.divider}>
        <NotesAction label={deadline ? 'Edit pengingat' : 'Atur pengingat'} disabled={busy} onPress={props.onReminder} />
      </View>
      {deadline && <View style={ui.divider}>
        <NotesAction label="Hapus pengingat" danger disabled={busy} onPress={props.onDeleteReminder} />
      </View>}
    </View>
    <View style={ui.panel}>
      <NotesAction label={note.IsCompleted ? 'Tandai belum selesai' : 'Tandai selesai'} disabled={busy} onPress={props.onComplete} />
      <View style={ui.divider}>
        <NotesAction label="Hapus catatan" danger disabled={busy} onPress={props.onDelete} />
      </View>
    </View>
  </ScrollView>;
}