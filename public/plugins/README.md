# Folder Drop-In Plugin (`public/plugins/`)

Taruh file mentah langsung ke folder berikut lalu jalankan `npm run plugins:sync` (atau otomatis saat `npm run dev` / `npm run build`):

- **`public/plugins/objects/`** — File model 3D **`.glb`, `.gltf`, `.obj`, `.fbx`, atau `.zip`** (paket pluggable dengan `manifest.json`).
- **`public/plugins/maps/`** — File peta **`.json`** hasil *Export Backup* dari tab `BACKUP`.

Indeks statis otomatis dibuat di **`public/plugins/index.json`**, sehingga tetap **100% kompatibel** dengan hosting statis seperti **Cloudflare Pages** tanpa server backend.

> Untuk objek/map TypeScript prosedural (1 objek = 1 file, 1 map = 1 file), cukup *copy-paste* file `.ts` ke **`src/objects/`** atau **`src/maps/`**.
