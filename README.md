Landing page dan prototip aplikasi launchpad untuk ekosistem **GIWA**, dibangun dengan
**Next.js 16** (App Router), React 19, dan Tailwind CSS. Saat ini aplikasi berjalan
sebagai halaman statis: menampilkan proyek contoh dan form pratinjau pembuatan proyek.
Form tersebut **hanya membuat pratinjau lokal** — belum menerbitkan token, belum
menghubungkan wallet, dan belum mengirim transaksi onchain.

> Status: prototype / UI preview. Bukan launchpad produksi dan belum diuji onchain.

## Tech stack

- Next.js 16.5.2 (Turbopack)
- React 19 / React DOM 19
- TypeScript 5
- Tailwind CSS 4
- Viem 2 dan SDK Ammora `@ammora-protocol/sdk` tersedia di `package.json` untuk
  integrasi onchain berikutnya (belum dipakai oleh halaman saat ini).

## Persyaratan

- Node.js **20.9** atau lebih baru (disarankan Node 20 LTS / 22 LTS)
- npm dengan `package-lock.json` (sudah tersedia)

## Instalasi lokal

```bash
npm ci
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000).

`npm ci` memasang versi persis sesuai `package-lock.json`. Jika file lock berubah,
gunakan `npm install` lalu commit lockfile yang sudah diperbarui.

Untuk membangun dan menjalankan versi production secara lokal:

```bash
npm run build
npm start
```

Perintah lain:

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Server development (hot reload) |
| `npm run build` | Build production untuk Vercel |
| `npm start` | Menjalankan hasil build production |
| `npm run lint` | Menjalankan ESLint |

## Environment variables

Proyek ini **tidak memerlukan environment variable** untuk menjalankan build dan
halaman statis saat ini.

Jika nanti menambahkan koneksi RPC atau wallet, simpan nilai di `.env.local` dan
jangan pernah mengcommit file tersebut.

Aturan keamanan:

- `.env`, `.env.local`, dan `.env.*.local` diabaikan oleh Git.
- Template contoh (jika ditambahkan) boleh ikut dicommit karena berisi placeholder,
  bukan nilai asli.
- Jangan pernah menaruh private key, mnemonic, atau API key di kode, di `README`,
  atau di commit. Gunakan kunci uji (testnet) yang tidak menyimpan aset.
- Jika private key pernah terpapar, rotasi/buat ulang kunci tersebut segera.

## Jaringan Giwa Sepolia

Launchpad diarahkan ke testnet **GIWA Sepolia** (Layer 2 yang terhubung ke Ethereum
Sepolia).

| Pengaturan | Nilai |
| --- | --- |
| Nama jaringan | GIWA Sepolia |
| Chain ID | `91342` (hex `0x164ce`) |
| RPC URL | `https://sepolia-rpc.giwa.io` |
| Currency symbol | `ETH` |
| Block explorer | `https://sepolia-explorer.giwa.io` |
| Keterangan | RPC resmi publik, tetapi rate-limited dan tidak untuk produksi |

Cara menambahkan jaringan di MetaMask (atau wallet EVM lain yang mendukung EVM):

1. Buka **Settings → Networks → Add network**.
2. Isi:
   - Network name: `GIWA Sepolia`
   - RPC URL: `https://sepolia-rpc.giwa.io`
   - Chain ID: `91342`
   - Symbol: `ETH`
   - Block explorer: `https://sepolia-explorer.giwa.io`
3. Simpan, lalu pilih jaringan tersebut di wallet.
4. Untuk uji transaksi, dapatkan ETH testnet melalui faucet resmi GIWA.
5. Untuk produksi, gunakan RPC komersial (mis. Alchemy, GetBlock) atau RPC sendiri,
   bukan endpoint publik yang rate-limited.

Catatan: wallet GIWA sendiri masih dalam pengembangan. Tombol **Connect Wallet**
di halaman saat ini hanya menampilkan notifikasi dan belum menyambungkan wallet apa pun.

## Deploy ke Vercel

1. Push kode ke repository GitHub (pastikan `.env` tidak ikut terpush).
2. Di Vercel, klik **Add New → Project**, impor repository tersebut.
3. Framework preset terdeteksi otomatis sebagai **Next.js**.
4. Build command: `npm run build` (default). Output: otomatis.
5. Environment variables: tidak ada yang wajib untuk versi saat ini.
6. Klik **Deploy**. Vercel akan menjalankan `npm ci` (karena `package-lock.json`
   ada) lalu `next build`.

Build production diuji lokal dengan `npm run build` dan berhasil.

## Struktur proyek

```
src/app/page.tsx      Halaman utama (landing page + form pratinjau)
src/app/layout.tsx    Layout root dan metadata
src/app/globals.css   Style global Tailwind
public/               Aset statis
```

## Keamanan dan persiapan push

Sebelum push, pastikan:

```bash
git status
```

Tidak boleh muncul `.env`, `.env.local`, `node_modules`, atau `.next/`. File tersebut
sudah diabaikan oleh `.gitignore`. Jika ragu, cek dengan:

```bash
git check-ignore -v .env node_modules .next
```

Repository ini sudah diinisialisasi sebagai Git. Jika Anda mengkloning ke mesin
lain dan belum ada `.git`, jalankan:

```bash
git init
git add .
git commit -m "chore: prepare Berkah Launchpad"
```

Setelah itu tambah remote GitHub dan push sesuai kebijakan tim. Jangan menambah
remote atau menekan push ke akun publik tanpa memeriksa isi commit.
