# Panduan Live Streaming YouTube Kids — FLOW-ANIMATION di Linux Mint + OBS

Panduan praktis ini membantu menjalankan siaran **YouTube Live** atau **YouTube Shorts Live** dari **FLOW-ANIMATION** secara stabil, ringan, dan bebas suara notifikasi sistem di **Linux Mint**.

---

## 1. Persiapan di FLOW-ANIMATION
1. Klik tombol **Live** (atau tekan `L`) di bar atas.
2. Pilih salah satu **Preset Konten Anak**:
   - **Parade Warna-Warni** (edukasi nama kendaraan & warna)
   - **Aksi Tanjakan & Bola** (lompat ramp + peti/bola *auto-reset*)
   - **Kebun Traktor & Hewan** (suasana ladang santai)
   - **Pesawat & Balon Udara** (pantai & cincin udara)
3. Aktifkan fitur otomatis sesuai kebutuhan:
   - **Auto-Camera Director** (`10–14 dtk`)
   - **Rotasi Siang → Malam** (`15 menit`)
   - **Auto-Reset Peti & Cone** (`14 dtk`)
   - **Anti-Stuck & Auto-Respawn** (`ON`)
   - **Kartu Edukasi** (`Bilingual` / `Indonesia` / `English`)
4. Klik **Atur Musik**, tambahkan beberapa file `.mp3`/`.ogg`/`.wav` bebas hak cipta, aktifkan **Loop All**, **Auto-Ducking**, dan klik **Mode Musik Utama (85% Musik / 15% Mesin)**.
5. Atur **Kualitas** di kanan atas:
   - Laptop / PC standar → **Rendah / Sedang** (`30fps` adem & stabil)
   - PC GPU bagus → **Tinggi** (`60fps`)
6. Tekan **Mulai Mode Live (`L`)** agar layar 100% bersih tanpa UI editor.

---

## 2. Pengaturan OBS Studio di Linux Mint
### Install OBS (jika belum ada)
```bash
sudo apt update && sudo apt install obs-studio
```

### Resolusi & Rasio Siaran
- **YouTube Live Biasa (`16:9`):** Base & Output `1920x1080` (atau `1280x720` jika koneksi upload < 4 Mbps), **30 FPS**.
- **YouTube Shorts Live (`9:16`):** Base & Output `1080x1920`, **30 FPS**, lalu pilih rasio `9:16` di menu **Live** FLOW-ANIMATION.

### Menangkap Layar Bersih
1. Buka FLOW-ANIMATION di **mode Fullscreen (`F11`)** pada Chromium / Firefox / Electron AppImage.
2. Di OBS → **Sources** → `+` → **Window Capture (Xcomposite)** → pilih jendela FLOW-ANIMATION.
3. Klik kanan sumber → **Transform → Fit to screen**.

### Rekomendasi Encoder & Bitrate (Linux)
- **NVIDIA GPU:** `NVENC H.264`, CBR `4500 kbps` (1080p30) / `6000 kbps` (1080p60).
- **Intel / AMD GPU:** `FFmpeg VAAPI H.264`, CBR `4500 kbps` (1080p30).
- **CPU Only:** `x264`, preset `veryfast`, CBR `3500–4500 kbps`.
- **Keyframe Interval:** `2 s`.
- **Audio Bitrate:** `128 kbps` (48 kHz Stereo).

---

## 3. Memisahkan Audio Musik agar Notifikasi Tidak Bocor
Gunakan audio sink virtual di PipeWire / PulseAudio (default Linux Mint 21/22):
```bash
pactl load-module module-null-sink sink_name=TerraDriveLive sink_properties=device.description=TerraDriveLive
```
1. Buka **Sound Settings → Applications** (atau `pavucontrol`).
2. Arahkan output **FLOW-ANIMATION / Browser** ke **`TerraDriveLive`**.
3. Di OBS → **Audio Mixer** → tambahkan **Audio Output Capture** dengan device **`TerraDriveLive`**.
4. Matikan (mute) `Desktop Audio` bawaan OBS supaya bunyi notifikasi WhatsApp/sistem tidak masuk siaran!

---

## 4. Pintasan Cepat Operator Saat Live
- `L` → Masuk / keluar **Mode Live (OBS Clean Feed)**
- `O` → Buka panel operator tanpa mengganggu kamera
- `1` / `2` / `3` / `4` → Ganti preset anak secara instan
- **Thumbnail 1080p** → Simpan PNG bersih `1920x1080` langsung dari panel **Live**

---

## 5. Checklist Kepatuhan YouTube Kids
- [ ] Semua musik latar berasal dari **YouTube Audio Library**, buatan sendiri, atau berlisensi komersial resmi.
- [ ] Semua model 3D kustom yang diimpor aman dipakai untuk live/monetisasi.
- [ ] Di **YouTube Studio**, atur audiens dengan jujur (**Ya, video ini dibuat untuk anak-anak / Made for Kids**).
- [ ] Cek suara lembut di ponsel/headphone sebelum publikasi (hindari suara kaget keras & kedipan cepat).
