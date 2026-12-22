# Istiqamah — Daily, Weekly & Yearly Tracker (PWA)

Aplikasi web mobile-first (PWA) untuk Android yang merekod sasaran **Harian** (*Pull Up, Bumping, Sit Up, Daily Steps, Page Quran, Berat Badan*), **Mingguan**, dan **Tahunan** — lengkap dengan rumusan automatik mingguan & tahunan serta sokongan **Google Sheets** peribadi melalui Google Apps Script.

## Ciri Utama

- **Daily Tracker (Harian)**: Rekod harian pantas (`+5`, `+10`, dll.), *streak*, kata semangat harian, dan confetti apabila target tercapai.
- **Weekly Tracker (Mingguan)**: Jalur 7 hari (Isn–Ahd) yang boleh diklik, kad target mingguan khas (boleh tambah/edit ikut suka + cadangan 1-tap), dan rumusan mingguan automatik bagi setiap item harian.
- **Yearly Tracker (Tahunan)**: Grid konsistensi 12 bulan (Jan–Dis), sokongan perancangan/rekod tahun baharu (cth. **2027**), kad target tahunan khas, dan rumusan tahunan automatik bagi semua item harian & mingguan.
- **Urus Item**: Tambah, edit, susun, atau arkib item mengikut kategori **Harian**, **Mingguan**, atau **Tahunan**.

## Struktur Fail

- `index.html` — Antaramuka 4 tab (`Tracker`, `Progres`, `Item`, `Tetapan`), suis `Harian / Mingguan / Tahunan`, & modal tambah/edit
- `styles.css` — Tema gelap moden (dan mod cerah) dioptimumkan untuk skrin phone
- `app.js` — Logik ISO week, streak, motivasi, rumusan mingguan/tahunan, carta SVG, offline queue (`localStorage`) & sync Google Sheets
- `manifest.webmanifest` & `sw.js` — Konfigurasi PWA & cache offline (`istiqamah-v2`)
- `icons/` — Ikon aplikasi (`icon.svg`, `icon-192.png`, `icon-512.png`)
- `apps-script/Code.gs` — Kod backend untuk 5 tab Google Sheets (`Items`, `Logs`, `DailySummary`, `WeeklySummary`, `YearlySummary`)

## Cara Sambung / Kemas Kini Google Sheets

1. Buka Google Sheet anda → **Extensions** → **Apps Script**.
2. Tampal keseluruhan kod dari `apps-script/Code.gs` (tukar `API_SECRET` jika mahu; default: `istiqamah2026`). Tekan **Save**.
3. Jika **kali pertama**: klik **Deploy** → **New deployment** → **Web app** → Execute as: **Me** → Who has access: **Anyone** → **Deploy**.
   - Jika **mengemas kini projek sedia ada**: klik **Deploy** → **Manage deployments** → ikon pensel (**Edit**) → **New version** → **Deploy** supaya URL `/exec` kekal sama.
4. Salin Web App URL (`/exec`) → buka tab **Tetapan** dalam app → tampal URL & token → tekan **Simpan & Sync Sekarang**.

## Cara Pasang di Phone Android

1. Hos folder ini di HTTPS (contohnya **GitHub Pages**, Netlify, atau Cloudflare Pages — percuma).
2. Buka link tersebut menggunakan **Google Chrome** di Android.
3. Tekan menu **⋮** → **Add to Home screen** / **Install app**.

Data akan disimpan terus di phone (offline-first) dan disegerakkan secara automatik ke Google Sheets apabila ada internet.
