import { Pressable, Text } from 'react-native';
import { notesColors, notesStyles as ui } from '../constants/NotesTheme';

export function NotesAction({ label, onPress, primary, disabled, expanded, danger }: {
  label: string; onPress: () => void; primary?: boolean; disabled?: boolean; expanded?: boolean; danger?: boolean;
}) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled, expanded }}
    disabled={disabled} onPress={onPress}
    style={({ pressed }) => [ui.action, primary && ui.primary, (pressed || disabled) && { opacity: 0.55 }]}>
    <Text style={[ui.actionText, primary && ui.primaryText, danger && { color: notesColors.error }]}>{label}</Text>
  </Pressable>;
}
