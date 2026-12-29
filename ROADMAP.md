# FLOW-ANIMATION — Roadmap Konten Edukasi Global (Browser Lintas OS)

Semua fitur dirancang berjalan **100% di browser modern** (Windows, macOS, Linux) tanpa ketergantungan Electron, dengan target konten **YouTube Kids Global (Bahasa Inggris)** yang seru, interaktif, dan ramah *live streaming*.

---

## A. Fitur Andalan: Mode Eja Kata & Nama (*Word Spelling Track*)

- [x] 1. **Input Kata & Multi-Nama dengan Koma**: Kolom input cepat di panel `RUN` / `Live Studio` untuk mengetik satu kata atau daftar nama (contoh: `ARKA,CAVA,SHANON,BUDI`) yang otomatis dipecah per kata.
- [x] 2. **Generator Jalur Huruf Otomatis (`A → R → K → A`)**: Otomatis menyusun/memosisikan balok huruf **`A, R, K, A`** secara rapi sesuai urutan kata (termasuk huruf kembar seperti dua **`A`** pada `ARKA` atau `CAVA` agar jalur tidak bolak-balik membingungkan).
- [x] 3. **Eja Per Huruf + Zoom Per Kata + Baca Utuh**: Saat kendaraan menabrak tiap huruf, suara Bahasa Inggris mengeja hurufnya (`"A"`, `"R"`, `"K"`, `"A"`) lalu muncul papan kata besar **`A - R - K - A`**; saat kata selesai (batas koma), kamera otomatis **zoom sinematik**, efek konfeti muncul, dan suara membaca kata utuhnya **`"ARKA!"`**.
- [x] 4. **Antrean Multi-Kata Looping Tanpa Henti**: Setelah selesai membaca **`ARKA`**, otomatis lanjut ke **`CAVA` → `SHANON` → `BUDI`** lalu kembali lagi ke awal tanpa jeda canggung (cocok untuk *live streaming* panjang & *Shorts*).
- [x] 5. **Tampilan Papan Baca (*Word Builder HUD*)**: Bar huruf di bagian atas layar yang menyala satu per satu (`[A] [R] [ ] [ ]` → `[A] [R] [K] [A]`) agar penonton anak bisa ikut belajar membaca dan mengeja.
- [x] 6. **Jeda Pembacaan yang Pas & Kontrol Kecepatan**: Slider jeda zoom per kata (misal `1.5–3.5 detik`) agar penonton sempat mendengar ejaan dan kata utuh dengan jelas sebelum lanjut ke nama berikutnya.

## B. Paket Edukasi Global Tambahan

- [x] 7. **Balok Angka `1–20` Bersuara Inggris**: Sebaran balok angka warna-warni di semua peta yang menyebut **`"One"`** sampai **`"Twenty"`** saat ditabrak lengkap dengan badge angka besar.
- [x] 8. **Suara & Nama Hewan Edukasi**: Saat menabrak/melewati hewan, suara Bahasa Inggris menyebut nama dan bunyi hewan (**`"Cow! Moo!"`**, **`"Dog! Woof!"`**, **`"Sheep! Baa!"`**, **`"Horse! Neigh!"`**).
- [x] 9. **Penyebutan Warna + Jenis Kendaraan**: Kombinasi edukasi warna & kendaraan pada *Focus Card* dan suara (**`"Red Dump Truck!"`**, **`"Blue Tractor!"`**).
- [x] 10. **Tombol 1-Klik *"Auto Route A→Z"***: Langsung membentuk jalur memutar otomatis melewati huruf **`A → Z`** berurutan tanpa perlu klik titik manual satu per satu.
- [x] 11. **Tombol 1-Klik *"Auto Shape Tour"***: Langsung membentuk jalur melewati 10 bentuk 3D (*Triangle, Pyramid, Cube, Sphere, Cylinder, Cone, Diamond, Star, Donut, Heart*).

## C. Daya Tarik Visual & Interaksi *Live Streaming*

- [x] 12. **Terowongan Ganti Warna (*Color Tunnel / Car Wash*)**: Kendaraan melewati terowongan warna lalu otomatis berubah warna acak sambil menyebut **`"Blue Truck!"`**, **`"Pink Car!"`**.
- [x] 13. **Mini-Game Kuis *"Find It!"***: Suara otomatis menantang penonton (**`"Where is the Star?"`**, **`"Find Letter B!"`**) dengan sorotan cahaya pada objek target sebelum ditabrak.
- [x] 14. **Efek Pesta Visual**: Hujan konfeti warna-warni, gelembung sabun melayang, dan pelangi besar di langit setiap kali satu kata selesai dieja atau melewati gerbang bintang.
- [x] 15. **Transisi Kamera Sinematik per Kata**: Kamera otomatis bergantian antara *follow*, *side tracking*, dan *zoom close-up* saat pembacaan kata utuh agar video tidak terasa monoton.

## D. Kualitas Produksi & Akses Lintas OS

