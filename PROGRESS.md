# SnapSort Android progress

Baseline Android build attempted. Offline Gradle cache missing play-sdk-proto. Existing backend database and local API client edits preserved.
Recovery checkpoint. Schema v2, local DAO, categories, collections, native MediaStore module, OCR worker and trash helper present. Lifecycle and remaining repositories unfinished.
Scan and OCR checkpoint. Added permission-aware lifecycle, persisted cursors, retries, settings and local reset. Typecheck passed in working tree. Earlier Gradle log ended successfully, APK stale.
Duplicate and cleanup checkpoint. Cached SHA-256 and sampled pixel comparisons, exact-only cleanup, favorite protection, Android approval and trash history. TypeScript passed.
Search and UI checkpoint. No feature imports the REST client. FTS5/fallback, bulk tags and categories, corrections, rules, actions, analytics and review controls added. 7 Jest tests passed with host SQLite including 10k synthetic rows. Incremental Android builds succeeded before latest edits.

## Android 15 verification and refinements

An isolated Pixel 8 emulator with host graphics booted after software graphics failed. The standalone v2-schema APK ran in airplane mode with Wi-Fi disabled. Tested onboarding, permission denial, empty home, 2 selected photos, full access after restart (7 screenshots indexed and 1 camera control excluded), Latin OCR, search for GATE, category labels, favorite, folder creation, duplicate comparison and both Android trash results. Denial retained all 8 files. Approval affected only a synthetic receipt copy. Cold activity launches via am start -W measured 780 and 306 ms excluding splash and indexing.

Initial similarity scan mixed different text on similar layouts. Added 192 luminance tile comparisons and invalidated derived groups in migration 3. Added labeled tabs, preview selection, fullscreen gestures, image sharing, monthly insights, optional JobScheduler indexing with charging and battery constraints. Express now binds loopback only. ESLint and frontend and backend TypeScript passed. 9 Jest tests passed. In-memory host SQLite 10k insert/index took 600 ms, query 7 ms, last page 13 ms in one run. This excludes image work.

## Release candidate

Added API 23+ Keystore wrapping for the per-install MMKV key, migration of preferences and history, scoped backup exclusions, refreshed restricted-access views and a read-only legacy inventory tool. Verified its output, restricted permissions, no overwrite and unchanged synthetic input. Android lint excludes Glide NotificationTarget's unused notification code only.

Final one-worker Gradle run passed :app:assembleRelease, :app:assembleDebug, :app:test (no native unit test sources) and :app:lint (0 errors and 14 warnings). Frontend typecheck, ESLint and Jest 9/9 passed. Latest 10k host run measured 617 ms insertion with FTS indexing, 7 ms search, 14 ms final page. apksigner verified the release APK. The bundle contains assets/index.android.bundle, Hermes and ML Kit models. The merged manifest has no INTERNET or broad write permission.

APK at frontend/android/app/build/outputs/apk/release/app-release.apk, SHA-256 b0daedcccfc7a0fbfbf98d93e7d4f6f514f793d4fdc3ff720989c207add6bda3.
