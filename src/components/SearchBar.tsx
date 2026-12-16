import { StyleSheet, TextInput } from 'react-native';

export function SearchBar({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return <TextInput style={styles.input} placeholder="Cari" accessibilityLabel="Cari catatan"
    placeholderTextColor="#ACB8B4" value={value} onChangeText={onChange}
    returnKeyType="search" clearButtonMode="while-editing" keyboardAppearance="dark" />;
}

const styles = StyleSheet.create({
  input: { flex: 1, minHeight: 48, borderRadius: 16, paddingHorizontal: 16,
    backgroundColor: '#222C2A', color: '#F6F8F7', fontSize: 16 },
});
