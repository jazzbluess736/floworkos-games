# FLOW-ANIMATION

Studio Peta 3D & Simulator Edukasi interaktif berbasis **browser lintas OS** (Windows, macOS, dan Linux) yang dibangun dengan React, TypeScript, Vite, Tailwind CSS, dan Three.js. Cocok untuk membuat konten **YouTube Kids Global**, **YouTube Shorts (`9:16`)**, dan **YouTube Live (`16:9`)**.

Untuk daftar lengkap arsitektur dan seluruh fitur, lihat [`ARCHITECT.md`](./ARCHITECT.md). Untuk panduan siaran OBS, lihat [`OBS_LIVE_GUIDE.md`](./OBS_LIVE_GUIDE.md).

---

## Menjalankan Proyek

```bash
npm install
npm run dev      # Jalankan server lokal di http://localhost:3000
npm run lint     # Cek TypeScript (tsc --noEmit)
npm run build    # Build produksi ke folder dist/
```

Menjalankan seluruh unit test:

```bash
npm run plugins:sync   # Auto-index ulang src/objects/, src/maps/, dan public/plugins/
npx --yes tsx --test src/sim/physics.test.ts src/sim/storage.test.ts src/sim/pluggable.test.ts src/sim/spelling.test.ts src/sim/edu.test.ts src/sim/plugins.test.ts
```

---

## Cara Membuat Map Baru

Ada **2 cara** membuat map baru di FLOW-ANIMATION: **tanpa kode (Upload Paket Map)** atau **melalui kode sumber**.

### Cara 1 — Tanpa Kode (Import Paket Map `.ZIP` atau Edit di Studio)

#### A. Edit & Simpan Langsung dari Aplikasi
1. Buka FLOW-ANIMATION → pilih salah satu map dasar di tab **`PETA`** (`Padang Rumput`, `Pesisir Pantai`, `Ladang Pertanian`, atau `Sirkuit Balap`).
2. Gunakan tab **`LANSKAP`** untuk mengatur ukuran dunia dan tab **`SKETCH`** untuk membentuk bukit/lembah (*Raise, Lower, Smooth*) serta mengecat permukaan (*Rumput, Tanah, Pasir, Aspal, Kerikil*).
3. Tambahkan kendaraan, pesawat, traktor, karakter, hewan, pohon, balok huruf `A–Z`, bentuk 3D, bola, dan peti dari dock bawah.
4. Klik tombol **Simpan Peta** di bar atas untuk menyimpan map sebagai slot baru di browser.
5. Untuk memindahkan/mencadangkan map ke komputer lain, buka tab **`BACKUP`** → **Export JSON**.

#### B. Import Map 3D Eksternal (`.GLB` / `.ZIP` + `manifest.json`)
Siapkan satu folder lalu kompres menjadi `.zip` berisi file model 3D (`map.glb`) dan file `manifest.json`:

```json
{
  "manifestType": "map",
  "version": 1,
  "name": "Kota Pelangi",
  "targetSize": 320,
  "waterLevel": null,
  "skyHorizon": "#bae6fd",
  "spawn": { "x": 0, "y": 1, "z": 10 }
}
```

**Keterangan field `manifest.json` untuk Map:**
- `manifestType`: wajib `"map"`
- `name`: nama map (maks. 64 karakter)
- `targetSize`: ukuran target dunia (`0.5` – `800`)
- `waterLevel`: tinggi permukaan air (`number`), atau `null` jika tanpa air
- `skyHorizon`: warna langit horizon format hex (contoh `"#bae6fd"`)
- `spawn`: titik lahir kendaraan utama `{ "x", "y", "z" }`

Lalu buka dock bawah → klik **`Upload 3D`** → pilih file `.zip` → ikuti **Import Wizard**.

---

### Cara 2 — Plug & Play 1 Map = 1 File (`src/maps/<id>.ts`)

**Tidak perlu edit `catalog.ts`, `kidsPresets.ts`, atau `physics.ts`!** Cukup *copy-paste* 1 file ke folder **`src/maps/`**:

1. Duplikasi `src/maps/padang.ts` menjadi **`src/maps/salju.ts`**.
2. Ubah `id`, `preset`, `sampleTerrain` (opsional), dan `buildObjects()`:
   ```ts
   import type { StandardMapPlugin } from './types.ts';
   import { populateStandardMapProps, spawnObj } from './shared.ts';

   const saljuMap: StandardMapPlugin = {
     kind: 'standard',
     id: 'salju',
     order: 5,
     preset: {
       id: 'salju',
       name: 'Lembah Salju',
       description: 'Perbukitan bersalju luas dengan pohon pinus dan balok huruf warna-warni.',
       terrainSize: 360,
       gridRes: 65,
       baseColor: '#e2e8f0',
       groundTint: '#f8fafc',
       accentColor: '#94a3b8',
       skyTop: '#3b82f6',
       skyHorizon: '#e0f2fe',
       fogDensity: 0.0026,
       waterLevel: null,
     },
     sampleTerrain(x, z, size) {
       const edge = Math.max(0, (Math.hypot(x, z) - size * 0.28) / (size * 0.24));
       return { height: edge * edge * (4 + Math.sin(x * 0.05) * 2.5), paint: 0 };
     },
     buildObjects() {
       const list = [
         spawnObj('suv_offroad', { x: 0, y: 0, z: 4 }, { id: 'main_snow', name: 'SUV Salju', isMainVehicle: true }),
         spawnObj('pine_tree', { x: -18, y: 0, z: -22 }),
       ];
       return populateStandardMapProps(list, this.preset.terrainSize, 91, { x: 0, z: -12, rotationY: 0 });
     },
   };

   export default saljuMap;
   ```
