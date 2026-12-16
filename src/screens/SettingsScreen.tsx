import { useEffect, useState } from 'react';
import { AppState, Linking, Platform, ScrollView, Text, View } from 'react-native';
import { NotificationService } from '../services/NotificationService';
import { NotesAction } from '../components/NotesAction';
import { notesStyles as ui } from '../constants/NotesTheme';

export function SettingsScreen({ onBack }: { onBack: () => void }) {
  const [status, setStatus] = useState('Memeriksa…');
  const [busy, setBusy] = useState(true);
  const [showDetails, setShowDetails] = useState(false);
  const [details, setDetails] = useState<string[]>([]);
  const [testMessage, setTestMessage] = useState('');
  async function check(request = false) {
    try {
      const allowed = await NotificationService.permission(request);
      const diagnostics = await NotificationService.diagnostics();
      setStatus(allowed ? 'Diizinkan' : 'Belum diizinkan');
      setDetails(diagnostics);
    }
    catch { setStatus('Status izin gagal diperiksa.'); }
    finally { setBusy(false); }
  }
  useEffect(() => {
    void Promise.all([NotificationService.permission(), NotificationService.diagnostics()])
      .then(([allowed, diagnostics]) => {
        setStatus(allowed ? 'Diizinkan' : 'Belum diizinkan');
        setDetails(diagnostics);
      })
      .catch(() => setStatus('Status izin gagal diperiksa.'))
      .finally(() => setBusy(false));
    const received = NotificationService.onReceived(() => {
      setTestMessage('Notifikasi diterima aplikasi. Jika banner tidak terlihat, periksa pengaturan banner dan Fokus iPhone.');
      void check();
    });
    const listener = AppState.addEventListener('change', value => { if (value === 'active') void check(); });
    return () => { listener.remove(); received.remove(); };
  }, []);
  async function testNotification() {
    setBusy(true);
    try {
      await NotificationService.test();
      setTestMessage('Uji dijadwalkan 10 detik lagi. Kembali ke layar utama iPhone dan tunggu tanpa menutup paksa Expo Go.');
      setDetails(await NotificationService.diagnostics());
    } catch (error) {
      setTestMessage(error instanceof Error ? error.message : 'Uji notifikasi gagal.');
    } finally { setBusy(false); }
  }
  return <ScrollView style={ui.page} contentContainerStyle={ui.content}>
    <NotesAction label="‹ Kembali" onPress={onBack} />
    <Text accessibilityRole="header" style={ui.title}>Pengaturan</Text>
    <Text style={ui.heading}>Notifikasi</Text>
    <View style={ui.panel}>
      <View style={{ paddingVertical: 14 }}>
        <Text style={ui.muted}>{status}</Text>
      </View>
      {Platform.OS !== 'web' && <>
        {status !== 'Diizinkan' && <View style={ui.divider}>
          <NotesAction label="Minta izin" disabled={busy} onPress={() => { setBusy(true); void check(true); }} />
        </View>}
        <View style={ui.divider}>
          <NotesAction label="Uji notifikasi · 10 detik" disabled={busy} onPress={() => void testNotification()} />
        </View>
        <View style={ui.divider}>
          <NotesAction label="Pengaturan perangkat" onPress={() => {
            void Linking.openSettings().catch(() => setStatus('Pengaturan perangkat gagal dibuka.'));
          }} />
        </View>
      </>}
      {!!details.length && <View style={ui.divider}>
        <NotesAction label={showDetails ? 'Tutup rincian' : 'Rincian notifikasi'} expanded={showDetails}
          onPress={() => setShowDetails(value => !value)} />
        {showDetails && <View style={{ gap: 8, paddingBottom: 14 }}>
          {details.map(detail => <Text key={detail} style={ui.muted}>{detail}</Text>)}
        </View>}
      </View>}
    </View>
    {!!testMessage && <Text accessibilityLiveRegion="polite" style={ui.muted}>{testMessage}</Text>}
    <Text style={ui.muted}>InDer 1.0.0 · Catatan tersimpan di perangkat.</Text>
  </ScrollView>;
}