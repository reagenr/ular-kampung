# Ular Kampung

Game arcade orisinal bertema kampung Indonesia (mekanika mirip "snake") dengan:
- Halaman pemain (`public/index.html`) — main dari HP/browser mana saja
- Papan skor server-side, top 5 muncul terus buat semua pemain
- Deteksi IP: 1 IP = 1 nama unik. IP lain coba pakai nama yang sama akan ditolak
- Dashboard Game Master (`public/dashboard.html`) — lihat unique IP, pemenang, top 5, riwayat akses

## Jalankan di komputer sendiri

```bash
npm install
npm start
```

Buka:
- Game: http://localhost:3000
- Dashboard: http://localhost:3000/dashboard.html (akan diminta admin key)

Admin key default: `gm123` — **ganti ini** lewat environment variable `ADMIN_KEY` sebelum dipakai beneran.

```bash
ADMIN_KEY=kode_rahasia_kamu npm start
```

## Deploy gratis ke Render (supaya bisa diakses banyak orang dari HP masing-masing)

1. Buat akun gratis di https://render.com
2. Upload folder ini ke GitHub (buat repo baru, push semua file di sini)
3. Di Render: New → Web Service → hubungkan ke repo GitHub kamu
4. Build command: `npm install`
5. Start command: `npm start`
6. Di tab Environment, tambahkan variable `ADMIN_KEY` dengan kode rahasia kamu sendiri
7. Deploy. Render akan kasih link publik (misal `https://ular-kampung.onrender.com`)
8. Bagikan link itu ke pemain. Dashboard ada di `https://ular-kampung.onrender.com/dashboard.html`

**Catatan penting:** skor disimpan di file `data.json` di server. Di Render tier gratis, disk bisa direset saat server restart/redeploy — kalau butuh data permanen jangka panjang, upgrade ke Render disk persisten atau ganti ke database seperti PostgreSQL nanti.

## Struktur

```
ular-kampung/
  server.js          # backend Express (API + serve halaman)
  package.json
  data.json           # otomatis dibuat, berisi skor & IP (jangan di-commit)
  public/
    index.html        # halaman game pemain
    dashboard.html     # dashboard game master
```


