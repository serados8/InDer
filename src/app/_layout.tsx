import { Stack, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { AppStateProvider, useAppState } from '../state/AppStateProvider';
import { styles } from '../constants/Theme';
import { notesColors } from '../constants/NotesTheme';

function Routes() {
  const { busy } = useAppState();
  return <Stack screenOptions={{ headerShown: false, animation: 'none', gestureEnabled: !busy }} />;
}

export default function RootLayout() {
  const path = usePathname();
  const dark = path === '/' || path === '/create' || path === '/settings' || /^\/notes\/[^/]+(?:\/edit)?\/?$/.test(path);
  return <SafeAreaProvider><SafeAreaView style={[styles.page, dark && { backgroundColor: notesColors.background }]}>
    <StatusBar style={dark ? 'light' : 'dark'} />
    <AppStateProvider><Routes /></AppStateProvider>
  </SafeAreaView></SafeAreaProvider>;
}
