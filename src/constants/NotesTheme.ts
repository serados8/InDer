import { StyleSheet } from 'react-native';

export const notesColors = { background: '#101515', panel: '#202826', text: '#F6F8F7',
  muted: '#ACB8B4', accent: '#8DE0C1', line: '#34413D', error: '#FFB4AB' };

export const notesStyles = StyleSheet.create({
  page: { flex: 1, backgroundColor: notesColors.background },
  content: { width: '100%', maxWidth: 680, alignSelf: 'center', padding: 20, gap: 16 },
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  title: { color: notesColors.text, fontSize: 32, fontWeight: '700' },
  heading: { color: notesColors.text, fontSize: 17, fontWeight: '600' },
  muted: { color: notesColors.muted, fontSize: 14 },
  panel: { backgroundColor: notesColors.panel, borderRadius: 16, paddingHorizontal: 16 },
  action: { minHeight: 48, justifyContent: 'center', borderRadius: 12, paddingVertical: 8, paddingHorizontal: 8 },
  actionText: { color: notesColors.accent, fontWeight: '600', fontSize: 16 },
  primary: { backgroundColor: notesColors.accent, paddingHorizontal: 16 },
  primaryText: { color: '#102821' },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: notesColors.line },
});