# SnapSort AI

**[Standalone Android installation, migration and testing](STANDALONE.md)**

The current Android build runs offline using MediaStore, SQLite and bundled ML Kit models. Install `frontend/android/app/build/outputs/apk/release/app-release.apk` for testing. The release app does not need the development server.

<details>
<summary>Legacy client/server architecture and API reference, retained for migration</summary>


**SnapSort AI** is a React Native mobile app with a Node.js/Express + SQLite backend that helps you organize, search, deduplicate, and clean up screenshots from your device gallery.

It scans screenshots from the device photo library, runs **on-device OCR** (Google ML Kit), classifies each screenshot into one of **11 categories** using keyword and regex heuristics, detects **duplicate screenshots**, organizes them into **collections**, provides **intent-aware search**, and surfaces **storage analytics and cleanup recommendations**.

---

## Table of Contents

- [Architecture & End-to-End Flow](#architecture--end-to-end-flow)
- [Repository Structure](#repository-structure)
- [Tech Stack](#tech-stack)
- [App Navigation & Screens](#app-navigation--screens)
- [Features in Detail](#features-in-detail)
  - [1. Gallery Scanner](#1-gallery-scanner)
  - [2. On-Device OCR](#2-on-device-ocr)
  - [3. Smart Categorization](#3-smart-categorization)
  - [4. Duplicate Detection](#4-duplicate-detection)
  - [5. Collections](#5-collections)
  - [6. Search](#6-search)
  - [7. Cleanup & Storage Analytics](#7-cleanup--storage-analytics)
  - [8. Onboarding & Settings](#8-onboarding--settings)
- [Backend REST API Reference](#backend-rest-api-reference)
- [Database Schema](#database-schema)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [1. Run the Backend](#1-run-the-backend)
  - [2. Run the Frontend](#2-run-the-frontend)
  - [3. Launch on a Physical Android Phone (USB)](#3-launch-on-a-physical-android-phone-usb)
  - [4. Launch on an Android Emulator](#4-launch-on-an-android-emulator)
- [Useful Scripts](#useful-scripts)
- [Known Limitations & Notes](#known-limitations--notes)

---

## Architecture & End-to-End Flow

```mermaid
flowchart TD
    A["Device Gallery (CameraRoll)"] -->|"Filter screenshot filenames"| B["Scanner Module"]
    B -->|"POST /api/screenshots"| C["Express Backend + SQLite (snapsort.db)"]
    B -->|"Image URI"| D["On-Device OCR (Google ML Kit)"]
    D -->|"PUT /api/screenshots/:id (ocrText)"| C
    D -->|"Extracted text"| E["Categorization Engine (Keywords + Regex)"]
    E -->|"PUT /api/screenshots/:id (categoryId)"| C
    B -->|"Image URI"| F["Duplicate Detector (Resize + RNFS Content Hash)"]
    F -->|"PUT /api/screenshots/:id (hash, isDuplicate, duplicateGroupId)"| C
    C --> G["Home / Gallery / Collections / Search / Cleanup / Analytics UI"]
```

### How Data Moves Through the App

1. **Startup:** `frontend/src/app/App.tsx` initializes local SQLite (`react-native-quick-sqlite`), sets up `GestureHandlerRootView`, TanStack Query (`QueryClientProvider`), and `ThemeProvider`, then renders `RootNavigator`.
2. **First Launch:** Shows `SplashScreen` → `OnboardingScreen` until `settings.onboardingComplete` is persisted in MMKV.
3. **Scanning:** `ScannerRepositoryImpl` reads photos in batches via `@react-native-camera-roll/camera-roll`, filters for screenshot-like filenames (`screenshot`, `screen shot`, `screen_shot`, `capture`, `img_`, `screen-`, `snap`), checks existence via `GET /api/screenshots/exists`, and saves new metadata to the backend.
4. **OCR Processing:** `OCRProcessor` queues screenshots in batches (`QUEUE_BATCH_SIZE: 10`, `MAX_CONCURRENT: 2`, `MAX_RETRIES: 3`), extracts text on-device with `@react-native-ml-kit/text-recognition`, and persists extracted text to the backend via `PUT /api/screenshots/:id`.
5. **Categorization:** `CategorizationEngine` analyzes the extracted OCR text against category keywords and regex rules to assign the best-matching category (falling back to `uncategorized` when confidence is below `0.1`).
6. **Duplicate Detection:** `DuplicateRepositoryImpl` resizes images with `react-native-image-resizer`, reads the resized file's base64 bytes via `react-native-fs`, computes 256-bit average and difference content hashes, compares pairs using weighted Hamming distance (40% average / 60% difference), and groups matches above the similarity threshold (`0.9`).
7. **Organization & Cleanup:** Users browse by category or custom collection, search with natural-language prefixes and filters, inspect storage analytics, and delete duplicates, old screenshots (`> 90 days`), or large files (`> 5 MB`).

---

## Repository Structure

```text
snapsort/
├── backend/                          # Node.js + Express + TypeScript REST API
│   ├── snapsort.db                   # SQLite database file (created/seeded on startup)
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── app.ts                    # Express app, middleware, route registration
│       ├── server.ts                 # Entry point & DB initialization
│       ├── config/index.ts           # Environment config (PORT, NODE_ENV, DATABASE_PATH)
│       ├── database/index.ts         # SQLite schema setup & default seeds
│       ├── middleware/               # auth (placeholder), error, logger
│       └── modules/
│           ├── analytics/            # GET /api/analytics/stats
│           ├── categories/           # GET /api/categories, /:id
│           ├── collections/          # CRUD + collection item membership
│           ├── screenshots/          # CRUD, count, exists, favorite/archive toggles
│           └── search/               # GET /api/search with filters & scoring
│
└── frontend/                         # React Native 0.73.4 + TypeScript app
    ├── index.js
    ├── package.json
    ├── android/                      # Android native Gradle project
    └── src/
        ├── app/
        │   ├── App.tsx               # Root component & providers
        │   └── navigation/           # RootNavigator, MainTabNavigator, route types
        ├── core/
        │   ├── api/client.ts         # Fetch-based REST client (API_BASE_URL)
        │   ├── constants/index.ts    # Categories, thresholds, layout, search, OCR config
        │   ├── database/             # Local QuickSQLite provider & FTS5 migrations
        │   ├── di/container.ts       # Lightweight DI service locator
        │   ├── hooks/                # Shared hooks
        │   ├── storage/              # MMKV wrapper (settings, search history, scan state)
        │   ├── theme/                # Colors, typography, spacing, shadows, ThemeProvider
        │   ├── types/index.ts        # Shared TypeScript domain types
        │   └── utils/index.ts        # UUID, formatting, Hamming distance, filename matcher
        ├── features/
        │   ├── analytics/            # Storage & OCR statistics view
        │   ├── categorization/       # Keyword/regex classifier, category grid & detail
        │   ├── cleanup/              # Storage analyzer & deletion recommendations
        │   ├── collections/          # Custom folders, Favorites, Archived
        │   ├── duplicates/           # Hashing, similarity scoring, side-by-side compare
        │   ├── home/                 # Dashboard overview
        │   ├── ocr/                  # ML Kit text recognition & retry queue
        │   ├── onboarding/           # Splash & onboarding flow
        │   ├── scanner/              # CameraRoll scanner, gallery grid, detail screen
        │   ├── search/               # Intent parser, recent searches, search results
        │   └── settings/             # App preferences (MMKV-backed Zustand store)
        └── shared/components/        # Reusable UI (GlassCard, SurfaceCard, BottomSheet, etc.)
```

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Mobile App** | React Native `0.73.4`, React `18.2.0`, TypeScript `5.3.3` |
| **Navigation** | `@react-navigation/native`, `native-stack`, `bottom-tabs`, `material-top-tabs` |
| **State & Data** | Zustand `4.5`, TanStack React Query `5`, MMKV (`react-native-mmkv`), QuickSQLite (`react-native-quick-sqlite`) |
| **UI & Animation** | `react-native-reanimated`, `react-native-gesture-handler`, `@shopify/flash-list`, `react-native-svg`, `react-native-linear-gradient`, `react-native-fast-image`, `@react-native-community/blur` |
| **Device & ML** | `@react-native-camera-roll/camera-roll`, `@react-native-ml-kit/text-recognition`, `react-native-image-resizer`, `react-native-fs`, `react-native-permissions`, `react-native-vision-camera` |
| **Backend** | Node.js `>=18`, Express `4.18`, TypeScript `5.3`, SQLite (`sqlite` + `sqlite3`), `helmet`, `cors`, `morgan`, `dotenv` |

---

## App Navigation & Screens

### Bottom Tabs (`MainTabNavigator`)

| Tab | Screen(s) | Description |
| --- | --- | --- |
| **Home** | `HomeScreen` | Dashboard summary & quick entry points |
| **Gallery** | `ScannerScreen` | Scan device screenshots and browse the gallery |
| **Collections** | Top tabs: `Folders` (`CollectionsScreen`) & `Categories` (`CategoryScreen`) | User collections (`Favorites`, `Archived`, custom) and auto-classified categories |
| **Cleanup** | Top tabs: `Overview` (`CleanupScreen`) & `Duplicates` (`DuplicatesScreen`) | Storage breakdown, cleanup recommendations, and duplicate groups |
| **Settings** | `SettingsScreen` | Theme, preferences, and app configuration |

### Stack Detail Screens (`RootNavigator`)

- `Search` — Search screenshots by OCR text, filename, and inferred category
- `Analytics` — Detailed storage, OCR, duplicate, and category distribution stats
- `CategoryDetail` — Screenshots belonging to a selected category
- `CollectionDetail` — Screenshots inside a selected collection
- `DuplicateCompare` — Side-by-side comparison to pick which screenshot to keep
- `ScreenshotDetail` — Full screenshot view with metadata, OCR text, and actions

---

## Features in Detail

### 1. Gallery Scanner
- Uses `CameraRoll.getPhotos()` in batches of `50` (`SCANNER.BATCH_SIZE`).
- Matches screenshots by filename patterns: `screenshot`, `screen shot`, `screen_shot`, `capture`, `img_`, `screen-`, `snap`.
- Checks `GET /api/screenshots/exists?uri=...` to avoid importing duplicates.
- Supports pagination, favorite toggling, archiving, updating, and deletion.

### 2. On-Device OCR
- Dynamically imports `@react-native-ml-kit/text-recognition` so startup stays lightweight.
- Extracts full text, blocks, lines, bounding boxes, and average confidence.
- Queue configuration (`OCR` constants): batch size `10`, max concurrency `2`, max retries `3`, retry delay `1000ms` (multiplied by retry count), min confidence `0.3`.
- Saves extracted text to the backend via `PUT /api/screenshots/:id`.

### 3. Smart Categorization
Classifies OCR text using weighted keyword matching (longer keywords score higher) plus regex heuristics. Default seeded categories:

| ID | Category | Slug | Key Heuristics / Examples |
| --- | --- | --- | --- |
| `cat_notes` | Notes | `notes` | `note`, `memo`, `reminder`, `todo`, `list` |
| `cat_receipts` | Receipts | `receipts` | Currency symbols (`$`, `₹`, `€`, `£` + amount), `total`, `subtotal`, `tax`, `payment`, `invoice` |
| `cat_study` | Study Material | `study_material` | `lecture`, `study`, `exam`, `quiz`, `homework`, `formula` |
| `cat_shopping` | Shopping | `shopping` | `amazon`, `flipkart`, `cart`, `price`, `discount`, `offer`, `delivery` |
| `cat_otp` | OTP Screenshots | `otp` | 4–8 digit codes near `otp`, `verification`, `code`, `verify`, `2fa` |
| `cat_tickets` | Tickets | `tickets` | `PNR`, `booking id`, `confirmation`, `seat no`, `flight`, `train`, `boarding` |
| `cat_memes` | Memes | `memes` | `meme`, `funny`, `lol`, `lmao`, `joke`, `humor` |
| `cat_docs` | Documents | `documents` | `certificate`, `license`, `passport`, `aadhaar`, `pan card`, `pdf`, `report` |
| `cat_code` | Code Snippets | `code_snippets` | `function`, `const`, `let`, `var`, `import`, `class`, `def`, `=>`, `console`, `git` |
| `cat_social` | Social Media | `social_media` | `instagram`, `twitter`, `whatsapp`, `telegram`, `youtube`, `reddit`, `linkedin`, `chat` |
| `cat_uncat` | Uncategorized | `uncategorized` | Fallback when confidence `< 0.1` or no OCR text |

### 4. Duplicate Detection
- Resizes each unhashed screenshot to `(hashSize + 1) × hashSize` (`hashSize = 16`, JPEG quality `10`) using `react-native-image-resizer`.
- Reads the resized file's base64 bytes with `react-native-fs` and cleans up the temp file in a `finally` block.
- Generates two 256-bit (64 hex character) fingerprints over evenly sampled content buckets:
  - **Average hash** (bucket > mean)
  - **Difference hash** (bucket[i] > bucket[i + 1])
- Scores similarity with Hamming distance: `0.4 × avgSimilarity + 0.6 × diffSimilarity`.
- Groups screenshots with similarity `>= 0.9` (`DUPLICATES.SIMILARITY_THRESHOLD`).
- Resolving a group deletes non-selected screenshots and clears `isDuplicate` / `duplicateGroupId` on the kept screenshot.

### 5. Collections
- Default seeded collections: **Favorites** (`col_favorites`) and **Archived** (`col_archived`).
- Supports creating, renaming, deleting custom collections (`type: 'user'`), and adding/removing screenshots.

### 6. Search
- `SearchEngine.parseQuery()` strips natural-language prefixes (`find`, `show`, `search`, `get`, `look for`, `display`, `list`) and detects category intent from category names/keywords.
- Sends `q`, `category`, `isFavorite`, and `limit` to `GET /api/search`.
- Backend ranks filename matches (`2.0`) above OCR text matches (`1.0`), returns `matchedCategory`, and limits results (default `50`, max `200`).
- Recent searches (up to `20`) are stored locally in MMKV.
- Generates highlight ranges for matched query terms in OCR text.

### 7. Cleanup & Storage Analytics
Combines `GET /api/analytics/stats` with screenshot metadata to surface non-favorite cleanup recommendations:
- **Duplicates:** Flagged duplicate screenshots (up to 100 per batch)
- **Old screenshots:** Older than `90` days (`CLEANUP.OLD_SCREENSHOT_DAYS`, up to 100 per batch)
- **Large files:** Larger than `5 MB` (`CLEANUP.LARGE_FILE_BYTES`, sorted largest-first, up to 50 per batch)

### 8. Onboarding & Settings
- Splash screen + onboarding flow gated by `settings.onboardingComplete`.
- Preferences and search history persisted in MMKV (`react-native-mmkv`).

---

## Backend REST API Reference

Base URL: `http://localhost:3000/api` (plus `GET /health` at root).

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/health` | Health check (`{ status: "OK", timestamp }`) |
| `GET` | `/api/screenshots` | List screenshots. Query params: `categoryId`, `isFavorite`, `isArchived`, `isDuplicate`, `page`, `limit`. Returns `{ success, data, meta: { total } }`. |
| `GET` | `/api/screenshots/count` | Get screenshot count matching optional filter params (`categoryId`, `isFavorite`, `isArchived`, `isDuplicate`). |
| `GET` | `/api/screenshots/exists` | Check if a URI already exists (`?uri=...`). |
| `GET` | `/api/screenshots/:id` | Get a single screenshot with its OCR text. |
| `POST` | `/api/screenshots` | Create a screenshot (and optional `ocrText`). |
| `PUT` | `/api/screenshots/:id` | Update screenshot fields and/or upsert/delete `ocrText`. |
| `DELETE` | `/api/screenshots/:id` | Delete a screenshot (cascades to OCR results & collection items). |
| `POST` | `/api/screenshots/:id/toggle-favorite` | Toggle `is_favorite`. |
| `POST` | `/api/screenshots/:id/toggle-archive` | Toggle `is_archived`. |
| `GET` | `/api/categories` | List all categories with `screenshotCount`. |
| `GET` | `/api/categories/:id` | Get a single category with `screenshotCount`. |
| `GET` | `/api/collections` | List all collections. |
| `GET` | `/api/collections/:id` | Get a single collection. |
| `POST` | `/api/collections` | Create a collection (`name`, `type`, `icon`). |
| `PUT` | `/api/collections/:id` | Update a collection. |
| `DELETE` | `/api/collections/:id` | Delete a collection. |
| `POST` | `/api/collections/:id/items` | Add `screenshotIds` to a collection. |
| `DELETE` | `/api/collections/:id/items` | Remove `screenshotIds` from a collection. |
| `GET` | `/api/collections/:id/screenshots` | Get paginated screenshots in a collection (`page`, `pageSize`). |
| `GET` | `/api/search` | Search screenshots. Query params: `q`, `category` (slug or ID), `isFavorite`, `limit` (max `200`). |
| `GET` | `/api/analytics/stats` | Returns `totalScreenshots`, `totalSizeBytes`, `duplicateCount`, `duplicateSizeBytes`, `ocrProcessedCount`, `ocrPendingCount`, and `categoryDistribution`. |

---

## Database Schema

### Backend SQLite (`backend/snapsort.db`)

- **`categories`** — `id`, `name`, `slug` (unique), `icon`, `color`, `is_system`, `created_at`
- **`screenshots`** — `id`, `uri`, `filename`, `width`, `height`, `size_bytes`, `created_at`, `modified_at`, `hash`, `category_id` (FK → `categories`), `is_favorite`, `is_archived`, `is_duplicate`, `duplicate_group_id`, `thumbnail_uri`
- **`ocr_results`** — `id`, `screenshot_id` (unique FK → `screenshots`, cascade delete), `extracted_text`, `processed_at`, `confidence`, `language`, `blocks_json`
- **`collections`** — `id`, `name`, `type` (`user` | `favorites` | `archived`), `icon`, `cover_image_uri`, `created_at`, `updated_at`
- **`collection_items`** — `id`, `collection_id` (FK), `screenshot_id` (FK), `added_at` (`UNIQUE(collection_id, screenshot_id)`)
- **`duplicate_groups`** — `id`, `representative_id`, `similarity_score`, `created_at`

### Frontend Local SQLite (`react-native-quick-sqlite`)

`frontend/src/core/database/DatabaseProvider.ts` also initializes a local WAL-mode SQLite schema with the tables above plus `ocr_fts` (FTS5 virtual table with insert/update/delete sync triggers), `image_hashes`, `tags`, `screenshot_tags`, and performance indexes.

---

## Getting Started

### Prerequisites

- **Node.js** `>= 18`
- **JDK 17** and **Android SDK** (for building/running Android)
- **adb** on your `PATH` (for physical devices or emulators)

### 1. Run the Backend

```bash
cd backend
npm install
npm run dev
```

The API starts on `http://localhost:3000` (configurable via `PORT`, `NODE_ENV`, and `DATABASE_PATH` environment variables).

### 2. Run the Frontend

In a second terminal:

```bash
cd frontend
npm install
npm start
```

### 3. Launch on a Physical Android Phone (USB)

1. Enable **Developer options** and **USB debugging** on your phone.
2. Connect via USB and tap **Allow** on the debugging prompt.
3. Verify detection and forward both Metro (`8081`) and backend (`3000`) ports:
   ```bash
   adb devices
   adb reverse tcp:8081 tcp:8081
   adb reverse tcp:3000 tcp:3000
   ```
4. Ensure `API_BASE_URL` in `frontend/src/core/api/client.ts` is set to:
   ```ts
   export const API_BASE_URL = 'http://localhost:3000/api';
   ```
   *(Or use your computer's LAN IP if running wirelessly on the same Wi-Fi network.)*
5. Build and install the app:
   ```bash
   cd frontend
   npm run android
   ```
   If the APK is already built and you need to reinstall:
   ```bash
   adb install -r frontend/android/app/build/outputs/apk/debug/app-debug.apk
   ```
   > **Xiaomi / POCO (MIUI / HyperOS) tip:** If installation fails with `INSTALL_FAILED_USER_RESTRICTED`, enable **Install via USB** under `Settings → Additional settings → Developer options`, keep the screen unlocked, and tap **Install** when prompted.

### 4. Launch on an Android Emulator

Set `API_BASE_URL` in `frontend/src/core/api/client.ts` to `'http://10.0.2.2:3000/api'` (the Android emulator's alias for host `localhost`), start your emulator, and run:

```bash
cd frontend
npm run android
```

---

## Useful Scripts

### Backend (`backend/`)
- `npm run dev` — Run with `ts-node-dev` hot reload
- `npm run build` — Compile TypeScript to `dist/`
- `npm start` — Run compiled server (`node dist/server.js`)

### Frontend (`frontend/`)
- `npm start` — Start Metro bundler
- `npm run android` — Build and launch Android debug app
- `npm run typecheck` — TypeScript check (`tsc --noEmit`)
- `npm run lint` — ESLint across `.ts` and `.tsx`
- `npm test` — Run Jest tests
- `npm run clean` — Clean Android Gradle build
- `npm run reset-cache` — Start Metro with `--reset-cache`

---

## Known Limitations & Notes

- **Authentication:** `backend/src/middleware/auth.ts` is currently a dev pass-through (`next()`). Do not expose the backend publicly without adding authentication.
- **Dual storage layer:** The frontend initializes a local QuickSQLite database (including FTS5) on startup and keeps `ScreenshotDAO`, while feature repositories currently read/write via the REST API (`apiClient`).
- **Search backend:** `/api/search` currently uses SQL `LIKE` matching rather than FTS5.
- **Duplicate hashing:** `PerceptualHasher` computes hashes from the resized JPEG file's base64 byte buckets via `react-native-fs` rather than decoded grayscale pixel arrays.
- **Batch endpoints:** Some frontend modules (`ocr`, `duplicates`, `cleanup`) fetch screenshot lists and issue per-item `PUT`/`DELETE` requests rather than calling bulk endpoints.
- **Java 21 warning:** On Linux setups where `/usr/lib/jvm/java-21-openjdk` lacks a `java` binary, Gradle prints a harmless notice and uses JDK 17.

</details>
