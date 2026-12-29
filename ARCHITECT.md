# FLOW-ANIMATION — Arsitektur & Daftar Lengkap Fitur

Dokumen ini menjelaskan **arsitektur teknis** dan **seluruh fitur** yang aktif di **FLOW-ANIMATION** (aplikasi web 3D Map Studio & Simulator Edukasi YouTube Kids lintas OS — Windows, macOS, dan Linux).

---

## 1. Gambaran Teknologi (Tech Stack)

- **UI Framework:** React 19 + TypeScript + Vite 8 + Tailwind CSS v4 + `lucide-react`
- **3D Engine:** Three.js (WebGL, `OrbitControls`, `RoomEnvironment`, shadow mapping, `TubeGeometry`, procedural `CanvasTexture`)
- **Import 3D & Paket Pluggable:** `GLTFLoader`, `OBJLoader`, `FBXLoader`, `JSZip` (ekstraksi `.zip` + validasi `manifest.json`)
- **Audio & Suara Edukasi:** Web Audio API sintetis (mesin, klakson, benturan, dent, jeritan kartun, chime xilofon bernada, chime car-wash, fanfare kuis) + Web Speech API (`speechSynthesis`, `en-US` & `id-ID`) dengan *auto-ducking* tegas saat TTS aktif
- **PWA & Offline:** `vite-plugin-pwa` (Workbox *autoUpdate*, web manifest standalone, ikon maskable & Apple Touch Icon, indikator offline)
- **Penyimpanan Lokal:** `localStorage` (autosave, daftar peta, playlist kata, mode Eco GPU & pengaturan), **IndexedDB** (aset 3D biner `.glb`/`.obj`/`.fbx` & file musik kustom)
- **Pengujian Otomatis:** `node:test` + `tsx` (unit test fisika, storage, pluggable, rekaman proporsional, generator rute eja kata, serta helper edukasi/kuis/filter/eco)

---

## 2. Struktur Direktori

