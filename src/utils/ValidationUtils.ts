export function validateTitle(title: string) {
  if (!title.replace(/\p{Default_Ignorable_Code_Point}/gu, '').trim()) {
    throw new Error('Judul catatan wajib diisi.');
  }
}

export function validateReminderDate(date: Date, now = Date.now()) {
  if (!Number.isFinite(date.getTime()) || date.getTime() <= now) {
    throw new Error('Waktu pengingat harus lebih dari waktu sekarang.');
  }
}