- [x] 16. **Dukungan PWA (Install Langsung dari Browser)**: Bisa dipasang sebagai ikon aplikasi standalone di desktop Windows, macOS, dan Linux langsung dari Chrome/Edge/Brave.
- [x] 17. **Preset Audio & Musik per Konten**: Pengaturan volume musik latar + *auto-ducking* yang lebih tegas saat suara ejaan huruf/kata aktif agar pengucapan Bahasa Inggris selalu terdengar jernih.
- [x] 18. **Simpan Daftar Kata / Playlist Edukasi**: Menyimpan banyak daftar kata (*Nama Anak, Hewan, Buah, Warna, Benda*) agar bisa langsung dipanggil ulang hanya dengan 1 klik saat *live*.
- [x] 19. **Filter Keamanan Kata (*Kids-Safe List*)**: Validasi otomatis karakter/kata pada daftar nama agar tampilan di layar tetap ramah anak untuk *live streaming* publik.
- [x] 20. **Optimasi Performa & Mode Hemat GPU Browser**: Pengaturan otomatis batas partikel konfeti dan bayangan agar *live* berjam-jam tetap mulus di PC/laptop spesifikasi menengah.
- [ ] 21. **Deploy Static ke Cloudflare Pages**: Publikasi langsung dari repo GitHub (`npm run build` → `dist/`) dengan HTTPS gratis, domain kustom, dan auto-deploy lintas OS tanpa server backend.

## E. Mesin Retensi & Konten Viral (*Watch Time* Tinggi)

- [x] 22. **Expressive Cartoon Eyes + Squash & Stretch pada Kendaraan**: Mata kartun berkedip yang otomatis melirik ke arah target huruf/objek berikutnya + efek bodi membal saat melompat, mengerem, atau menabrak (gaya *Cars / Blaze*).
- [x] 23. **Color Sorting Garage (*"Red goes to Red!"*)**: Kendaraan membawa/mendorong bola atau peti warna ke garasi warna yang sesuai → pintu terbuka otomatis + kembang api + suara edukasi warna.
- [x] 24. **Counting Physics Drop (`1 → 20` Menara / Wadah Transparan)**: Bola/balok angka jatuh satu per satu dengan pantulan ASMR sambil dihitung keras **`"One... Two... Three..."`**, lalu tumpah/meledak saat penuh.
- [x] 25. **Phonics Mode (`"A is for Apple — /æ/!"`)**: Mode edukasi fonik standar US/UK — saat menabrak huruf muncul ikon benda terkait (`Apple`, `Bus`, `Cat`, dll.) beserta pengucapan bunyi huruf & kata bendanya.
- [x] 26. **Mini-Story 3 Babak Otomatis (*Rescue Mode*)**: Alur cerita pendek otomatis (*kendaraan terjebak → truk derek/penyelamat datang → berhasil lolos + pesta pelangi*) untuk menaikkan durasi tonton rata-rata.

## F. Skala Produksi & *Anti-Reused Content*

- [x] 27. **Batch Shorts Factory (1 Klik = 10 Klip `9:16`)**: Input daftar kata/nama lalu sistem otomatis merekam klip `9:16` berurutan (15–30 detik) lengkap dengan thumbnail PNG & penamaan file rapi per kata.
- [x] 28. **Director Script Replay (`.json` Ringan)**: Merekam urutan kejadian & kamera ke file `.json` kecil sehingga bisa di-*re-render* ulang bebas ganti resolusi (`1080p` → `4K`), kendaraan, atau bahasa tanpa mengulang rekaman.
- [x] 29. **Multi-Bahasa Market RPM Tinggi (`EN / ID / ES / DE / FR / PT`)**: Paket suara & teks instan untuk menargetkan pasar global (Inggris, Indonesia, Spanyol, Jerman, Prancis, Portugis) dari satu peta yang sama.
- [x] 30. **Theme & Weather Trigger Instan (`Neon Night Party`, `Snow`, `Rainbow Rain`)**: Efek cuaca & pencahayaan dinamis yang bisa dipicu cepat atau berganti otomatis tiap kata/ronde agar visual selalu segar.
- [x] 31. **Auto Branding Intro/Outro (Logo + CTA Subscribe)**: Slot upload logo channel, warna tema, dan animasi lonceng singkat yang otomatis menempel di overlay *live* maupun hasil rekaman.

## G. Interaksi *Live* & Monetisasi Tambahan

- [x] 32. **Live Chat Queue (`!nama ARKA`)**: Integrasi antrean nama dari chat YouTube Live (via relay ringan atau *quick-paste* moderator di `#operator`) lengkap dengan banner **`"Request dari @penonton!"`**.
- [x] 33. **Mode Video Ulang Tahun (*Personalized Gift Generator*)**: Preset ucapan ulang tahun (**`"Happy Birthday ARKA!"`** + kue 3D + kembang api + pilihan warna mobil) untuk layanan/produk digital custom.
- [x] 34. **Theme Pack `.zip` Pluggable (*Dinosaur, Space, Emergency, Construction*)**: Paket dunia + kendaraan + suara siap pakai tinggal *drag-and-drop* untuk ganti tema episode dalam hitungan detik.

## H. Arsitektur Plug & Play (`1 Object = 1 File`, `1 Map = 1 File`)

