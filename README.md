# Personal Archive Mobile

An Android client for a personal file server backed by Backblaze B2. It is owner-only and uses password-only login.

## Features

- Browse public and private files and nested folders, with breadcrumbs and whole-space search.
- Upload files, photos, and videos with per-file progress, retry on failure, and filename cleaning preview.
- Download files and open them in other apps through the Android share sheet.
- Preview images and text/code files (first 500 KB) inside the app.
- Copy direct links for public files and 24-hour share links for private files, or share them through the system share sheet.
- Create folders and delete files or folders with confirmation.
- Light, dark, and system themes saved on the device.
- Stays signed in if opened while offline and shows offline and session-expiry states.

## Running with Expo Go

1. Install dependencies:
   ```sh
   npm install
   ```
2. Start Expo:
   ```sh
   npx expo start
   ```
3. Open the QR code with Expo Go on an Android phone.

## Building the APK

1. Install EAS CLI and log in:
   ```sh
   npm install -g eas-cli
   eas login
   ```
2. Build the internal preview APK:
   ```sh
   eas build -p android --profile preview
   ```
3. Download the `.apk` from the build link EAS prints when finished.

## Installing Over an Existing Version

Because the APK keeps the same `android.package` (`com.dinesh.personalarchive`) and EAS signing key with a higher `versionCode`, you can open the new `.apk` on Android and update in place without uninstalling the old version or losing your login session.

## Known Limits

- Android only.
- Single owner account (password-only login).
- No background uploads (uploads run while the Upload screen is open).
- No in-app PDF or Office document viewer (those open via the Android share sheet).
- Large files are read into memory as a `Blob` during upload.
