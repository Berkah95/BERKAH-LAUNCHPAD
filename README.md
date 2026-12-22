Landing page dan console launchpad untuk ekosistem **GIWA**, dibangun dengan
**Next.js 16** (App Router), React 19, dan Tailwind CSS. Landing page di `/`
menjelaskan proyek; console di `/launchpad` menyambungkan wallet EVM, membuat
token + ALC + first buy secara atomic, dan membeli token tambah di curve ALC
pre-graduation pada GIWA Sepolia (Chain ID 91342).

> Status: prototype alur launchpad. Token creation atomic dan swap ALC aktif,
> tetapi graduation/migration, klaim fee/LP, dan DFS belum diimplementasikan.
> Uji pada testnet dengan dompet dan aset uji; bukan untuk produksi.

## Tech stack

- Next.js 16.5.2 (Turbopack)
- React 19 / React DOM 19
- TypeScript 5
- Tailwind CSS 4
- SDK Ammora `@ammora-protocol/sdk` 0.4.3: template Config, perencanaan atomic,
  parse/verifikasi receipt, dan swap ALC
- Viem 2: koneksi wallet, public client, dan transaksi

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

## Fitur console (`/launchpad`)

1. **Connect Wallet.** Wallet yang sama harus menjadi Config owner, Creator, dan
   payer first buy. Console memeriksa Chain ID 91342 dan menolak jaringan lain.
2. Isi nama token, symbol, metadata URI, supply token, ambang graduasi (WETH),
   first buy (WETH), minimum token keluar, dan batas waktu. Field
   partner/liquidity/leftover receiver kosong akan memakai wallet yang terhubung.
3. Klik **Pratinjau transaksi**. Console mencari template aktif di registry config
   factory GIWA (preferensi template reviewed #6, yang saat ini non-aktif), memverifikasi
   hash/status, lalu menghitung ulang Config dan curve tanpa menandatangani apa pun.
   Pratinjau menampilkan ID template yang dipakai.
4. Review status rencana:
   - `APPROVAL_REQUIRED`: langkah pertama adalah approval WETH. Setelah terkonfirmasi,
     console memrencanakan ulang transaksi atomic di block baru.
   - `READY`: Config, token/ALC, dan first buy dijalankan dalam satu transaksi.
5. Klik **Review & tanda tangan**, lalu konfirmasi di wallet. Console mensimulasikan
   transaksi sebelum signature dan menunggu receipt.
6. Receipt diverifikasi sebelum ditampilkan: Config ID/hash, Creator = wallet,
   executor first buy, penerima = wallet, dan output minimal terpenuhi. Hanya
   setelah itu alamat token, curve, dan Config ID muncul.
7. Untuk membeli tambah, masukkan alamat curve (otomatis terisi setelah create),
   jumlah WETH, dan slippage. Klik **Pratinjau swap** untuk melihat quote dan
   minimum output, lalu **Execute swap**. Approval dan swap ditangani SDK, dengan
   verifikasi output di block receipt.

Aturan yang dipaksakan oleh implementasi:

- Chain harus 91342. Template reviewed #6 tetap acuan kebijakan; console memilih ID
  aktif dengan kebijakan yang sama dan menandai fallback jika tidak ada.
- Config owner = Creator = payer = penerima first buy.
- First buy tidak partial fill dan harus punya minimum output positif.
- Setelah receipt sukses, jangan mengulang pembuatan; gunakan hash untuk rekonsiliasi.
- Approvals dibatasi dan dicek ulang; ETH untuk gas terpisah dari WETH first buy.
- Tidak ada private key di aplikasi; signature dilakukan oleh wallet pengguna.

## Environment variables

Proyek ini **tidak memerlukan environment variable** untuk menjalankan build dan
halaman statis saat ini.

Jika nanti menambahkan koneksi RPC atau wallet, simpan nilai di `.env.local` dan
jangan pernah mengcommit file tersebut.

Aturan keamanan:

- `.env*` (termasuk `.env.local`, `.env.production`, `.env.development`) diabaikan oleh Git.
  `.env.example` dan `.env.*.example` boleh ikut dicommit karena berisi placeholder.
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

Catatan: gunakan tombol **Connect Wallet** di console `/launchpad` untuk
menyambungkan wallet EVM dan memeriksa Chain ID 91342. Wallet GIWA sendiri masih
dalam pengembangan, tetapi wallet EVM umum (misalnya MetaMask) dapat digunakan.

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
src/app/page.tsx              Landing page
src/app/launchpad/page.tsx    Route console
src/components/LaunchpadConsole.tsx  UI wallet, create atomic, dan swap ALC
src/lib/giwa.ts               Chain, deployment, dan registry/template constants
src/lib/ammora.ts             Derivasi Config, perencanaan atomic, dan verifikasi receipt
src/app/layout.tsx            Layout root dan metadata
src/app/globals.css           Style global Tailwind
public/                       Aset statis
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
