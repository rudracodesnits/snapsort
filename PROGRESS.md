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

Earlier candidate superseded by the final artifact below.

## Emulator regression and durable writes

Reinstalled the schema-v3 candidate over the earlier standalone APK. Verified no active default network, airplane mode and no ADB reverse mappings. Six indexed screenshots survived upgrade after one approved synthetic trash operation. Added a new synthetic copy. On the seven screenshots, the revised matcher returned one exact pair and one resized/recompressed pair, with zero false positive and zero missed pairs on this small fixture. The camera control remained excluded. Tested preview and double-tap zoom. A forced JobScheduler run (4421) with indexing and comparisons enabled discovered an additional synthetic copy while the app was backgrounded. Verified dark mode, favorite, custom collection and membership after an app force-stop. No ReactNativeJS or AndroidRuntime errors were observed in the filtered logs.

One earlier folder did not survive the first emulator shutdown plus upgrade. Changed WAL to FULL synchronization and made folder creation with selected items transactional. Added a disk-backed reopen and rollback test. Typecheck, ESLint and 10/10 Jest tests passed. Last host test measured 483 ms to insert/index 10k rows, 6 ms for one search and 11 ms for the final page. Results are single-run host timings, excluding image work.

## Final build and estimates

`frontend/android/app/build/outputs/apk/release/app-release.apk` · 50,170,389 bytes · SHA-256 `a85df9080931b8f0b0b35f8f1509e838f547479d93051aba22343cb632a8690d`. Rebuilt after the durability changes. Debug and release assembly, app test task and lint passed. Signature verified and the merged release manifest excludes INTERNET. Bundled JS is 2,182,068 bytes.

These estimates reflect the master request and observed coverage. They are judgments, not test pass rates. Emulator observations span incremental builds. No physical phone was tested.

| Area | Estimate | Basis and gaps |
| --- | ---: | --- |
| Offline operation | 90% | Airplane-mode launch, SQLite and bundled recognition verified. Legacy server migration is manual. |
| Scanner | 78% | Denial, selected and full access, incremental import observed. OEMs and high-volume scanning untested. |
| OCR | 77% | Latin extraction verified, cache and changed rows unit-tested. Devanagari bundled but not evaluated. |
| Categorization | 70% | Eleven labels, corrections, rules, custom categories and tests. No broad accuracy corpus. |
| Duplicates | 72% | Verified exact and resized fixtures after correction. Large and ambiguous groups need more coverage. |
| Search | 72% | Offline search and highlights observed. FTS and fallback unit-tested. Limited typo and date support. |
| Cleanup | 75% | Android approve and deny verified. Review excludes protected candidates. Blur detection and actual freed-space measurement missing. |
| Collections | 70% | Favorite, folder and membership tested. One unresolved earlier shutdown observation. |
| UI | 68% | Light and dark screens, labeled tabs and zoom tested. Incomplete gesture and accessibility coverage. |
| Performance | 55% | Host 10k tests plus small emulator fixture. Device profiling outstanding. |
| Privacy | 73% | No network permission, protected settings and backup exclusions. Private SQLite without independent encryption. |
| Testing | 55% | Ten automated cases plus one emulator profile. No instrumentation suite or hardware matrix. |
| Overall engineering | 70% | Core workflows operate. Secondary features, recovery and scale testing remain. |
| Production readiness | 40% | Test signing, SDK, policy review, hardware testing and quality gates remain. |

Final smoke test on emulator-5572 with airplane mode on, no active default network. After a synchronized emulator shutdown and reboot the Purchases folder, membership and favorite were present. Installed the final APK with adb install -r and observed cold activity start in 305 ms. Created Offline with a photo in one transaction and opened that photo in the folder after force-stop and restart. No errors in the filtered ReactNativeJS and AndroidRuntime logs. The temporary emulator was stopped and its synthetic disk removed. No real device was used.

The existing readme.md and localhost client edits remain in the working tree to avoid including pre-existing edits in the implementation commits. STANDALONE.md is the current installation reference. The tracked TypeScript incremental cache was regenerated during checks. The pre-existing backend database change remains untouched.
