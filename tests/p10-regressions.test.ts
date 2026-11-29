{
  const { test, beforeEach, after } = require('node:test');
  const assert = require('node:assert/strict');
  const { DatabaseSync } = require('node:sqlite');
  const { readFileSync } = require('node:fs');
  const Module = require('node:module');
  const ts = require('typescript');
  let db = new DatabaseSync(':memory:');
  const realNow = Date.now;
  let now = realNow();
  Date.now = () => now;
  let failQueue = false, failCancel = false, failPermission = false, failRead = false, failInit = false;
  let failClose = false, failCleanup = false;
  let advancePermission = 0, permissionCalls = 0, cancelCalls = 0, closeCalls = 0;
  const pending = new Map<string, any>();
  let received: (notification: any) => void = () => {};
  const adapter = {
    async execAsync(sql: string) { if (failInit) throw new Error('PRIVATE init failure'); db.exec(sql); },
    async getFirstAsync(sql: string, ...params: any[]) {
      if (failRead) throw new Error('SQLITE_BUSY /private/inder.db');
      return db.prepare(sql).get(...params) ?? null;
    },
    async getAllAsync(sql: string, ...params: any[]) { return db.prepare(sql).all(...params); },
    async runAsync(sql: string, ...params: any[]) {
      const result = db.prepare(sql).run(...params);
      return { changes: result.changes, lastInsertRowId: Number(result.lastInsertRowid) };
    },
    async withTransactionAsync(action: () => Promise<void>) { await action(); },
    async closeAsync() { closeCalls++; if (failClose) throw new Error('Close failed'); },
  };
  const notifications = {
    IosAuthorizationStatus: { PROVISIONAL: 3 },
    SchedulableTriggerInputTypes: { DATE: 'date' },
    setNotificationHandler() {},
    async getPermissionsAsync() {
      if (failPermission) throw new Error('Native permission bridge failed: private details');
      return { granted: true };
    },
    async requestPermissionsAsync() {
      permissionCalls++;
      now += advancePermission;
      return notifications.getPermissionsAsync();
    },
    async scheduleNotificationAsync(request: any) { pending.set(request.identifier, request); return request.identifier; },
    async getAllScheduledNotificationsAsync() {
      if (failQueue) throw new Error('Native queue unavailable');
      return [...pending.values()];
    },
    async cancelScheduledNotificationAsync(id: string) {
      cancelCalls++;
      if (failCancel || (failCleanup && cancelCalls > 1)) throw new Error('Native cancel bridge failed: private details');
      pending.delete(id);
    },
    addNotificationReceivedListener(callback: typeof received) { received = callback; return { remove() {} }; },
  };
  const originalLoad = Module._load;
  Module._load = function (id: string, parent: NodeModule, main: boolean) {
    if (id === 'expo-sqlite') return { openDatabaseAsync: async () => adapter };
    if (id === 'expo-notifications') return notifications;
    if (id === 'react-native') return { Platform: { OS: 'ios' }, StyleSheet: { create: (value: any) => value },
      ScrollView: 'ScrollView', Text: 'Text', View: 'View' };
    if (id === '@react-native-community/datetimepicker') return () => null;
    if (id === 'react') return { ...originalLoad.call(Module, id, parent, main),
      useState: (initial: any) => [typeof initial === 'function' ? initial() : initial, () => {}], useEffect: () => {} };
    return originalLoad.call(Module, id, parent, main);
  };
  const compile = (module: NodeModule, filename: string) => {
    const output = ts.transpileModule(readFileSync(filename, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    });
    (module as NodeModule & { _compile: (code: string, name: string) => void })._compile(output.outputText, filename);
  };
  require.extensions['.ts'] = compile;
  require.extensions['.tsx'] = compile;
  const { schema } = require('../src/database/Schema.ts');
  const { NoteService } = require('../src/services/NoteService.ts');
  const { NoteRepository } = require('../src/database/NoteRepository.ts');
  const { ReminderRepository } = require('../src/database/ReminderRepository.ts');
  const { ReminderService } = require('../src/services/ReminderService.ts');
  const { NotificationService } = require('../src/services/NotificationService.ts');
  function freshDatabase() {
    delete require.cache[require.resolve('../src/database/Database.ts')];
    return require('../src/database/Database.ts');
  }
  beforeEach(() => {
    db.close(); db = new DatabaseSync(':memory:'); db.exec(schema);
    now = realNow(); pending.clear();
    failQueue = failCancel = failPermission = failRead = failInit = false;
    failClose = failCleanup = false;
    advancePermission = permissionCalls = cancelCalls = closeCalls = 0;
  });
  after(() => { db.close(); Date.now = realNow; Module._load = originalLoad; });

  test('P10-01: dialog izin melewati deadline tidak membatalkan jadwal lama', async () => {
    const id = await NoteService.save('Tugas', '');
    await ReminderService.save(id, new Date(now + 600000));
    const previous = pending.get(`inder-note-${id}`);
    cancelCalls = 0;
    advancePermission = 120000;
    await assert.rejects(() => ReminderService.save(id, new Date(now + 60000)));
    assert.equal(cancelCalls, 0, 'invalid deadline must be rejected before cancelling the old schedule');
    assert.equal(pending.get(`inder-note-${id}`), previous);
  });
  test('P10-02: gagal verifikasi uji notifikasi membersihkan jadwal yang sudah dibuat', async () => {
    failQueue = true;
    await assert.rejects(() => NotificationService.test());
    assert.equal(pending.has('inder-test'), false, 'no ghost test notification after reporting failure');
  });
  test('P10-03: kegagalan membatalkan uji memberi pesan aman berbahasa Indonesia', async () => {
    failCancel = true;
    await assert.rejects(() => NotificationService.test(), (error: Error) => {
      assert.match(error.message, /Uji notifikasi gagal/);
      assert.doesNotMatch(error.message, /Native|private/); return true;
    });
  });
  test('P10-04: kegagalan pembacaan detail tidak membocorkan raw SQLite error', async () => {
    const id = await NoteService.save('Tugas', '');
    failRead = true;
    for (const action of [() => NoteService.save('Edit', '', id), () => ReminderRepository.get(id)]) {
      await assert.rejects(action, (error: Error) => {
        assert.match(error.message, /gagal.*dimuat/);
        assert.doesNotMatch(error.message, /SQLITE_BUSY|private/); return true;
      });
    }
  });
  test('P10-05: koneksi SQLite ditutup setelah inisialisasi gagal sebelum retry', async () => {
    const database = freshDatabase(); failInit = true;
    await assert.rejects(() => database.getDatabase());
    assert.equal(closeCalls, 1);
    failInit = false;
    assert.equal(await database.getDatabase(), adapter);
  });
  test('P10-06: database versi lebih baru ditolak tanpa menulis ulang skema', async () => {
    db.exec('PRAGMA user_version = 2');
    await assert.rejects(() => freshDatabase().getDatabase(), /versi aplikasi yang lebih baru/);
    assert.equal(db.prepare('PRAGMA user_version').get().user_version, 2);
    assert.equal(closeCalls, 1);
  });
  test('P10-07: membuka edit pengingat tidak memotong detik jadwal yang tersimpan', () => {
    const { ReminderScreen } = require('../src/screens/ReminderScreen.tsx');
    const saved = new Date(now + 120000); saved.setSeconds(47, 123);
    const screen = ReminderScreen({ note: { Id: 1, Title: 'Tugas', Reminder: { ReminderDateTime: saved.toISOString() } },
      busy: false, onSave() {}, onCancel() {} });
    const picker = screen.props.children.find((child: any) => child?.props?.date instanceof Date);
    assert.equal(picker.props.date.getTime(), saved.getTime());
  });
  test('P10-08: notifikasi catatan tidak dinyatakan sebagai keberhasilan tombol uji', () => {
    let called = 0;
    NotificationService.onReceived(() => called++);
    received({ request: { identifier: 'inder-note-1' } });
    assert.equal(called, 0);
    received({ request: { identifier: 'inder-test' } });
    assert.equal(called, 1);
  });
  test('P10-09: catatan hilang ditolak sebelum meminta izin OS', async () => {
    await assert.rejects(() => ReminderService.save(9999, new Date(now + 60000)), /tidak ditemukan/);
    assert.equal(permissionCalls, 0);
    assert.equal(cancelCalls, 0);
  });
  test('P10-10: hapus catatan tanpa pengingat tetap bekerja ketika API notifikasi gagal', async () => {
    const id = await NoteService.save('Tanpa pengingat', '');
    failCancel = true;
    await NoteService.delete(id);
    await assert.rejects(() => NoteRepository.get(id), /tidak ditemukan/);
    assert.equal(cancelCalls, 0);
  });
  test('P10-02 pendukung: cleanup gagal dilaporkan sebagai kemungkinan notifikasi masih aktif', async () => {
    failQueue = failCleanup = true;
    await assert.rejects(() => NotificationService.test(), /jadwal gagal dibersihkan.*mungkin masih berbunyi/);
    assert.equal(pending.has('inder-test'), true);
  });
  test('P10-03 pendukung: exception izin tidak keluar sebagai pesan native mentah', async () => {
    failPermission = true;
    await assert.rejects(() => NotificationService.test(), /Uji notifikasi gagal/);
    assert.equal(pending.size, 0);
  });
  test('P10-05 pendukung: close gagal tidak menutupi error utama atau mencegah retry', async () => {
    const database = freshDatabase(); failInit = failClose = true;
    await assert.rejects(() => database.getDatabase(), /Database gagal dibuka/);
    failInit = failClose = false;
    assert.equal(await database.getDatabase(), adapter);
  });
}