3. Untuk menambah **Preset YouTube Kids Live** baru, duplikasi `src/maps/parade_warna.ts` (`kind: 'kids'`).
4. Simpan file → otomatis terindeks saat `npm run dev` / `npm run build` (atau jalankan `npm run plugins:sync`). Map baru langsung muncul di tab **`PETA`** atau **`Live Studio`**!

---

## Cara Membuat Karakter Baru

Ada **2 cara** menambahkan karakter (atau kendaraan/hewan) baru: **Upload 3D (tanpa kode)** atau **kode prosedural 3D**.

### Cara 1 — Tanpa Kode (Upload Model `.GLB` / `.glTF` / `.OBJ` / `.FBX` / `.ZIP`)

1. Siapkan model 3D karakter (disarankan format **`.glb`** agar tekstur, warna, dan animasi `AnimationMixer` langsung terbaca rapi).
2. *(Opsional)* Buat file `manifest.json` lalu bungkus bersama `.glb` ke dalam satu file `.zip`:
   ```json
   {
     "manifestType": "object",
     "version": 1,
     "name": "Astronot Cilik",
     "eduLabelEn": "Astronaut",
     "eduColorName": "WHITE",
     "category": "karakter",
     "interaction": "character",
     "color": "#f8fafc",
     "targetSize": 2.1,
     "maxSpeed": 9,
     "forwardYawDeg": 0
   }
   ```
   **Tips penamaan *mesh/socket* otomatis (jika membuat kendaraan/pesawat/lampu):**
   - Roda berputar: awali dengan `wheel_`, `tire_`, `tyre_`, atau `roda_` (contoh: `wheel_fl`, `wheel_rr`)
   - Baling-baling berputar: `prop_`, `propeller_`, `rotor_`, atau `baling_`
   - Lampu depan / rem: `headlight_`, `hl_`, `lampu_depan_`, `taillight_`, `brakelight_`
   - Lampu jalan: `lamp_`, `bulb_`, atau `streetlamp_`
3. Buka FLOW-ANIMATION → dock bawah → klik **`Upload 3D`**.
4. Pilih file model/`.zip` Anda → periksa pratinjau arah depan (*Forward Yaw*), kategori (**`KARAKTER`**), dan interaksi (**`character`**) di **Import Wizard** → klik **Simpan & Tambah**.
5. Karakter baru langsung tersimpan di tab **`KOLEKSI`** (IndexedDB) dan bisa dipakai kapan saja di semua map.

---

### Cara 2 — Plug & Play 1 Object = 1 File (`src/objects/<id>.ts`)

**Tidak perlu edit `catalog.ts` atau `models.ts`!** Cukup *copy-paste* 1 file ke folder **`src/objects/`**:

1. Duplikasi `src/objects/citizen.ts` (atau kendaraan mana pun) menjadi **`src/objects/astronaut.ts`**.
2. Ubah metadata & mesh 3D di dalam `build3D(...)`:
   ```ts
   import * as THREE from 'three';
   import type { ObjectPlugin } from './types.ts';
   import { mat, shadow } from './shared.ts';

   const astronautPlugin: ObjectPlugin = {
     id: 'astronaut',
     name: 'Astronot',
     category: 'karakter',
     interaction: 'character',
     defaultColor: '#f8fafc',
     defaultScale: 1,
     halfExtents: { x: 0.45, y: 0.95, z: 0.35 },
     mass: 75,
     maxSpeed: 8,
     tags: ['astronot', 'karakter', 'luar angkasa'],
     description: 'Karakter astronot cilik penjelajah planet.',
     build3D({ bodyGroup, paintMat }) {
       const body = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.72, 0.38), paintMat));
       body.position.set(0, 0.92, 0);
       bodyGroup.add(body);
       const helmet = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), mat('#e2e8f0', 0.25, 0.2)));
       helmet.position.set(0, 1.56, 0);
       bodyGroup.add(helmet);
       const visor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.16), mat('#0ea5e9', 0.15, 0.75));
       visor.position.set(0, 1.58, -0.24);
       bodyGroup.add(visor);
     },
   };

   export default astronautPlugin;
   ```
   *(Ingat: arah depan objek/karakter di FLOW-ANIMATION adalah sumbu lokal **`-Z`**).*
3. Simpan file → otomatis terindeks saat `npm run dev` / `npm run build` (atau jalankan `npm run plugins:sync`). Objek baru langsung muncul di dock sesuai `category`-nya!

---

## Catatan Penggunaan & Hak Cipta
- Pastikan semua model 3D eksternal (`.glb`/`.fbx`/`.obj`) dan file musik latar (`.mp3`/`.wav`) yang Anda unggah aman untuk publikasi/monetisasi.
- Untuk siaran YouTube Kids dengan OBS (`16:9` maupun `9:16` Shorts), ikuti checklist lengkap di [`OBS_LIVE_GUIDE.md`](./OBS_LIVE_GUIDE.md).
