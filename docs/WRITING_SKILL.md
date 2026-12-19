# Panduan Menulis untuk GitHub

Panduan ini membantu menulis dokumentasi, README, changelog, issue, dan postingan proyek yang jelas serta terasa seperti ditulis oleh orang yang memahami pekerjaannya. Bukan formula untuk membuat semua teks terdengar sama. Panduan ini disusun untuk situs Minilabs; saat dipakai di proyek lain, ikuti istilah, suara, dan struktur repositori tersebut.

## Prinsip sumber

Panduan ini mengadaptasi prinsip, bukan menyalin daftar aturan, dari [anti-slop](https://github.com/miqdadbadjuber/anti-slop), [humanizer](https://github.com/blader/humanizer), dan [no-ai-slop](https://github.com/petergyang/no-ai-slop). Ketiganya menekankan tulisan spesifik yang berguna bagi pembaca, mempertahankan suara penulis, dan tidak mengejar detektor. Bagian UI/UX mengadaptasi alur kerja [Impeccable](https://github.com/pbakaus/impeccable): tetapkan arah produk/desain, kerjakan target sempit, lalu audit hasil. Jika panduan bertentangan dengan fakta, suara penulis, arah visual Minilabs, atau batas teknis repo, utamakan konteks proyek.

## Mulai dari pembaca

Sebelum menulis, jawab tiga hal:

1. Siapa yang membaca: pengguna baru, kontributor, operator, atau calon pengguna?
2. Apa yang perlu mereka pahami atau lakukan setelah membaca?
3. Informasi apa yang sudah mereka punya, dan apa yang masih perlu dijelaskan?

Pilih satu tujuan utama. README bisa mengenalkan proyek sekaligus membantu instalasi, tetapi bagian pembuka, panduan, dan referensi punya tugas yang berbeda.

## Tulis konkret, lalu rapikan

- Mulai dengan hal yang paling berguna: apa proyeknya, masalah apa yang ditangani, atau langkah pertama yang harus dilakukan.
- Gunakan kata kerja dan contoh yang nyata. Ganti “menyediakan pengalaman yang lebih baik” dengan perubahan yang bisa dilihat atau dicoba.
- Pilih istilah yang dipakai pengguna. Jelaskan istilah internal saat pertama kali muncul.
- Utamakan kalimat pendek jika satu kalimat memuat beberapa gagasan. Variasikan panjang kalimat agar tulisan tetap alami.
- Hindari klaim besar tanpa bukti. Sebutkan versi, platform, batas, dan kondisi yang benar-benar sudah diverifikasi.
- Jangan menambahkan pembuka, rangkuman, atau slogan hanya untuk mengisi ruang.

### Contoh revisi

Kurang jelas:

> Solusi inovatif ini menghadirkan pengalaman yang mulus dan memberdayakan tim untuk mencapai produktivitas maksimal.

Lebih berguna:

> Jalankan `bun run check` sebelum push. Perintah ini membangun situs lalu memeriksa tautan internal, halaman wajib, dan sitemap.

Contoh kedua menyebut tindakan dan hasil yang bisa diperiksa. Gunakan struktur serupa bila cocok, bukan kalimatnya secara otomatis.

## Sesuaikan dengan jenis tulisan

### README dan dokumentasi

Letakkan prasyarat, langkah instalasi, perintah, dan hasil yang diharapkan di dekat satu sama lain. Beri contoh yang bisa disalin, sebutkan direktori kerja bila penting, dan jelaskan hasil atau kegagalan yang mungkin muncul. Pisahkan panduan langkah demi langkah dari referensi opsi lengkap.

### Catatan rilis

Kelompokkan perubahan berdasarkan dampaknya bagi pengguna: fitur, perbaikan, kompatibilitas, dan perubahan yang perlu tindakan. Jelaskan apa yang berubah dan siapa yang terdampak. Jangan menyebut “stabil”, “aman”, atau “siap produksi” tanpa cakupan pengujian yang mendukungnya.

### Issue dan pull request

Tuliskan konteks, langkah reproduksi, hasil yang diharapkan, hasil aktual, dan bukti yang relevan. Untuk pull request, jelaskan perubahan dan cara memverifikasinya. Hindari judul samar seperti “fix things”.

### Postingan GitHub

Mulai dari perubahan atau masalah yang spesifik, bukan pengantar umum. Beri konteks secukupnya, satu atau dua contoh, lalu tautkan dokumentasi atau perubahan kode. Akhiri dengan langkah lanjutan yang jelas bila memang ada.

## Hindari pola yang membuat tulisan terasa generik

Gunakan daftar ini sebagai pemeriksaan, bukan daftar kata terlarang. Kata tertentu bisa tepat dalam konteksnya; yang perlu dihapus adalah kalimat yang terdengar meyakinkan tetapi tidak menambah informasi.

- Nyatakan poin langsung. Pangkas kontras buatan (“bukan sekadar X, tetapi Y”), pembuka kosong, teaser, penutup dramatis, atau fragmen satu baris yang hanya mengulang isi.
- Jangan menambahkan run-up seperti “sejujurnya”, “hal yang paling penting”, atau “bagian tersulit” sebelum fakta biasa. Jangan menciptakan bantahan atau opsi tandingan yang tak pernah diajukan pembaca.
- Ganti kata sifat promosi (“revolusioner”, “canggih”, “mulus”, “game-changing”) dengan perilaku, batas, atau contoh yang bisa diperiksa.
- Hindari urgensi dan kedekatan palsu (“Bayangkan jika…”, “Anda mungkin bertanya…”), klaim sosial tanpa bukti, atribusi kabur, dan statistik tanpa sumber.
- Hindari kalimat pasif yang menyembunyikan pelaku yang diketahui. Gunakan “adalah” atau “memiliki” jika cukup, tanpa membuatnya menjadi aturan kaku.
- Gunakan jumlah contoh yang dibutuhkan; jangan memaksakan tiga poin. Variasikan pembuka kalimat hanya bila memperbaiki alur.
- Gunakan tanda baca sesuai suara proyek. Jangan jadikan satu tanda baca sebagai penghubung universal.
- Jangan membuat kutipan, angka, hasil benchmark, tanggal, nama, atau dukungan pengguna. Saat merapikan naskah, pertahankan fakta dari sumber dan jangan menambahkan fakta baru.
- Pertahankan karakter dan nada penulis. Tandai asumsi, ketidakpastian, dan batas pengujian daripada menutupinya dengan bahasa yakin.
- Jangan menulis demi lolos detektor “AI”. Nilai tulisan dari kejelasan, akurasi, suara proyek, dan kegunaannya bagi pembaca.

## Pemeriksaan sebelum dipublikasikan

Baca naskah sekali dari sudut pandang pembaca, lalu periksa:

- Apakah judul menyebut topik atau tindakan secara spesifik?
- Apakah pembaca tahu apa yang harus dilakukan berikutnya?
- Bisakah mereka menjalankan contoh perintah pada kondisi yang disebutkan?
- Apakah tautan, versi, nama fitur, dan klaim sudah dicek terhadap sumber terbaru?
- Apakah setiap angka, kutipan, dan atribusi punya sumber yang bisa dibuka?
- Apakah istilah dan ejaan konsisten dengan dokumentasi lain di repositori?
- Apakah ada pembuka, penutup, atau kalimat yang hanya mengulang, memuji, atau mengumumkan?
- Apakah revisi menambahkan fakta yang tidak ada di naskah atau sumber? Hapus atau verifikasi dahulu.
- Apakah perubahan format mengikuti struktur yang dipakai situs?

Jangan mengubah tulisan hanya untuk membuatnya terdengar “lebih manusiawi”. Pertahankan suara penulis, hilangkan bagian yang tidak berguna, dan minta detail daripada mengarang contoh. Untuk tulisan teknis, jalankan perintah yang dicontohkan jika aman dan tersedia. Untuk konten yang dibangun situs ini, jalankan `bun test docs.test.ts && bun run check` dari root repositori MiniLabs sebelum push.

## Prinsip UI/UX untuk MiniLabs

Gunakan bagian ini saat mengubah antarmuka, layout, komponen, atau interaksi situs MiniLabs. Tujuannya menjaga perubahan desain konsisten dengan identitas dan sistem yang sudah ada, termasuk saat desain diperbarui.

1. **Tetapkan arah sebelum mengubah UI.** Baca `DESIGN.md` dan `PRODUCT.md` bila tersedia. Jika belum ada, cari token, komponen, halaman yang sudah ada, dan tujuan pembaca sebelum mengusulkan pola baru. Jangan mengarang arah visual atau merombak gaya proyek tanpa arahan.
2. **Kerjakan sasaran sempit.** Pilih satu halaman, alur, atau komponen. Perubahan kecil yang bisa diperiksa lebih mudah dijaga konsistensinya dibanding perombakan seluruh situs sekaligus.
3. **Pakai sistem yang sudah ada.** Gunakan token, tipografi, warna, grid, radius, state, dan komponen bersama yang ditemukan di repo. Jangan memperkenalkan warna, font, pola kartu, animasi, atau dekorasi baru hanya karena itu kebiasaan umum model.
4. **Rancang perilaku, bukan screenshot saja.** Periksa state normal, hover/focus, aktif, kosong, error, loading bila relevan, keyboard, kontras, zoom, bahasa, layar sempit, overflow, dan reduced motion jika animasi dipakai.
5. **Tinjau dampak sebelum memperluas scope.** Nilai keterbacaan, hierarki, konsistensi, aksesibilitas, dan performa. Urutkan masalah dari yang menghambat penggunaan sampai pemolesan. Jangan mengubah bagian yang sudah bekerja hanya untuk membuatnya tampak berbeda.
6. **Validasi pada hasil nyata.** Jalankan build/check repo, lihat halaman yang dirender, dan uji lebar layar serta interaksi yang terdampak. Jika tidak bisa menjalankan pemeriksaan visual, nyatakan batasnya.

Perintah praktis untuk agen:

- **Dokumentasi:** baca aturan repositori dan panduan ini; verifikasi klaim dari sumber; pastikan judul/deskripsi SEO selaras dengan isi; jalankan `bun test docs.test.ts && bun run check`.
- **UI/UX:** baca `DESIGN.md`/`PRODUCT.md` bila tersedia, pilih satu target, ikuti token dan komponen yang ada, audit state responsif/keyboard, lalu jalankan `bun run check` dan inspeksi hasil.
- **Perubahan arah desain:** bila perubahan mengubah identitas visual, layout luas, atau pola lintas halaman, minta keputusan pemilik sebelum implementasi.
