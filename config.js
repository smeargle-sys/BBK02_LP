/**
 * ============================================================
 *  KONFIGURASI LANDING PAGE
 * ============================================================
 *  Edit file ini untuk mengatur judul dan daftar web app.
 *
 *  Setiap app:
 *    name        (wajib)  Nama aplikasi
 *    url         (wajib)  Alamat aplikasi (https://..., atau path relatif)
 *    icon        (opsional) Salah satu dari:
 *                  - emoji              → "📊"
 *                  - URL / path gambar  → "https://…/logo.png" atau "icons/hr.svg"
 *                  - "favicon"          → ambil /favicon.ico dari domain app
 *                  - dikosongkan        → inisial nama dengan warna otomatis
 *    description (opsional) Keterangan singkat
 *    category    (opsional) Nama grup; app dikelompokkan per kategori
 *    newTab      (opsional) true/false, menimpa setting openInNewTab
 *
 *  Tips: buka admin.html → tombol "Kelola" untuk menambah/mengedit app
 *  secara visual, lalu klik "Ekspor config.js" dan ganti file ini.
 * ============================================================
 */
window.LP_CONFIG = {
  title: "App Launcher",
  subtitle: "Semua aplikasi web dalam satu tempat",
  logo: "🚀",            // emoji, URL/path gambar, atau kosong (inisial judul)
  accent: "#4f46e5",     // warna aksen
  theme: "auto",         // "auto" | "light" | "dark"
  openInNewTab: true,
  allowEdit: true,       // false = sembunyikan tombol "Kelola" di admin.html
  showClock: true,

  apps: [
    {
      name: "GitHub",
      url: "https://github.com",
      icon: "favicon",
      description: "Repositori kode & pull request",
      category: "Development"
    },
    {
      name: "Grafana",
      url: "https://grafana.example.com",
      icon: "📈",
      description: "Dashboard monitoring server",
      category: "Monitoring"
    },
    {
      name: "Status Page",
      url: "https://status.example.com",
      icon: "🟢",
      description: "Status layanan",
      category: "Monitoring"
    },
    {
      name: "Google Drive",
      url: "https://drive.google.com",
      icon: "favicon",
      description: "Dokumen & file tim",
      category: "Produktivitas"
    },
    {
      name: "Sistem Absensi",
      url: "https://absensi.example.com",
      icon: "",
      description: "Presensi & cuti karyawan",
      category: "Produktivitas"
    }
  ]
};