- [x] 35. **Folder Modular Objek (`src/objects/*.ts` Auto-Registry)**: Memecah setiap objek bawaan menjadi **1 file mandiri per objek** (berisi metadata katalog, fisika, interaksi, & builder mesh 3D) yang otomatis terindeks lewat `scripts/sync-plugins.mjs` + Vite watcher tanpa perlu edit `catalog.ts` atau `models.ts`.
- [x] 36. **Folder Modular Peta (`src/maps/*.ts` Auto-Registry)**: Memecah setiap peta/preset menjadi **1 file mandiri per map** (terrain, penempatan objek, tema warna, & daftar edukasi) yang otomatis muncul di tab `PETA` & `Live Studio` lewat `scripts/sync-plugins.mjs` + Vite watcher.
- [x] 37. **Drop-In Runtime Plugins (`public/plugins/` + Auto-Index Script)**: Folder & generator `public/plugins/index.json` sudah siap; auto-loader runtime `.glb`/`.zip` dan `.json` terintegrasi langsung di menu `Pro → Pack & Plugin` tanpa menyentuh kode inti (tetap kompatibel 100% dengan hosting statis Cloudflare Pages).

## I. Mode Tempur & YT Shorts v2 (Aksi & Retensi Tinggi)

- [x] 38. **Auto-Director Kamera Shorts (Anti-Bosan)**: Kamera otomatis bergantian antara *wide* → *follow* → *close-up* singkat saat KO → *sniper* → *wide* tiap beberapa detik sambil tetap mengunci hero di tengah crop `9:16`.
- [x] 39. **Slow-Mo Final Hit / Kill-Cam Mini**: Saat hero berhasil menembak mati musuh dengan sniper atau menjatuhkan Monster/Gank/Boss, aktifkan *slow-mo* dramatis singkat (`~0.55s`) plus zoom/getar halus.
- [x] 40. **Gelombang Musuh (*Wave Escalation*)**: Eskalasi otomatis **Wave 1** (Rival Roblox) → **Wave 2** (+ Gank Motor & Monster) → **Wave 3** (**Boss Monster Raksasa** ukuran besar & HP tebal), lalu otomatis looping saat gelombang bersih.
- [x] 41. **Rintangan & Cover Arena Acak (Barricade + Tong Meledak)**: Saat perang mulai atau zona diacak, otomatis muncul barikade cover dan **tong merah peledak** di sekitar arena yang bisa meledak berantai (*chain detonation*) saat tertembak.
- [x] 42. **Efek Visual Makin "Nendang"**: *Muzzle flash* lebih hidup, jejak asap roket/peluru, **hit-marker geometris SVG tanpa teks** saat tembakan hero mengenai target, serta *camera shake* tajam saat menembak sniper atau terjadi ledakan dekat.
- [x] 43. **Preset *"1-Klik Rekam Short"***: Satu tombol yang langsung mengacak zona map (tidak berulang), waktu/cuaca, senjata hero, menyalakan `9:16` bersih tanpa teks, mengaktifkan Auto-Director + Wave + Kill-Cam, lalu langsung memulai tempur.
- [x] 44. **Mode Duel `FFA` / `Team War` / `1 vs Boss`**: Pilihan mode bertempur — *Free-for-All*, *Team War* (Hero + sekutu Roblox tanpa *friendly fire* vs Monster & Gank), serta *1 vs Boss* (Hero vs Boss Monster raksasa).

## J. Mode Tempur & YT Shorts v3 (Aksi Sinematik & Otomasi)

- [x] 45. **Air Drop Parasut dari Langit**: Peti suplai turun dengan parasut & suar asap warna mencolok; saat diambil hero otomatis menyembuhkan HP, memicu shockwave, dan *upgrade* senjata acak.
- [x] 46. **Hujan Meteor / Airstrike Acak**: Muncul lingkaran merah peringatan di tanah lalu meteor/roket jatuh beruntun dari langit menghajar musuh & memicu ledakan berantai tong merah.
- [x] 47. **Efek Mental (*Ragdoll Launch*) saat KO**: Musuh/Gank yang KO terpental muter ke udara dengan gravitasi, pantulan tanah, serta jejak asap/api sebelum menghilang.
- [x] 48. **Mode Kejar-Kejaran (*Boss Chase*)**: Hero berlari lintas map dari pojok ke pojok sambil terus menembak sementara Gank Motor & Boss Monster Raksasa mengejar dari belakang.
- [x] 49. **Preset Skin & Aura Hero Acak**: Tema warna/aura hero otomatis (Neon, Emas, Api, Bayangan, Cyber) lengkap dengan cincin aura & jejak partikel saat berlari.
- [x] 50. **Hook Ledakan Detik ke-0**: Begitu Mode Tempur / `1-Klik Short` dimulai, langsung terjadi ledakan pembuka & shockwave sinematik di depan hero agar detik pertama langsung menahan penonton.
- [x] 51. **Batch Generator 5 Shorts Sekaligus**: Satu tombol merekam 5 klip `9:16` berurutan secara otomatis dengan variasi zona, cuaca, skin/aura, mode (`FFA/Team/Boss/Chase`), dan senjata berbeda.


