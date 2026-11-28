# BBK02 Landing Page — App Launcher

Landing page statis untuk mengumpulkan daftar URL web app. Tanpa build, tanpa dependensi: cukup HTML, CSS, dan JS.

## Struktur

```
index.html        Halaman viewer (read-only, ringkas) — URL yang dibagikan ke pengurus
admin.html        Halaman Kelola (tambah/edit/urutkan app, ekspor config.js)
config.js         ← Daftar app & pengaturan (edit di sini)
assets/style.css  Tampilan
assets/app.js     Logika (render, pencarian, mode kelola)
icons/            (opsional) simpan ikon lokal di sini
```

## Menambah / mengubah app

### Cara 1 — edit `config.js`

```js
apps: [
  {
    name: "Sistem HR",                 // wajib
    url: "https://hr.perusahaan.com",  // wajib
    icon: "👥",                        // emoji | URL/path gambar | "favicon" | kosong
    description: "Data karyawan",      // opsional
    category: "Internal"               // opsional, untuk pengelompokan
  }
]
```

Pilihan `icon`:

| Nilai | Hasil |
|---|---|
| `"📊"` | Emoji |
| `"icons/hr.svg"` atau `"https://…/logo.png"` | Gambar |
| `"favicon"` | Mengambil `/favicon.ico` dari domain app |
| `""` | Inisial nama dengan warna otomatis |

Pengaturan lain di `config.js`: `title`, `subtitle`, `logo`, `accent` (warna), `theme` (`auto`/`light`/`dark`), `openInNewTab`, `allowEdit`, `showClock`.

### Cara 2 — lewat halaman Kelola (`admin.html`)

1. Buka `admin.html`, klik **Kelola** di kanan atas.
2. Tambah, edit, hapus, atau seret kartu untuk mengurutkan.
3. Perubahan tersimpan di browser itu saja (localStorage).
4. Klik **Ekspor config.js**, lalu ganti `config.js` di repo/server agar berlaku untuk semua orang.

Halaman viewer (`index.html`) selalu membaca `config.js` dan tidak terpengaruh perubahan lokal.

> Catatan: di hosting statis seperti GitHub Pages, `admin.html` tetap bisa dibuka siapa saja yang tahu alamatnya,
> tetapi perubahan di sana hanya tersimpan di browser orang itu — tidak mengubah apa yang dilihat pengurus lain.
> Satu-satunya cara mengubah daftar untuk semua orang adalah commit `config.js` ke repo.

## Menjalankan

Buka `index.html` (viewer) atau `admin.html` (kelola) langsung di browser, atau jalankan server lokal:

```bash
python3 -m http.server 8080
```

Bisa di-host di GitHub Pages, Nginx, atau hosting statis lainnya.

## Pintasan keyboard

- `/` — fokus ke pencarian
- `Enter` di pencarian — buka hasil pertama
- `Esc` — hapus pencarian