```text
/
├── index.html                        # Entry HTML & metadata aplikasi
├── package.json                      # Skrip dev, build, lint, preview
├── metadata.json                     # Metadata studio TerraDrive
├── vite.config.ts                    # Konfigurasi Vite & Tailwind
├── tsconfig.json                     # Konfigurasi TypeScript
├── ARCHITECT.md                      # Dokumen arsitektur & semua fitur (file ini)
├── README.md                         # Panduan jalankan app, buat map baru & karakter baru
├── OBS_LIVE_GUIDE.md                 # Panduan streaming YouTube Live / Shorts dengan OBS
├── ROADMAP.md                        # Daftar fitur selesai & ide pengembangan berikutnya
├── scripts/
│   └── sync-plugins.mjs              # Auto-indexer Plug & Play (src/objects, src/maps, public/plugins/index.json)
├── public/
│   └── plugins/                      # Folder drop-in runtime (.glb/.zip objek & .json peta) + index.json otomatis
└── src/
    ├── main.tsx                      # Entry point React
    ├── index.css                     # Styling global Tailwind CSS v4
    ├── App.tsx                       # Orkestrator state, modal, pintasan keyboard, HUD & overlay
    ├── objects/                      # ARSITEKTUR PLUG & PLAY: 1 Objek = 1 File (37 objek bawaan)
    │   ├── types.ts                  # Kontrak ObjectPlugin & ModelRig
    │   ├── shared.ts                 # Helper Three.js bersama (mat, shadow, roda, lampu, tekstur)
    │   ├── index.ts                  # Auto-generated oleh scripts/sync-plugins.mjs
    │   ├── registry.ts               # OBJECT_PLUGINS & getObjectPlugin(id)
    │   └── <id>.ts                   # 1 file mandiri per objek (dump_truck.ts, color_tunnel.ts, dll.)
    ├── maps/                         # ARSITEKTUR PLUG & PLAY: 1 Map = 1 File (4 standar + 4 live preset)
    │   ├── types.ts                  # Kontrak StandardMapPlugin & KidsMapPlugin
    │   ├── shared.ts                 # Helper map (spawnObj, scatter, makeOvalLoop, enrichKidsPreset)
    │   ├── index.ts                  # Auto-generated oleh scripts/sync-plugins.mjs
    │   ├── registry.ts               # STANDARD_MAP_PLUGINS & KIDS_MAP_PLUGINS
    │   └── <id>.ts                   # 1 file mandiri per map (padang.ts, parade_warna.ts, dll.)
    ├── components/
    │   ├── HeaderBar.tsx             # Bar atas (Info, Visual, Live, Install PWA, Simpan, Reset, Mulai/Editor)
    │   ├── TopRightControls.tsx      # Kontrol kanan atas (1080p/2K/4K, 16:9/9:16, Rec, Kualitas, Eco GPU, Audio, Sembunyikan UI, Offline)
    │   ├── PWAControls.tsx           # Hook & tombol install PWA (Chrome/Edge/iOS guide) + banner status offline
    │   ├── EditorDock.tsx            # Dock bawah 12 tab (BACKUP s/d SKETCH)
    │   ├── InspectorPanel.tsx        # Inspector properti objek, huruf A–Z, angka 1–20, bentuk 3D, warna, skala, hapus, hot-swap
    │   ├── RunPanel.tsx              # Panel RUN Lintasan Otomatis + Waypoint + Loop + Kecepatan + Mode Eja Kata
    │   ├── SpellingPanel.tsx         # Mode Eja Kata, Auto A→Z, Shape Tour, Playlist Kata, Kids-Safe Filter, Find It! Quiz & WordBuilderHUD/QuizHUD
    │   ├── DriveHUD.tsx              # HUD mode Simulasi (Mini-map radar, kamera, lampu, sein, speedo, frame Kabin)
    │   ├── LiveStudioModal.tsx       # Modal Studio Live YouTube Kids (4 preset live, Auto-Cam, Day/Night, Anti-Stuck, Edu Card Warna+Kendaraan)
    │   ├── ImportWizardModal.tsx     # Wizard import 3D (.GLB/.glTF/.OBJ/.FBX/.ZIP), deteksi socket & pratinjau arah
    │   ├── RemoteOperatorView.tsx    # Halaman remote operator (#operator) untuk kontrol saat live
    │   └── Modals.tsx                # Modal Info Panduan, Simpan Peta, Visual Studio, Audio & Musik (3 preset), Galeri Klip
    ├── engine/
    │   ├── SimulatorViewport.tsx     # Core Three.js viewport, physics loop, collision, tree topple, color tunnel, quiz beacon, party effects, spelling track, recorder
    │   ├── models.ts                 # Dispatcher tipis ke registry src/objects/ + dukungan model custom GLB/ZIP
    │   ├── modelLoader.ts            # Loader & normalizer GLB/glTF/OBJ/FBX/ZIP + deteksi socket roda/baling/lampu
    │   ├── assetLibrary.ts           # Penyimpanan IndexedDB untuk model 3D kustom & paket pluggable
    │   ├── proceduralTextures.ts     # Generator tekstur kanvas prosedural (rumput, pasir, aspal, huruf, bentuk)
    │   └── audio.ts                  # Mesin Web Audio API + Speech Synthesis edukasi global + speech auto-ducking
    └── sim/
        ├── types.ts                  # Definisi tipe TypeScript seluruh aplikasi
        ├── catalog.ts                # Adapter tipis ke src/objects/registry.ts & src/maps/registry.ts
        ├── kidsPresets.ts            # Adapter tipis ke KIDS_MAP_PLUGINS di src/maps/registry.ts
        ├── physics.ts                # Terrain heightmap (delegasi ke sampleTerrain map plugin), brush sculpt, kinematika, waypoint RUN
        ├── pluggable.ts              # Validasi manifest, socket classifier, edu label, day/night, dent, tree topple, record crop
        ├── spelling.ts               # Engine Mode Eja Kata: 6 arketipe rute acak, Centripetal Catmull-Rom, timing tepat 5 dtk/huruf
        ├── edu.ts                    # Pure helpers: angka 1–20, suara hewan, warna+kendaraan, Auto A→Z/Shape Tour, Color Tunnel, Find It! Quiz, camera cycle, audio presets, playlists, kids-safe filter, eco GPU
        ├── storage.ts                # CRUD penyimpanan peta, autosave, validasi backup JSON
        ├── edu.test.ts               # Unit test seluruh helper edukasi, kuis, tour, filter, playlist, eco GPU
        ├── physics.test.ts           # Unit test fisika, terrain, ramp, waypoint, collision
        ├── plugins.test.ts           # Unit test auto-registry src/objects/ & src/maps/
        ├── pluggable.test.ts         # Unit test socket, preset, scatter, pohon tumbang, 2K/4K, cover-crop, huruf, bentuk
        ├── spelling.test.ts          # Unit test Mode Eja Kata, 6 arketipe rute, kehalusan yaw C1, jarak 5 dtk/huruf
        └── storage.test.ts           # Unit test autosave, backup, restore, CRUD peta
```

