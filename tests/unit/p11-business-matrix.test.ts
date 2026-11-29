{
  require('./Setup.ts');
  const { test } = require('node:test');
  const assert = require('node:assert/strict');
  const { prepareNoteInput, matchesNoteSearch, matchesNoteFilter } = require('../../src/services/NoteRules.ts');
  const { validateReminderDate } = require('../../src/utils/ValidationUtils.ts');
  const { isUpcomingReminder } = require('../../src/services/ReminderRules.ts');
  const { makeNote, makeReminder, referenceTime: now } = require('./Fixtures.ts');

  // 40 input cases: visible Unicode is preserved; invisible-only titles are rejected.
  const invalid = ['', ' ', '\t', '\n', '\r', '\r\n', '\u00a0', '\u2000', '\u2001', '\u2002',
    '\u2003', '\u2009', '\u202f', '\u3000', '\u200b', '\u200c', '\u200d', '\u2060', '\ufeff', ' \u200b\t'];
  invalid.forEach((title, i) => test(`P11 input invalid ${i}: ${JSON.stringify(title)}`, () => {
    assert.throws(() => prepareNoteInput(title, 'Isi'), /Judul catatan wajib diisi/);
  }));
  const visible = ['Tugas', '0', '123', 'Café', 'Cafe\u0301', '📚', '👩‍💻', '日本語', 'العربية', '中文',
    "O'Brien", '<judul>', '%', '_', 'a-b', 'a_b', 'a.b', 'a/b', 'Bab 1\nBab 2', 'RPL'];
  visible.forEach((title, i) => test(`P11 input valid ${i}: ${title}`, () => {
    assert.deepEqual(prepareNoteInput(`  ${title}  `, '  isi\nbaris  '),
      { Title: title.normalize('NFC'), Content: 'isi\nbaris' });
  }));

  // 80 search cases: both fields, case/normalization, absent text and literal SQL wildcards.
  const searches = [['Tugas RPL', 'rpl'], ['Café', 'CAFE\u0301'], ['Belajar', 'BELAJAR'],
    ['100%', '%'], ['a_b', '_'], ["O'Brien", "o'brien"], ['📚 Buku', '📚'],
    ['日本語', '日本'], ['Bab Dua', 'bab dua'], ['Deadline', 'LINE']];
  for (const [text, query] of searches) for (const field of ['Title', 'Content']) {
    const note = makeNote({ Title: '', Content: '', [field]: text });
    for (const [input, expected] of [[query, true], [`  ${query}  `, true], ['', true], ['NO_MATCH_987', false]]) {
      test(`P11 search ${field} ${text} query=${JSON.stringify(input)}`, () => {
        assert.equal(matchesNoteSearch(note, input), expected);
      });
    }
  }

  // 40 filter cases: reminder presence is independent of active/deadline/completion state.
  const reminders = [null, makeReminder(), makeReminder({ IsActive: false }),
    makeReminder({ ReminderDateTime: new Date(now - 1).toISOString() }),
    makeReminder({ ReminderDateTime: 'invalid' })];
  for (const completed of [false, true]) reminders.forEach((reminder, i) => {
    const expected = { Semua: true, Selesai: completed, 'Belum selesai': !completed, 'Memiliki reminder': reminder !== null };
    for (const [filter, result] of Object.entries(expected)) test(`P11 filter ${filter} completed=${completed} reminder=${i}`, () => {
      assert.equal(matchesNoteFilter(makeNote({ IsCompleted: completed, Reminder: reminder }), filter), result);
    });
  });

  // 40 deadline cases: exact boundary, milliseconds, minute/hour/day and invalid date.
  const offsets = [-86400000, -3600000, -60000, -1000, -100, -10, -2, -1, 0, 1,
    2, 10, 100, 999, 1000, 60000, 3600000, 86400000, 604800000, NaN];
  for (const offset of offsets) {
    const date = new Date(now + offset);
    const future = Number.isFinite(offset) && offset > 0;
    test(`P11 deadline validation offset=${offset}`, () => {
      if (future) assert.doesNotThrow(() => validateReminderDate(date, now));
      else assert.throws(() => validateReminderDate(date, now), /Waktu pengingat/);
    });
    test(`P11 upcoming offset=${offset}`, () => {
      const value = Number.isFinite(offset) ? date.toISOString() : 'invalid';
      assert.equal(isUpcomingReminder(makeReminder({ ReminderDateTime: value }), now), future);
    });
  }
}
