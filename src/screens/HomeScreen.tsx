import { useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { NoteFilter, NoteWithReminder } from '../models/Note';
import { filterNotes } from '../domain/NoteRules';
import { getUpcomingNotes } from '../domain/ReminderRules';
import { SearchBar } from '../components/SearchBar';
import { NoteCard } from '../components/NoteCard';
import { useNow } from '../hooks/useNow';

interface HomeScreenProps {
  notes: NoteWithReminder[];
  onOpen: (id: number) => void;
  onCreate: () => void;
  onSettings: () => void;
}

const filters = ['Semua', 'Belum selesai', 'Selesai', 'Memiliki reminder', 'Mendatang'] as const;
type Filter = NoteFilter | 'Mendatang';

export function HomeScreen({ notes, onOpen, onCreate, onSettings }: HomeScreenProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('Semua');
  const [showFilters, setShowFilters] = useState(false);
  const now = useNow();
  const visible = filter === 'Mendatang'
    ? filterNotes(getUpcomingNotes(notes, now), query, 'Semua')
    : filterNotes(notes, query, filter);

  return <KeyboardAvoidingView style={ui.page} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <View style={ui.header}>
      <Text accessibilityRole="header" style={ui.title}>Catatan</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Pengaturan" style={ui.icon} onPress={onSettings}>
        <Text style={ui.symbol}>⚙</Text>
      </Pressable>
    </View>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: showFilters }}
      onPress={() => setShowFilters(value => !value)} style={ui.filter}>
      <Text style={ui.accent}>{filter === 'Semua' ? 'Filter' : filter} {showFilters ? '▴' : '▾'}</Text>
    </Pressable>
    {showFilters && <View style={ui.filters}>
      {filters.map(item => <Pressable key={item} accessibilityRole="button"
        accessibilityState={{ selected: item === filter }}
        onPress={() => { setFilter(item); setShowFilters(false); }} style={ui.filter}>
        <Text style={item === filter ? ui.accent : ui.muted}>
          {item === 'Memiliki reminder' ? 'Dengan pengingat' : item}
        </Text>
      </Pressable>)}
    </View>}
    <FlatList data={visible} keyExtractor={note => String(note.Id)} contentContainerStyle={ui.list}
      keyboardShouldPersistTaps="handled" ItemSeparatorComponent={Separator}
      renderItem={({ item }) => <NoteCard note={item} now={now} onPress={() => onOpen(item.Id)} />}
      ListEmptyComponent={<Text style={ui.muted}>{notes.length ? 'Tidak ada hasil' : 'Belum ada catatan'}</Text>} />
    <View style={ui.toolbar}>
      <SearchBar value={query} onChange={setQuery} />
      <Pressable accessibilityRole="button" accessibilityLabel="Buat catatan" style={[ui.icon, ui.create]} onPress={onCreate}>
        <Text style={ui.plus}>+</Text>
      </Pressable>
    </View>
  </KeyboardAvoidingView>;
}

function Separator() {
  return <View style={ui.separator} />;
}

const ui = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#101515' },
  header: { paddingHorizontal: 20, paddingTop: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { color: '#F6F8F7', fontSize: 36, fontWeight: '700' },
  icon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: '#222C2A' },
  symbol: { fontSize: 22, color: '#E4ECE8' },
  filter: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', paddingHorizontal: 20 },
  filters: { flexDirection: 'row', flexWrap: 'wrap' },
  accent: { color: '#8DE0C1', fontSize: 14, fontWeight: '600' },
  list: { paddingHorizontal: 20, paddingBottom: 16 },
  separator: { height: 6 },
  muted: { color: '#ACB8B4', fontSize: 15 },
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20, paddingVertical: 10 },
  create: { backgroundColor: '#8DE0C1' },
  plus: { color: '#102821', fontSize: 28, lineHeight: 32 },
});
