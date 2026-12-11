# VolunteerHub

Platform digital pendaftaran volunteer untuk kegiatan kepanitiaan kampus, konser musik, festival seni & budaya, seminar, dan kegiatan sosial.

---

## Teknologi

- **Frontend Framework:** React 18
- **Build Tool:** Vite 5
- **Bahasa:** JavaScript murni dan JSX (tanpa TypeScript)
- **Styling:** Tailwind CSS v3
- **Komponen UI:** Flowbite React
- **Routing:** React Router DOM v7
- **Ikon:** Lucide React
- **Penyimpanan Data:** Web Storage (Local Storage) untuk simulasi interaktif tanpa server eksternal

---

## Akun Demo untuk Demonstrasi

Gunakan kredensial berikut pada halaman **Masuk**:

| Peran | Alamat Email | Password |
|---|---|---|
| **Relawan** | `relawan@volunteerhub.id` | `relawan123` |
| **Koordinator** | `koordinator@volunteerhub.id` | `koordinator123` |

> Tombol pengisian cepat (quick fill) untuk kedua akun demo juga tersedia di halaman Masuk.

---

## Alur Demonstrasi Bisnis Aplikasi

1. **Jelajahi Publik:**
   - Buka Beranda (`/`) tanpa login.
   - Buka Cari Kegiatan (`/kegiatan`), gunakan filter pencarian, kategori, lokasi, dan status rekrutmen.
2. **Registrasi Relawan:**
   - Masuk ke menu Daftar Jadi Volunteer (`/daftar`).
   - Isi formulir dan pilih keahlian volunteer (otomatis mendapat peran Relawan).
3. **Pendaftaran Kegiatan:**
   - Buka detail kegiatan (`/kegiatan/:id`).
   - Pilih peran/divisi yang diinginkan dan kirim pendaftaran (status awal: **Menunggu**).
   - Validasi mencegah pendaftaran ganda dan menolak kegiatan yang sudah ditutup atau kuotanya terpenuhi.
4. **Dashboard Relawan:**
   - Pantau status pendaftaran di menu **Pendaftaran Saya** (`/relawan/pendaftaran`).
5. **Pengelolaan Koordinator:**
   - Masuk menggunakan akun koordinator (`koordinator@volunteerhub.id`).
   - Di **Kelola Kegiatan** (`/koordinator/kegiatan`), buat kegiatan baru, sunting, buka/tutup rekrutmen, atau ubah status ke Berlangsung/Selesai.
   - Di **Data Pendaftar** (`/koordinator/pendaftar`), tinjau profil calon relawan dan buat keputusan: **Terima** atau **Tolak**.
   - Catat partisipasi relawan yang telah menyelesaikan kegiatan.
6. **Riwayat Kegiatan:**
   - Masuk kembali sebagai relawan, buka **Riwayat Kegiatan** (`/relawan/riwayat`) untuk melihat kegiatan yang telah ditandai selesai.
7. **Rekapitulasi & Ekspor CSV:**
   - Di panel koordinator, buka **Rekapitulasi** (`/koordinator/rekapitulasi`).
   - Lihat statistik terhitung, perbandingan visual seleksi, dan klik **Ekspor CSV** untuk mengunduh laporan aktual.

---

## Cara Menjalankan Proyek

```bash
# Menjalankan development server
npm run dev

# Membangun bundle produksi
npm run build
```

Aplikasi dapat diakses di browser pada:
`http://localhost:5173/`
