# NODUS Mobile (`nodus_mobile`)

Aplikasi mobile **NODUS** berbasis **React Native** dan **Expo** untuk pemantauan, pelacakan (*tracking*), dan visualisasi rute pendakian gunung secara *real-time* maupun historis dari perangkat IoT NODUS.

---

## Daftar Isi

- [Arsitektur Aplikasi](#arsitektur-aplikasi)
- [Alur Data & Komunikasi](#alur-data--komunikasi)
- [Tech Stack & Framework](#tech-stack--framework)
- [Struktur Direktori](#struktur-direktori)
- [Penjelasan Modul & Layar](#penjelasan-modul--layar)
- [Daftar Dependensi Utama](#daftar-dependensi-utama)
- [Konfigurasi & Tooling](#konfigurasi--tooling)
- [Cara Menjalankan Proyek](#cara-menjalankan-proyek)

---

## Arsitektur Aplikasi

Aplikasi ini menggunakan arsitektur **client-side mobile** berbasis **Expo (React Native)** dengan pola **Component-Based Architecture** dan **Stack Navigation**:

```text
+-------------------------------------------------------------------+
|                         NODUS Mobile App                          |
|                    (App.js / Expo Entry Point)                    |
+-------------------------------------------------------------------+
|  Navigation Layer (@react-navigation/native-stack)                |
|   ├── Home (HomeScreen.js)                                        |
|   └── MountainTrail (MountainTrailScreen.js)                      |
|   └── [Opsional/Legacy] DashboardScreen.js (MQTT Live Tracking)   |
+-------------------------------------------------------------------+
|  UI & Visualization Layer                                         |
|   ├── react-native-maps (Satellite Map, Marker, Polyline)         |
|   ├── react-native-svg (Trend Chart & Custom Vector Icons)        |
|   ├── expo-blur (Glassmorphism Overlays & Modals)                 |
|   └── Animated & PanResponder (Bottom Sheet & Timeline Scrubber)  |
+-------------------------------------------------------------------+
|  Data & Local Fallback Layer                                      |
|   ├── src/data/mountain_trails.js (Jalur Basecamp & Puncak)       |
|   └── src/data/prau_trail.js (Dataset Histori Fallback Prau)      |
+---------------------------------+---------------------------------+
                                  |
          +-----------------------+-----------------------+
          v                                               v
+------------------------+                     +------------------------+
|   Backend REST API     |                     |   HiveMQ Cloud Broker  |
|   (PostgreSQL + API)   |                     |   (MQTT over WSS:8884) |
|  http://38.103.170.74  |                     |  Topic: nodus/tracking |
+------------------------+                     +------------------------+
```

### Karakteristik Arsitektur
1. **Navigasi Native Stack**: `App.js` membungkus aplikasi dengan `NavigationContainer` dan `createNativeStackNavigator` (`headerShown: false`, transisi `slide_from_right`).
2. **Offline-Resilient Fallback**: Jika API backend tidak dapat dijangkau, aplikasi tetap dapat menampilkan daftar gunung default (`INITIAL_MOUNTAINS`), jalur pendakian resmi (`MOUNTAIN_TRAILS`), dan histori koordinat Gunung Prau (`PRAU_REAL_TRAIL`).
3. **Dual Connectivity Model**:
   - **REST API** (`fetch`) untuk mengambil daftar gunung, perangkat aktif per gunung, posisi terakhir, serta histori jejak (*tracking history*) dari database PostgreSQL backend.
   - **MQTT over WebSocket (`paho-mqtt`)** untuk menerima aliran koordinat telemetri perangkat secara *real-time* (diimplementasikan pada `DashboardScreen.js`).

---

## Alur Data & Komunikasi

### 1. REST API Backend
Endpoint utama berada di `http://38.103.170.74:5000/api`:

| Endpoint | Digunakan Di | Fungsi |
| :--- | :--- | :--- |
| `GET /api/mountains` | `HomeScreen.js` | Mengambil daftar gunung, kondisi cuaca, suhu, dan jumlah node aktif (`active_nodus`). |
| `GET /api/devices?mountain_id=<id>` | `MountainTrailScreen.js` | Mengambil daftar perangkat/node NODUS yang terdaftar pada gunung tertentu. |
| `GET /api/tracking/<deviceId>` | `DashboardScreen.js` | Mengambil koordinat posisi terakhir perangkat (`last_lat`, `last_lng`, `last_alt`). |
| `GET /api/tracking/<deviceId>/history?limit=100\|300` | `MountainTrailScreen.js`, `DashboardScreen.js` | Mengambil riwayat titik koordinat, elevasi, dan *timestamp* perjalanan perangkat. |

### 2. Real-time IoT Telemetry (MQTT over WSS)
Pada `src/screens/DashboardScreen.js`:
- **Library**: `paho-mqtt` (`Client`) dengan polyfill `global.localStorage` agar kompatibel dengan runtime React Native.
- **Broker**: HiveMQ Cloud (`b639948b5012452ea0da4f2c97fd31f9.s1.eu.hivemq.cloud`, port `8884`, path `/mqtt`, `useSSL: true`).
- **Topic**: `nodus/tracking/<deviceId>`.
- **Payload**: JSON berisi `id`, `lat`, `lng`, dan `alt` yang langsung memperbarui posisi marker serta menambah titik `Polyline` (dibatasi maksimal 200 titik terakhir).

---

## Tech Stack & Framework

| Kategori | Teknologi / Library | Versi |
| :--- | :--- | :--- |
| **Core Framework** | Expo SDK | `~58.1.4` |
| **UI Runtime** | React Native | `0.88.2` |
| **Library UI** | React | `19.3.0` |
| **Compiler** | React Compiler (`experiments.reactCompiler`) | Aktif di `app.json` |
| **Navigasi** | React Navigation (Native & Native Stack) | `^7.1.8` / `^7.18.10` |
| **Peta & Geospasial** | `react-native-maps` | `1.29.11` |
| **Grafik Vektor** | `react-native-svg` | `15.16.0` |
| **IoT Messaging** | `paho-mqtt` | `^1.1.0` |
| **Tipografi** | `@expo-google-fonts/geist` & `@expo-google-fonts/geist-mono` | `^0.4.2` / `^0.4.3` |
| **Ikon** | `@expo/vector-icons` & `expo-symbols` | `^15.0.3` / `~58.0.5` |
| **Animasi & Gestur** | `react-native-reanimated`, `react-native-gesture-handler`, `react-native-worklets` | `4.7.1` / `~3.3.0` / `0.13.3` |
| **Linter & Type Check** | ESLint (`eslint-config-expo`), TypeScript | `^9.25.0` / `~6.0.3` |

---

## Struktur Direktori

```text
nodus_mobile/
├── App.js                          # Root app, loader font Geist/GeistMono, & Stack Navigator
├── app.json                        # Konfigurasi Expo (ikon, splash screen, orientasi, plugins)
├── package.json                    # Dependensi dan skrip NPM/Expo
├── tsconfig.json                   # Konfigurasi TypeScript (strict mode & path alias @/*)
├── eslint.config.js                # Konfigurasi ESLint menggunakan eslint-config-expo/flat
├── assets/                         # Aset gambar ikon, splash screen, dan favicon
├── src/
│   ├── components/
│   │   └── DataCard.js             # Komponen kartu metrik telemetri (judul, nilai, subjudul)
│   ├── data/
│   │   ├── mountain_trails.js      # Data koordinat puncak, basecamp, dan jalur pendakian gunung
│   │   └── prau_trail.js           # Dataset riwayat GPS Gunung Prau (fallback offline)
│   └── screens/
│       ├── HomeScreen.js           # Layar beranda: grafik trend pendaki, berita, & daftar gunung
│       ├── MountainTrailScreen.js  # Layar peta gunung, marker node, pencarian, & timeline slider
│       └── DashboardScreen.js      # Layar dashboard tracking real-time berbasis MQTT (paho-mqtt)
├── components/                     # Komponen UI bawaan template Expo (themed, collapsible, icon)
├── constants/                      # Konstanta tema warna & tipografi (theme.ts)
├── hooks/                          # Hook deteksi color scheme & theme color
├── scripts/
│   └── reset-project.js            # Skrip utilitas reset template Expo
└── app-example/                    # Direktori referensi template awal create-expo-app
```

---

## Penjelasan Modul & Layar

### 1. `App.js`
- Memuat seluruh variasi bobot font **Geist** (`300Light`–`900Black`) dan **Geist Mono** (`400Regular`–`700Bold`) menggunakan `useFonts`.
- Menyetel `StatusBar` transparan dengan gaya `light-content`.
- Menginisialisasi `Stack.Navigator` dengan layar `Home` dan `MountainTrail` (`gestureEnabled: false` pada `MountainTrail` agar gestur menggeser *timeline slider* tidak memicu *swipe-back* navigasi).

### 2. `src/screens/HomeScreen.js`
- **Trend Pendaki**: Grafik area SVG (`react-native-svg`) dengan gradasi warna oranye (`#FF6B00`) dan pemilih rentang waktu (`7 Hari`, `30 Hari`, `60 Hari`, `1 Tahun`).
- **Banner & Modal Berita**: Kartu informasi seputar kondisi gunung dan pendakian.
- **Ekspedisi Aktif**: Daftar kartu gunung (Prau, Rinjani, Merbabu, Semeru) dengan status cuaca, suhu, jumlah node aktif, *pull-to-refresh* (`RefreshControl`), dan filter pencarian yang responsif terhadap ketinggian keyboard.

### 3. `src/screens/MountainTrailScreen.js`
- **Peta Satelit Interaktif**: Menggunakan `MapView` (`mapType="satellite"`) yang menampilkan jalur resmi tiap basecamp (`MOUNTAIN_TRAILS`), penanda puncak, serta marker perangkat NODUS.
- **Beacon Animasi (`SignalTransmitterBeacon`)**: Efek gelombang sinyal konsentris pada marker perangkat aktif.
- **Pencarian Node**: Input pencarian perangkat berdasarkan `id`, `code`, atau `name`.
- **Bottom Sheet Telemetri**: Panel geser (`PanResponder` + `Animated.spring`) yang menampilkan detail koordinat (`Lat`/`Lng`), elevasi (`mdpl`), baterai, dan status node.
- **Timeline Scrubber (`TimelineSlider`)**: Slider interaktif untuk memutar ulang riwayat perjalanan pendaki berdasarkan timestamp (`WIB`), lengkap dengan animasi penggambaran jalur progresif berdurasi 2 detik (`animateTrailCreation`).

### 4. `src/screens/DashboardScreen.js`
- Layar pelacakan khusus untuk satu `deviceId` yang menggabungkan fetch histori awal dari REST API dengan pembaruan lokasi *real-time* melalui **MQTT WebSocket** (`paho-mqtt`), dilengkapi tombol toggle visibilitas jejak (`Polyline`) dan komponen `DataCard`.

---

## Daftar Dependensi Utama

### Expo Modules
- `expo-blur` — Efek blur latar belakang pada komponen mengambang dan modal.
- `expo-constants` — Akses konstanta sistem dan konfigurasi aplikasi Expo.
- `expo-font` — Pemuatan font kustom secara asinkron.
- `expo-haptics` — Umpan balik getar (*haptic feedback*).
- `expo-image` — Komponen gambar teroptimasi.
- `expo-linking` — Penanganan *deep linking* dengan skema `nodusmobile`.
- `expo-splash-screen` — Kontrol tampilan splash screen saat inisialisasi aplikasi.
- `expo-status-bar` & `expo-system-ui` — Pengaturan status bar dan tema UI sistem.
- `expo-web-browser` — Membuka tautan eksternal melalui in-app browser.

### Navigasi & Native Primitives
- `@react-navigation/native`, `@react-navigation/native-stack`, `@react-navigation/bottom-tabs`, `@react-navigation/elements`
- `react-native-screens`, `react-native-safe-area-context`
- `react-native-gesture-handler`, `react-native-reanimated`, `react-native-worklets`
- `react-native-web` & `react-dom` (dukungan target web)

---

## Konfigurasi & Tooling

- **`app.json`**:
  - Skema URL: `nodusmobile`
  - Orientasi terkunci ke `portrait`
  - Dukungan `userInterfaceStyle: "automatic"`
  - Konfigurasi adaptive icon Android, tablet support iOS, dan output web statis (`"output": "static"`).
- **`tsconfig.json`**:
  - Mewarisi `expo/tsconfig.base` dengan `"strict": true` dan path alias `@/*`.
- **`eslint.config.js`**:
  - Menggunakan flat config dari `eslint-config-expo/flat` dan mengabaikan folder `dist/*`.

---

## Cara Menjalankan Proyek

1. **Instalasi dependensi**:
   ```bash
   npm install
   ```

2. **Jalankan server pengembangan Expo**:
   ```bash
   npx expo start
   ```

3. **Jalankan pada platform spesifik**:
   ```bash
   npm run android   # Menjalankan di emulator/perangkat Android
   npm run ios       # Menjalankan di simulator iOS
   npm run web       # Menjalankan versi Web
   ```

4. **Jalankan pemeriksaan linter**:
   ```bash
   npm run lint
   ```