---

## 3. Daftar Lengkap Semua Fitur (Tanpa Terlewat)

### A. Mode Aplikasi & Navigasi
1. **Mode KONSTRUKSI (Editor 3D):** Orbit kamera bebas, pilih/geser/putar/skala objek, pasang jalur otomatis, pahat tanah, dan kelola aset.
2. **Mode SIMULASI (Play):** Kemudikan kendaraan (`WASD`/Panah), rem (`Space`), klakson (`B`), lampu (`K`), sein kiri/kanan, sambung/lepas trailer (`C`), masuk/keluar kendaraan (`F`), perbaiki kendaraan (`R`), serta kontrol sentuh untuk layar sentuh.
3. **5 Mode Kamera:**
   - **Ikuti (*Follow*):** Kamera mengejar halus dari belakang objek aktif.
   - **Orbit:** Kamera bebas berputar di sekitar objek aktif.
   - **Kabin (*Cockpit*):** Pandangan jernih dari kaca depan kendaraan dengan bodi sendiri disembunyikan otomatis (bebas tertutup dinding kabin) + bingkai kaca & dashboard tipis.
   - **Sinem (*Cinematic*):** Kamera mengorbit dramatis mengelilingi kendaraan.
   - **Atas (*Top-Down*):** Kamera udara untuk melihat seluruh tata letak peta.
4. **Sembunyikan Antarmuka (`UI Clean`):** Membersihkan seluruh panel agar layar siap rekam/siaran.
5. **Susun Ulang Panel & Lipat Panel:** Panel `RUN` dapat dilipat dan dibuat transparan; seluruh panel editor bisa direset posisinya.
6. **Remote Operator (`#operator`):** Tampilan kontrol jarak jauh via hash URL `#operator` untuk mengganti preset dan mengontrol siaran saat *live*.

---

### B. Sistem Peta, Lanskap & Dunia 3D
1. **4 Peta Standar (`src/sim/catalog.ts`):**
   - `padang` — **Padang Rumput** (hijau berbukit, jalan, ramp, desa & sebaran penuh)
   - `pesisir` — **Pesisir Pantai** (area pasir, air pantai, pesawat & helikopter)
   - `ladang` — **Ladang Pertanian** (traktor, trailer, lumbung, hewan ternak)
   - `sirkuit` — **Sirkuit Balap** (mobil sport, bus, truk kargo, jet ringan)
2. **4 Preset Dunia YouTube Kids Live (`src/sim/kidsPresets.ts`):**
   - `parade_warna` — **Parade Warna-Warni**
   - `tanjakan_bola` — **Aksi Tanjakan & Bola**
   - `kebun_traktor` — **Kebun Traktor & Hewan**
   - `pantai_pesawat` — **Pesawat & Balon Udara**
3. **Sebaran Objek Merata di Seluruh Peta (4 Kuadran):**
   - `52+` **Balok Huruf A–Z** tersebar merata (bukan menumpuk di satu titik).
   - `30+` **Blok Bentuk Geometris 3D** (10 bentuk edukasi).
   - Banyak **bola warna-warni (`physics_ball`)**, **peti kayu (`crate`)**, **pohon oak & pinus**, **hewan**, dan **karakter orang** tersebar merata di seluruh kuadran peta.
4. **Editor Lanskap (`LANSKAP`):** Ubah ukuran dunia (`resizeTerrain` tanpa menghilangkan bukit), ubah preset terrain, dan sesuaikan ketinggian.
5. **Pahat & Cat Tanah (`SKETCH`):** Brush *Raise* (naikkan bukit), *Lower* (turunkan lembah), *Smooth* (ratakan lereng), dan *Paint* 5 tekstur permukaan (**Rumput, Tanah, Pasir, Aspal, Kerikil**) + tombol Hapus cat.

---

