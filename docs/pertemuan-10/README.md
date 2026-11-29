# P10 — Audit dan perbaikan bug InDer mobile

Tanggal: 29 November 2026. Lingkup hanya P10; P11–P14 belum dikerjakan.

Baseline aplikasi: `57a582e`. Branch perbaikan: `fix/p10-mobile-bugs`. Audit dilakukan terhadap kode aplikasi yang sudah digunakan pada demo sebelumnya. Temuan berikut direproduksi melalui test otomatis dengan simulasi kegagalan native/database, bukan diklaim sebagai sepuluh insiden yang terjadi langsung pada iPhone.

## Daftar 10 bug

| ID | GitHub Issue | Masalah | Perbaikan |
| --- | --- | --- | --- |
| P10-01 | [#2](https://github.com/serados8/InDer/issues/2) | Deadline lewat selama dialog izin tetap membatalkan jadwal lama | Validasi ulang setelah operasi async, sebelum cancel |
| P10-02 | [#3](https://github.com/serados8/InDer/issues/3) | Uji gagal verifikasi meninggalkan jadwal yang masih dapat berbunyi | Cleanup identifier; beri penjelasan bila cleanup juga gagal |
| P10-03 | [#4](https://github.com/serados8/InDer/issues/4) | Error native pembatalan uji tampil mentah | Pesan Indonesia tanpa detail internal |
| P10-04 | [#5](https://github.com/serados8/InDer/issues/5) | Pembacaan detail membocorkan error/path SQLite | Penanganan error repository; kasus tidak ditemukan tetap dibedakan |
| P10-05 | [#6](https://github.com/serados8/InDer/issues/6) | Handle SQLite bocor saat inisialisasi gagal | Tutup koneksi gagal sebelum retry |
| P10-06 | [#7](https://github.com/serados8/InDer/issues/7) | Database dari versi aplikasi lebih baru diterima tanpa validasi | Tolak skema lebih baru dengan pesan upgrade, tanpa menulis ulang data |
| P10-07 | [#8](https://github.com/serados8/InDer/issues/8) | Form edit menghilangkan detik pengingat | Pertahankan timestamp tersimpan sampai picker diubah |
| P10-08 | [#9](https://github.com/serados8/InDer/issues/9) | Notifikasi catatan mengubah hasil uji di Pengaturan | Listener hasil uji hanya menerima identifier inder-test |
| P10-09 | [#10](https://github.com/serados8/InDer/issues/10) | Catatan hilang memicu dialog izin yang sia-sia | Periksa keberadaan catatan sebelum meminta izin OS |
| P10-10 | [#11](https://github.com/serados8/InDer/issues/11) | Hapus catatan biasa ikut gagal ketika API notifikasi gagal | Hanya batalkan jadwal jika record reminder tersedia |

Seluruh 10 issue (#2 sampai #11) sudah CLOSED/completed setelah commit perbaikan `ba1cc5f` di-push. Nomor, URL, status GitHub, dan commit perbaikan dicatat di [issues.json](issues.json).

## Bukti sebelum dan sesudah

- Commit `8e339fc` menyimpan test reproduksi sebelum production code diubah.
- [before.txt](bukti/before.txt): **10 test gagal dari 10**, masing-masing dipetakan ke satu issue.
- [after.txt](bukti/after.txt): **13 PASSED**, mencakup sepuluh reproduksi dan tiga pemeriksaan tambahan terhadap cleanup, kegagalan izin, serta retry.
- [regression.txt](bukti/regression.txt): **75 PASSED, 0 failed, 0 skipped**, termasuk suite induk. TypeScript dan lint lulus melalui `npm run verify`.
- [build-native.txt](bukti/build-native.txt): ekspor bundle **iOS dan Android** berhasil. Ini verifikasi bundle, bukan APK/IPA, instalasi perangkat, atau deploy web.

```powershell
git switch fix/p10-mobile-bugs
node --experimental-strip-types --test tests/p10-regressions.test.ts
npm.cmd run verify
npx.cmd expo export --platform ios --platform android --output-dir artifacts/p10-native
npm.cmd start -- --clear
```

Test memakai SQLite Node dalam memori, kode service/repository asli, dan adapter native simulasi. Untuk form reminder, initializer React dijalankan dengan hook stub dan timestamp output diperiksa; ini bukan pengujian interaksi UI atau screenshot perangkat.

## Review di iPhone

Pemeriksaan perangkat setelah perbaikan masih perlu dilakukan mahasiswa:

1. Buat catatan tanpa pengingat, edit, lalu hapus.
2. Buat pengingat dengan tombol 1 Menit dari Sekarang. Buka edit tanpa mengubah pilihan, simpan, dan pastikan waktu pengiriman tidak maju karena detik dipotong.
3. Buka Pengaturan. Notifikasi catatan biasa tidak boleh mengubah pesan hasil tombol uji; jalankan Uji Notifikasi untuk memeriksa hasilnya sendiri.
4. Edit/hapus pengingat dan pastikan hanya jadwal yang semestinya berbunyi.
5. Tutup/buka kembali aplikasi untuk memeriksa persistensi.

Error native, SQL busy, dan kegagalan inisialisasi direproduksi dengan fault injection; jangan merusak database perangkat pribadi untuk menirunya. Test otomatis membuktikan perbaikan logika dan pengelolaan kegagalan, bukan menjamin pengiriman banner OS.

## Peran AI dan mahasiswa

AI Agent melakukan audit, menulis reproduksi yang gagal, membuat sepuluh GitHub Issues, memperbaiki kode, menjalankan regresi serta build native, dan mencatat hasil. Mahasiswa mereview diff, memahami tiap perubahan, dan menjalankan pemeriksaan iPhone. Review atau pengujian mahasiswa yang belum dilakukan tidak diklaim selesai.
