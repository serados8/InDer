# InDer — Instant Reminder

InDer membantu mahasiswa mencatat tugas, mencari catatan, menandai tugas selesai, dan memasang satu pengingat per catatan. SQLite menyimpan data di perangkat. Notifikasi dijadwalkan oleh sistem operasi. Aplikasi bisa dipakai tanpa akun dan data antarperangkat tidak tersinkron.

## Jalankan di iPhone

Gunakan Node.js 22.19 atau versi 22 yang lebih baru, npm, Git, dan Expo Go yang mendukung Expo SDK 58. Hubungkan laptop dan iPhone ke Wi-Fi yang sama.

Untuk salinan baru setelah perubahan P12 tersedia di GitHub, jalankan dua perintah berikut di PowerShell.

~~~powershell
git clone --branch v1.0_dev https://github.com/serados8/InDer.git
cd InDer
~~~

Dari folder proyek, instal dependensi sesuai lockfile lalu jalankan Metro.

~~~powershell
npm.cmd ci
npm.cmd start
~~~

Pindai QR di terminal dengan Kamera iPhone, lalu buka Expo Go. Biarkan Metro berjalan selama demo. Untuk sesi berikutnya cukup jalankan `npm.cmd start`. Di macOS dan Linux gunakan `npm`.

## Demo singkat

1. Ketuk **+**, isi judul dan isi catatan, lalu pilih **Simpan**.
2. Cari judulnya, buka catatan, lalu pilih **Atur pengingat**. Izinkan notifikasi dan simpan jadwal satu menit ke depan.
3. Pilih **Filter → Mendatang** untuk melihat urutan jadwal. Kembali ke layar utama iPhone dan tunggu notifikasi.
4. Buka lagi catatan, tandai selesai, lalu periksa filter **Selesai**. Menandai selesai tetap mempertahankan pengingat sampai pengguna menghapusnya.

Jika notifikasi belum muncul, buka **Pengaturan → Uji notifikasi · 10 detik** dan periksa **Rincian notifikasi**.

## P12 · Arsitektur folder

InDer memisahkan aturan bisnis dari kode yang membaca data dan mengakses perangkat. Contohnya, perubahan urutan pengingat cukup dilakukan di `ReminderRules.ts`. Unit test bisa memeriksa urutan tersebut tanpa membuka SQLite atau meminta izin iPhone.

| Folder | Tanggung jawab |
| --- | --- |
| [src/app](src/app) | Expo Router menghubungkan URL, parameter catatan, layar, dan aksi navigasi. |
| [src/screens](src/screens) dan [src/components](src/components) | Layar menyusun interaksi pengguna. Komponen seperti NoteCard dan SearchBar menangani bagian UI yang lebih kecil. |
| [src/state](src/state) | AppStateProvider membagikan daftar catatan, status pemuatan, konfirmasi, dan hasil perubahan. |
| [src/domain](src/domain) | NoteRules menyiapkan input, mencari dan memfilter. ReminderRules memilih dan mengurutkan pengingat aktif yang masih akan datang. |
| [src/services](src/services) | NoteService dan ReminderService mengoordinasikan penyimpanan dan jadwal. NotificationService berkomunikasi dengan sistem operasi. |
| [src/database](src/database) | Database membuka koneksi, Schema mendefinisikan tabel, dan repository menjalankan kueri SQLite. |
| [src/models](src/models) | Tipe Note dan Reminder menjadi acuan bentuk data lintas lapisan. |
| [src/utils](src/utils), [src/hooks](src/hooks), [src/constants](src/constants) | Validasi dan format tanggal, pembaruan waktu layar, serta tema. |
| [tests](tests), [scripts](scripts), [docs](docs) | Pengujian, alat bantu proyek, dan bukti pertemuan. |

### Alur menyimpan catatan

~~~mermaid
flowchart TD
  A[NoteFormScreen] -->|Judul dan isi| B[CreateRoute]
  B -->|run| C[AppStateProvider]
  C -->|Jalankan aksi simpan| D[NoteService.save]
  D -->|Validasi dan normalisasi| E[NoteRules]
  E -->|Input valid| D
  D --> F[NoteRepository]
  F --> G[(SQLite)]
  C -->|Muat ulang setelah simpan| H[NoteService.list]
  H --> F
  H -->|Daftar terbaru| C
  C --> I[HomeScreen]
~~~

[CreateRoute](src/app/create.tsx) kembali ke daftar setelah penyimpanan berhasil. Saat pengguna mengetik di kolom pencarian, HomeScreen memfilter daftar di memori sehingga setiap ketukan tidak memerlukan kueri baru.

Untuk pengingat, [ReminderService](src/services/ReminderService.ts) memeriksa catatan, izin, dan waktu sebelum mengganti jadwal. SQLite dan penjadwal iPhone bekerja terpisah. Jika penyimpanan gagal, layanan mencoba memulihkan jadwal sebelumnya.

## Verifikasi

| Perintah | Yang diperiksa |
| --- | --- |
| `npm.cmd run verify` | TypeScript, lint, lalu semua test |
| `npm.cmd run test:unit` | Aturan bisnis dan validasi |
| `npm.cmd run test:integration` | Layanan, repository, SQLite, dan simulasi notifikasi |
| `npm.cmd run security:scan` | Pola kredensial dalam file proyek |

Uji otomatis menggunakan simulasi untuk API notifikasi. Periksa pengiriman banner di iPhone melalui alur demo di atas.

## Arsip tugas

- [Checklist MVP P7](checklist_mvp.md) dan [video demo](docs/pertemuan-7/InDer%20video%20demo.mp4)
- [Panduan web dan deployment P8](docs/pertemuan-8/PANDUAN-P8.md), [keamanan](docs/pertemuan-8/SECURITY.md), [log aman](docs/pertemuan-8/SAFE_LOGS.md)
- [Sepuluh perbaikan bug P10](docs/pertemuan-10/README.md)
- [Log pengujian P11](docs/pertemuan-11/bukti)