### C. Katalog Aset Bawaan & Edukasi Global (`32+` Jenis Aset)
- **Kendaraan (`KENDARAAN`):** `dump_truck` (Truk Dump), `cargo_truck` (Truk Kargo), `city_bus` (Bus Kota), `suv_offroad` (Mobil Off-Road), `sport_car` (Mobil Sport), `cargo_trailer` (Trailer Kontainer).
- **Pesawat (`PESAWAT`):** `prop_plane` (Pesawat Baling), `light_jet` (Jet Ringan), `helicopter` (Helikopter) — mendukung lepas landas, terbang, *hover*, dan putaran baling-baling otomatis.
- **Traktor (`TRACTOR`):** `farm_tractor` (Traktor Tani), `heavy_tractor` (Traktor Berat), `farm_trailer` (Trailer Ladang).
- **Karakter (`KARAKTER`):** `robot_unit` (Robot), `citizen` (Warga) — bisa digerakkan, masuk/keluar kendaraan (`F`), dan mengeluarkan reaksi kartun lucu saat tertabrak.
- **Hewan (`ANIMAL`):** `dog` (Anjing), `cow` (Sapi), `horse` (Kuda), `sheep` (Domba) — animasi hidup serta suara edukasi nama + bunyi hewan (`"Cow! Moo!"`, `"Dog! Woof! Woof!"`, `"Horse! Neigh!"`, `"Sheep! Baa!"`).
- **Dekorasi & Edukasi (`DEKORASI`):**
  - `letter_block`: **26 Huruf Abjad `A`–`Z`** warna-warni dengan suara Bahasa Inggris (`en-US`) / Indonesia (`id-ID`) + chime xilofon unik per huruf.
  - `number_block`: **20 Balok Angka `1`–`20`** tersebar di semua peta dengan badge angka besar, chime nada, dan suara `"One"` s/d `"Twenty"`.
  - `shape_block`: **10 Bentuk 3D Edukasi** (*Triangle, Pyramid, Cube, Sphere, Cylinder, Cone, Diamond, Star, Donut, Heart*) lengkap dengan suara Bahasa Inggris + chime nada.
  - `color_tunnel`: **Terowongan Ganti Warna (*Car Wash*)** 3 lengkung pelangi — kendaraan yang melintas otomatis berubah warna acak, memicu konfeti + gelembung sabun, dan menyebut warna + jenis kendaraan (`"Blue Truck!"`, `"Pink Car!"`).
  - `physics_ball`: Bola fisika warna-warni yang memantul realistis, tidak tenggelam ke tanah, dan menyebut `"Sphere"`.
  - `crate`: Peti kayu hancur/mental saat ditabrak dan menyebut `"Cube"`.
  - `oak_tree`, `pine_tree`: Pohon realistis — **tumbang saat ditabrak lalu tumbuh kembali secara otomatis**.
  - `rock_cluster`, `house`, `barn`, `ramp`, `road_strip`, `bridge`, `traffic_cone`, `barrier`, `street_lamp`, `hot_air_balloon`, `ring_gate`.
- **Tab `OBJEK`:** Daftar semua objek di dalam peta untuk memilih, menyembunyikan, memfokuskan, atau menghapus cepat.
- **Tab `KOLEKSI`:** Pustaka model 3D kustom hasil upload yang tersimpan permanen di IndexedDB dan bisa dipakai ulang di peta mana pun.

---

### D. Import 3D Kustom & Sistem Pluggable (`Upload 3D`)
- Mendukung format **`.GLB`, `.glTF`, `.OBJ`, `.FBX`, dan `.ZIP` (paket dengan `manifest.json`)**.
- **Import Wizard (`ImportWizardModal.tsx`):**
  - Validasi `manifest.json` otomatis (`manifestType: "object" | "map"`).
  - Deteksi otomatis *socket* nama mesh: roda (`wheel`/`tire`/`roda`), baling-baling (`prop`/`rotor`/`baling`), lampu depan (`headlight`), lampu rem (`taillight`), dan bohlam jalan (`lamp`/`bulb`).
  - Pengaturan arah depan (`forwardYawDeg`), ukuran target (`targetSize`), kecepatan maksimum, tipe suara mesin (`sedan`, `truck`, `tractor`, `aircraft`, `heli`), kategori, dan mode interaksi.
  - **Hot-Swap Aset:** Mengganti model 3D objek di peta sambil mempertahankan posisi, skala, waypoint, dan status kendaraan utama.

---

