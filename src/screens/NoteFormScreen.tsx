import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { Note } from '../models/Note';
import { notesColors, notesStyles as ui } from '../constants/NotesTheme';
import { NotesAction } from '../components/NotesAction';
import { validateTitle } from '../utils/ValidationUtils';

interface NoteFormScreenProps {
  note?: Note;
  busy: boolean;
  onSave: (title: string, content: string) => void;
  onCancel: () => void;
}

export function NoteFormScreen({ note, busy, onSave, onCancel }: NoteFormScreenProps) {
  const [title, setTitle] = useState(note?.Title ?? '');
  const [content, setContent] = useState(note?.Content ?? '');
  const [error, setError] = useState('');
  function submit() {
    try { validateTitle(title); }
    catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Judul catatan tidak valid.');
      return;
    }
    setError('');
    onSave(title, content);
  }
  return <KeyboardAvoidingView style={ui.page} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={ui.content}>
      <View style={ui.toolbar}>
        <NotesAction label="Batal" disabled={busy} onPress={onCancel} />
        <NotesAction label={busy ? 'Menyimpan…' : 'Simpan'} primary disabled={busy} onPress={submit} />
      </View>
      <Text accessibilityRole="header" style={ui.title}>{note ? 'Edit catatan' : 'Catatan baru'}</Text>
      <View style={ui.panel}>
        <TextInput accessibilityLabel="Judul" autoFocus={!note} value={title} keyboardAppearance="dark"
          placeholderTextColor={notesColors.muted} placeholder="Judul" editable={!busy}
          style={{ minHeight: 54, color: notesColors.text, fontSize: 20, fontWeight: '600' }}
          onChangeText={value => { setTitle(value); setError(''); }} />
        <TextInput accessibilityLabel="Isi catatan, opsional" multiline value={content} keyboardAppearance="dark"
          placeholderTextColor={notesColors.muted} placeholder="Tulis catatan…" editable={!busy}
          style={[ui.divider, { minHeight: 170, paddingVertical: 12, textAlignVertical: 'top',
            color: notesColors.text, fontSize: 16 }]} onChangeText={setContent} />
      </View>
      {!!error && <Text accessibilityRole="alert" style={{ color: notesColors.error }}>{error}</Text>}
    </ScrollView>
  </KeyboardAvoidingView>;
}