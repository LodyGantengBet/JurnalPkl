#1.Jurnal PKL
#jurnalpkl-two.vercel.app
#2.Cara Menjalankan di Laptop
Clone repositori dan masuk ke folder proyek

    git clone https://github.com/LodyGantengBet/JurnalPkl.git
    cd JurnalPkl
    Install dependensi

    npm install


    Siapkan variabel lingkungan
    Buat file .env.local di direktori utama proyek dan isi nama variabel lingkungan berikut (tanpa menuliskan nilainya di repositori):

    NEXT_PUBLIC_SUPABASE_URL

    NEXT_PUBLIC_SUPABASE_ANON_KEY

    SUPABASE_SERVICE_ROLE_KEY

    SESSION_SECRET

    ADMIN_PASSWORD

    Jalankan aplikasi secara lokal

    npm run dev


    Akses http://localhost:3000 di browser. Untuk menguji build produksi secara lokal:

    npm run build
    npm run start

#3.Daftar Halaman dan Fungsinya
/ (Beranda / Rekap Jurnal) — Menampilkan ringkasan statistik siswa terdaftar, jumlah jurnal, status persetujuan, daftar catatan jurnal terbaru, serta tautan navigasi ke alur siswa dan admin.

    /masuk (Login Siswa) — Halaman masuk siswa menggunakan kode akses/NIS dengan dukungan parameter pengalihan (next dan mode seperti isi atau riwayat).

    /jurnal (Jurnal Harian & Riwayat Siswa) — Halaman kerja siswa yang sudah masuk untuk mengisi jurnal harian baru (mode=isi), melihat riwayat dan status jurnal (mode=riwayat), serta merevisi jurnal yang belum disetujui.

    /login (Login Admin) — Halaman autentikasi masuk bagi pembimbing atau admin.

    /admin (Review Jurnal Admin) — Halaman admin untuk meninjau jurnal siswa, memperbarui status (disetujui, revisi, pending/diajukan), dan menambahkan catatan.

    /admin/siswa (Manajemen Data Siswa) — Halaman admin untuk mengelola dan memantau data siswa PKL beserta kode aksesnya.

#4.Aturan Bisnis dan Lapisan Penerapannya

    Validasi input & format data (Lapisan Server — Server Actions & Helper Validasi): Memeriksa kelengkapan kolom wajib, rentang durasi jam (1–24), panjang uraian kegiatan, serta dukungan format ID/UUID sebelum operasi ke basis data.

    Pemisahan mode navigasi siswa (isi vs riwayat) (Lapisan Server — App Router & Server Actions): Sanitasi URL tujuan (redirectTo) dan pembacaan parameter mode menentukan apakah form jurnal baru langsung dibuka atau pengguna diarahkan ke daftar riwayat jurnal.

    Pembatasan revisi pada jurnal yang sudah disetujui (Lapisan Server & Basis Data): Jurnal berstatus disetujui tidak dibuka untuk mode edit/revisi pada alur siswa, dan kebijakan basis data membatasi perubahan data secara langsung.

    Pemantauan status & catatan review (Lapisan Server & Basis Data): Status verifikasi dan catatan admin disimpan di basis data dan tercermin pada daftar riwayat serta rekap jurnal.

#5.Keamanan

    Kunci yang dipakai:

    SESSION_SECRET: Digunakan di sisi server untuk menandatangani dan memverifikasi token sesi berbasis HMAC-SHA256 pada cookie sesi (HttpOnly, SameSite=Lax, dan Secure saat produksi).

    SUPABASE_SERVICE_ROLE_KEY: Digunakan khusus di sisi server untuk operasi data yang memerlukan akses penuh server; tidak boleh terekspos ke kode sisi klien.

    NEXT_PUBLIC_SUPABASE_URL & NEXT_PUBLIC_SUPABASE_ANON_KEY: Konfigurasi publik Supabase sesuai kebutuhan aplikasi.

    ADMIN_PASSWORD: Kredensial sisi server untuk proses masuk admin.

    Apa yang ditutup RLS (Row Level Security):

    Akses langsung tabel sensitif/operasional di Supabase (seperti data siswa beserta kode akses dan data jurnal lintas pengguna) ditutup dari akses publik/anonim secara langsung melalui RLS sehingga akses dan perubahan data berjalan melalui jalur server dan sesi yang tervalidasi.

#6.Masalah yang Ditemui, Penyebab, dan Perbaikannya

    Masalah: Muncul kilasan layar gelap (flash ke latar hitam/gelap) saat perpindahan rute, termasuk pada proses masuk dan keluar, serta alur tombol "Isi Jurnal (Siswa)" dan "Riwayat per NIS" belum terbedakan secara konsisten.

    Penyebab: Aturan mode gelap (prefers-color-scheme: dark) di globals.css mengatur variabel latar belakang gelap (#0a0a0a) tanpa penguncian latar terang yang seragam, sementara parameter mode belum diteruskan dan dibaca secara penuh dari halaman masuk ke halaman jurnal.

    Perbaikan: Mengunci tema dasar terang pada src/app/layout.tsx dan src/app/globals.css, menambahkan sanitasi pengalihan (sanitizeInternalRedirect) di src/app/actions.ts, serta menyelaraskan parameter mode=isi dan mode=riwayat pada alur beranda, /masuk, dan /jurnal.

#7.yang belum selesai blackscreen yang saya tidak
tahu apa penyebab error