### E. Fisika Realistis & Efek Tabrakan
1. **Bola & Kotak Mentul/Terlempar:** Bola menggunakan pivot terpusat sehingga **tidak pernah tenggelam ke tanah** dan bergulir/memantul jauh.
2. **Penghancuran & Mental Universal:** Semua objek `destructible` (peti, cone, huruf, bentuk) hancur/melayang berputar saat ditabrak lengkap dengan partikel warna-warni.
3. **Tabrakan Benda Keras & Penyok Mobil (*Car Dent*):** Menabrak rumah, lumbung, batu, pembatas, tiang lampu, atau pohon memicu efek pantulan realistis, **deformasi penyok bodi mobil (`computeVehicleDent`)**, asap kap mesin saat rusak berat (`>= 45%`), dan tombol/pintasan **`R` Perbaiki**.
4. **Pohon Tumbang & Tumbuh Kembali (`computeTreeToppleState`):** Pohon yang ditabrak jatuh rebah ke samping, beristirahat sejenak, lalu tumbuh kembali tegak secara mulus.
5. **Trailer Gandeng (`C`):** Sistem *hitch* realistis menjaga trailer mengikuti induk kendaraan di belakangnya.
6. **Multi-Layer Recording:** Rekam aksi satu kendaraan dan putar ulang sebagai *ghost replay* bersamaan saat Anda mengemudikan kendaraan lain.
7. **Anti-Stuck & Auto-Respawn:** Mendeteksi objek keluar batas peta, `NaN`, atau tersangkut terlalu lama dan mengembalikannya dengan aman.

---

### F. RUN Lintasan Otomatis & Looping
- Klik tombol **`Jalur`** lalu klik langsung objek/huruf/titik 3D di peta untuk membentuk waypoint bernomor (`1, 2, 3...`).
- **Auto-Snap** ke pusat objek yang diklik dan hanya mengikat kendaraan bergerak.
- **`RUN` selalu mulai dari titik `#1`**, mendukung **`Undo`**, **`Hapus`**, **`Jeda`**, **`Awal`**, slider **Kecepatan RUN**, dan **Putar Ulang (`Loop`) otomatis aktif** — termasuk lintasan 2 titik (`A → B → A`) yang berputar mulus tanpa teleportasi.

---

### G. Mode Eja Kata Edukasi Global (*Word Spelling Track*)
- **Multi-Nama / Kata Dipisah Koma:** Contoh `ARKA,CAVA,SHANON,BUDI` (otomatis disanitasi menjadi huruf besar `A–Z`).
- **6 Tipe Rute Acak Lintas Medan (*Non-Aspal, Non-Monoton*):**
  1. **Slalom Acak** (`slalom`)
  2. **Lintas Panorama** (`grand_arc`)
  3. **Spiral Dunia** (`spiral`)
  4. **Jelajah 4 Zona** (`cross_quadrant`)
  5. **Tikungan 8** (`figure_eight`)
  6. **Reli Bukit** (`wild_rally`)
  - Otomatis berganti tipe tanpa mengulang arketipe sebelumnya, ditambah tombol **Acak Jalur** (*Shuffle*).
