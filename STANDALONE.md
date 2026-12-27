# SnapSort AI for Android

## Install and run

Open `frontend/android/app/build/outputs/apk/release/app-release.apk` on the phone and approve installation from the chosen file manager. Or use one authorized device and run the following from the repository root.

```sh
adb install -r frontend/android/app/build/outputs/apk/release/app-release.apk
```

This is a standalone **test-signed** release build of `com.snapsortai`. An existing install must have the same signing certificate. If Android reports a conflict, preserve the existing install and rebuild with its signing key. Uninstalling erases the app index. No account, USB, Metro, Express or internet connection is required after installation.

1. Finish onboarding. Allow images or choose specific images on Android 14+. Tap Scan Gallery again to choose more when only selected photos are allowed. If the prompt is blocked, tap Android photo permissions in Gallery or Settings, then Permissions → Photos and videos. Return and tap Scan Gallery. With full access, scanning starts without a prompt. With permission denied you can still browse the empty app.
2. Open Gallery and tap Scan. MediaStore supplies file metadata. Album overrides are comma-separated exact names and affect imports. The app uses incremental pages and checks visible IDs to hide unavailable media without discarding its annotations. Re-scan to retry OCR failures. The default OCR model reads Latin text. Devanagari is optional for new images.
3. Search by words, month, amount, collection or tag. Open a result to correct its text, favorite it, or organize it. Long-press a gallery item for bulk actions. Enter a new name in Organize to create a folder, tag or category. Assign a category before adding a phrase rule. Archived items remain available through Collections.
4. In Cleanup → Duplicates run a separate comparison. Exact groups use SHA-256. Similar groups are estimates based on decoded pixels. Verify the keeper. Cleanup recommendations exclude favorites, archives, similar groups and recommended originals. Select and preview photos before approving Android trash. Android 11+ is required for in-app trash. Earlier versions can use the system gallery and rescan. Trash can still occupy storage. Restore through a compatible gallery before system expiry.
5. Background indexing is opt-in, requires full access, and uses Android JobScheduler. Default constraints are charging and battery saver. Android decides when jobs run. The app schedules them again when opened after reboot. Reset Database clears local annotations, history, settings and index, leaving device images in place. Granting access again allows reindexing.

## Data and migration

SQLite in private app storage is authoritative. The release manifest removes internet access and excludes cloud backup and device transfer. OCR and hashes are stored locally. SQLite relies on the Android sandbox and device storage protection. On API 23+ a Keystore-wrapped per-install secret protects MMKV settings and history. Legacy preferences are copied during upgrade. Treat screenshots, search terms, clipboard text and shared data as sensitive. Sharing or opening external apps transfers the selected content outside SnapSort.

Existing phone databases upgrade on launch in per-version transactions. Version 2 adds visibility, manual overrides, queue attempts, scan state, rules and cleanup history. Version 3 invalidates derived groups and adds tile brightness verification. Run Duplicates again after upgrading. FTS5 is probed at startup and the app uses local SQL matching if unavailable. No backend sync runs.

For installations that previously used Express, keep the original database and matching media. Stop the development server and back up its database and any WAL sidecars privately. To recover old organization manually, generate a private inventory on the computer with Python 3.

```sh
python3 tools/legacy_inventory.py backend/snapsort.db "$HOME/snapsort-private-inventory.json"
```

The tool reads metadata in read-only mode, omits OCR text and refuses to overwrite files. Scan the same media on the phone, compare filenames, dates and sizes, then use Organize to reapply folders, categories, archives and favorites. Re-enter any manually corrected text from the original records. The inventory is a migration checklist. There is no automatic import of old server IDs or private text. Never copy a server database over the phone database.

## Build and verify

Use Node 22.13+ for the SQLite test harness, JDK 17, Android SDK 34 and NDK 25.1.8937393. Set the Gradle JDK path for the host if necessary. Use the existing debug signing configuration for local testing only.

```sh
cd frontend
npm ci --legacy-peer-deps
npm run typecheck
npm run lint
npm test -- --runInBand
cd android
./gradlew :app:assembleDebug :app:assembleRelease :app:test :app:lint --max-workers=1
```

The development API remains optional on loopback only. See [progress](PROGRESS.md), [next steps](NEXT_STEPS.md) and [blockers](BLOCKERS.md). Android access behavior follows [selected photo access](https://developer.android.com/about/versions/14/changes/partial-photo-video-access) and [shared media storage](https://developer.android.com/training/data-storage/shared/media). Review [Google Play photo permissions](https://support.google.com/googleplay/android-developer/answer/14115180?hl=en) before publishing.

### Emulator evidence

Synthetic screenshots only. These captures document individual steps during development.

[Selected photos](docs/verification/limited.png) · [Text search](docs/verification/search.png) · [Details](docs/verification/detail.png) · [Android trash approval](docs/verification/systemtrash.png)

[Upgraded dashboard](docs/verification/upgrade.png) · [Pixel and exact matches](docs/verification/verifiedmatches.png) · [Background comparison in dark mode](docs/verification/background.png) · [Folder after app restart](docs/verification/persisted.png)

[After emulator restart](docs/verification/restart.png) · [Final folder after force-stop](docs/verification/lastfolder.png)
