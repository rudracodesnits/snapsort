# Remaining limitations

- Only an isolated Android 15 emulator was tested. No physical device, manufacturer matrix, long-lived scheduler or Play verification. Use host graphics without Vulkan for this emulator. SwiftShader and guest fallback crashed during boot.
- One early custom folder was absent after a hard emulator shutdown and upgrade. Cause undetermined. A later folder survived app force-stop and a synchronized emulator restart. A new atomic folder also survived app force-stop. Subsequent changes use FULL synchronization and one transaction for creation with membership. Repeat abrupt-loss testing before relying on the index as the only copy of organization metadata.
- The APK is test-signed using the existing debug configuration. Target API 34 and release signing are not Play-ready. Android lint reports 14 warnings. No Android unit test classes are present.
- SQLite uses private OS storage without app-level database encryption. Keystore preference protection starts on API 23. In-app trash requires API 30+. A move to trash does not guarantee immediate free space. The legacy server inventory requires manual reconciliation.