- **Kurva Halus `Centripetal Catmull-Rom`:** Menjamin pergerakan mulus tanpa patah-patah atau lonjakan sudut (`C¹`-smooth), dilengkapi kemiringan suspensi mengikuti lereng bukit & kamera chase yang lembut.
- **Jalur Energi Menyala (Tanpa Aspal Kaku):** Truk melaju bebas melintasi bukit/rumput 3D mengikuti *tube* energi biru menyala, panah kuning melayang, bola cahaya, gerbang ring warna-warni, dan partikel debu warna dari roda.
- **Tepat Waktu Per Huruf (`3–8 dtk`, default `5 dtk`):** Jarak tempuh antar huruf dikalibrasi secara presisi per panjang lengkungan asli sehingga setiap huruf ditabrak tepat pada jeda yang dipilih.
- **Koridor Bersih:** Objek & huruf lain yang menghalangi jalur otomatis disembunyikan sementara agar tidak terjadi tabrakan salah, sedangkan pemandangan bukit, pohon, rumah, bola, dan bentuk tetap mengelilingi lintasan.
- **Eja + Zoom Sinematik + Baca Utuh:** Tiap huruf yang ditabrak memicu suara (`en` / `id`) + efek terbang + konfeti; setelah kata selesai, kamera melakukan **zoom sinematik**, efek **pelangi 7 warna di langit + gelembung sabun + hujan konfeti** aktif, papan **Word Builder HUD** membesar berkilau, dan suara membaca kata utuhnya (`"ARKA!"`), lalu lanjut ke kata berikutnya dengan pergantian sudut kamera otomatis (`follow`, `side_sweep`, `low_hero`, `high_arc`).
- **Auto Tour 1-Klik, Playlist, Kids-Safe & Kuis *"Find It!"*:**
  - Tombol **`Auto A→Z`** dan **`Shape Tour`** langsung membentuk rute otomatis melewati 26 huruf atau 10 bentuk 3D.
  - **Saved Word Playlists** (`Nama Anak`, `Hewan`, `Buah`, `Warna`, `Benda` + simpan/hapus playlist kustom di `localStorage`).
  - **Kids-Safe Word Filter** otomatis menyaring kata tidak pantas (`EN`/`ID`) untuk siaran publik ramah anak.
  - **Mini-Game Kuis *"Find It!"*** menyorot objek target dengan beacon cahaya 3D, menantang penonton lewat suara, dan memberi skor + fanfare saat ditemukan.

---

### H. Audio, Rekaman Video (`1080p`/`2K`/`4K`), Live Studio, PWA & Mode Eco GPU
- **Audio & Musik (`src/engine/audio.ts`):**
  - Mesin kendaraan & baling-baling dinamis, klakson, suara benturan/boing/crash, suara hewan edukasi, chime car-wash, dan fanfare kuis.
  - Suara edukasi Bahasa Inggris (`en-US`) / Indonesia (`id-ID`) untuk huruf `A–Z`, angka `1–20`, kata utuh, hewan, 10 bentuk 3D, serta kombinasi warna + jenis kendaraan.
  - **3 Preset Audio Konten:** *Fokus Ejaan*, *Musik Ceria*, dan *Balap Realistis* lengkap dengan *auto-ducking* tegas saat suara ejaan aktif.
  - Upload musik latar kustom (`.mp3`/`.ogg`/`.wav`) tersimpan di IndexedDB dengan **Loop All**.
- **Perekam Video Kanvas Proporsional:**
  - Pilihan resolusi **`1080p`**, **`2K`**, **`4K`** dan rasio **`16:9`** (YouTube Biasa) atau **`9:16`** (YouTube Shorts).
  - Menggunakan **kanvas kompositor offscreen dengan `computeCoverCrop` (`object-fit: cover`)** sehingga kendaraan **tidak pernah gepeng/tertarik** saat merekam `9:16`, dilengkapi bingkai tirai putus-putus `9:16` di tengah layar agar area potong Shorts langsung terlihat di mode Editor maupun Simulasi.
  - Ekspor klip `.webm` tersimpan di **Galeri Klip** + fitur **Ambil Thumbnail PNG `1080p`**.
- **Studio Live (`LiveStudioModal.tsx`):**
  - **Auto-Camera Director** (5 sudut otomatis: *side, chase_low, drone_orbit, wide_scenic, road_pov*).
  - **Siklus Siang → Sore → Senja → Malam** otomatis lengkap dengan lampu kendaraan & lampu jalan menyala saat gelap.
  - **Auto-Reset Peti/Cone/Bola** berkala, **Anti-Stuck**, dan **Kartu Edukasi Warna + Kendaraan** (`Bilingual` / `Indonesia` / `English`).
- **PWA Lintas OS & Mode Hemat GPU (`Eco`):**
  - Dapat dipasang sebagai aplikasi desktop/mobile standalone langsung dari browser (`vite-plugin-pwa`, Workbox cache, ikon `maskable` & panduan instalasi iOS Safari, serta banner offline).
  - Tombol **`Eco`** di kanan atas menurunkan *pixel ratio*, menonaktifkan bayangan, serta membatasi jumlah partikel konfeti dan gelembung agar *live* berjam-jam tetap ringan di PC/laptop spesifikasi menengah.
- **Backup & Manajemen Peta (`BACKUP` & `PETA`):**
  - **Simpan Cepat** (`localStorage`), **Simpan Peta** (banyak slot peta), **Reset Peta**, **Export Backup JSON**, **Import/Restore Backup JSON**, dan **Reset Pabrik**.
