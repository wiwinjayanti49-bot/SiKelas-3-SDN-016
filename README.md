# SiKelas 3 — SD Negeri 016 Sangatta Utara

Paket web statis siap deploy langsung ke **Vercel** tanpa proses build.

## Struktur Folder
- `index.html` — Antarmuka utama aplikasi (Login, Sidebar, Top Header dengan tombol Kembali & Home, Mobile Drawer, Modal)
- `vercel.json` — Konfigurasi routing & header keamanan Vercel
- `manifest.json` & `sw.js` — Dukungan PWA (Install di HP & mode Offline)
- `css/styles.css` — Animasi, tema gelap/terang, dan gaya cetak
- `js/store.js` — Manajemen state, data default kelas 3A–3D, dan penyimpanan lokal
- `js/app.js` — Logika halaman, navigasi Back/Home, Log Out, Chart.js, Command Palette (`Ctrl+K`), Profil 360°, Ekspor CSV & Backup JSON

## Cara Deploy ke Vercel
1. Ekstrak file ZIP ini.
2. **Via GitHub (Paling Mudah):** Upload isi folder `sikelas3-sdn016` ke repository GitHub, buka https://vercel.com → **Add New Project** → pilih repository → klik **Deploy**.
3. **Via Vercel CLI:** Buka terminal di dalam folder `sikelas3-sdn016`, lalu jalankan:
   ```bash
   npx vercel --prod
   ```
