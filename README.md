# Personal Archive Mobile

An owner-only Android app (React Native, Expo Router, plain JavaScript) for browsing, uploading, downloading, and managing files on your Personal Archive server backed by Backblaze B2.

## Features

- **Password-only owner login** with 30-day Bearer token stored in `expo-secure-store`.
- **Home dashboard** showing live root item counts for `Public Files` and `Private Files`, plus Quick Upload.
- **Unified file browser** (`/files`) for both spaces with nested folders, tappable mono breadcrumbs, Android hardware Back navigation, debounced whole-space search, pull-to-refresh, and loading/empty/error states.
- **Folder & file management**: create folders with live server-name sanitization preview, delete files or folders after confirmation.
- **Uploads with progress**: select multiple files or gallery photos, upload sequentially directly to Backblaze B2 via presigned URLs, with per-file progress, retry on failure, duplicate-name warnings, and mid-upload leave confirmation.
- **Preview, download & share**: in-app preview for images and text/code files (first 500 KB), download with progress and Android share-sheet handoff for PDFs/Office/other files, copy public links or 24-hour temporary private share links.
- **Themes**: Light, Dark, and System theme preference persisted locally.

## Running Locally

1. Install dependencies:
   ```sh
   npm install
   ```
2. Start Expo:
   ```sh
   npx expo start
   ```
3. Scan the QR code with **Expo Go** on Android.

The backend URL is configured in `constants/config.js` (`API_BASE_URL`).

## Building an Installable Android APK

1. Verify project health and dependencies:
   ```sh
   npx expo-doctor
   npx expo install --check
   ```
2. Install EAS CLI and log in to your Expo account:
   ```sh
   npm install -g eas-cli
   eas login
   ```
3. Build the internal preview APK (`eas.json` uses `"buildType": "apk"`):
   ```sh
   eas build -p android --profile preview
   ```
4. Once the build finishes, download and install the `.apk` from the link EAS prints.

## Known Limits

- **Owner-only**: Single-owner password login; no multi-user accounts.
- **Android only**: Built and tested for Android (`portrait` orientation).
- **No background uploads**: Uploads run while the Upload screen is open; leaving mid-upload prompts to cancel.
- **No in-app PDF or Office previews**: PDFs, Word, Excel, and other binary files are downloaded to cache and handed off to installed Android apps through the system share sheet.
