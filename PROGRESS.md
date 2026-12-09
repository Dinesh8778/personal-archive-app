# Progress

## Phase 2: Expo project, theme and login

### What was built
- **Expo Router Project (Plain JS)**: Initialized in the workspace root (`package.json` using `expo-router/entry`, `app.json` configured with `scheme: "personal-archive"` and plugins `expo-router`, `expo-secure-store`, `expo-font`) with directories `app/`, `components/`, `services/`, `hooks/`, `constants/`, `utils/`.
- **Packages & Fonts**: Installed `expo-router`, `react-native-safe-area-context`, `react-native-screens`, `expo-linking`, `expo-constants`, `expo-secure-store`, `expo-font`, `@expo-google-fonts/manrope`, `@expo-google-fonts/inter`, `@expo-google-fonts/ibm-plex-mono`, and `@expo/vector-icons` via `npx expo install`.
- **Config & Theme**:
  - `constants/config.js`: Exports `API_BASE_URL` (`https://personal-server-five.vercel.app`).
  - `constants/theme.js`: Defines `lightColors`, `darkColors`, `fonts`, `typography`, `spacing`, `radius`, and `DESIGN_WIDTH` (`390`) matching the Stitch design system.
  - `hooks/useTheme.js`: Returns the light palette and typography tokens (theme switching deferred to a later phase).
- **API & Auth Layer**:
  - `services/tokenStorage.js`: SecureStore-backed token persistence (`getStoredToken`, `setStoredToken`, `clearStoredToken`).
  - `services/api.js`: `apiFetch(path, options)` with Bearer token injection, JSON/text parsing, typed errors (`NetworkError`, `AuthError`, `ApiError`), and automatic token clearing + unauthorized callback on `401`.
  - `services/authService.js`: `loginWithPassword` (`POST /api/login` with `{ password, client: "mobile" }`), `restoreSession` (`GET /api/me`), and `logoutSession` (`POST /api/logout` + local token clear).
  - `hooks/useAuth.js`: `AuthProvider` and `useAuth` hook managing `isAuthenticated`, `isRestoring`, `signIn`, and `signOut`.
- **Navigation & Screens**:
  - `app/_layout.js` & `app/index.js`: Loads bundled Google Fonts, wraps app in `SafeAreaProvider` and `AuthProvider`, shows a splash loader while restoring session/fonts, and guards routes (`/auth/login` when signed out, `/home` when signed in).
  - `app/auth/login.js`: Implemented from Stitch screens `1. Login` and `1b. Login (Dark)` with password show/hide toggle, loading state, double-submit guard, and clear inline errors for wrong password and no network.
  - `app/home.js`: Placeholder Home screen with a temporary `Log Out` button (to be replaced in Phase 3).
- **Verification**: Ran `npx expo-doctor` — 20/20 checks passed with no issues detected.

### Decisions made
- Used `services/tokenStorage.js` + `setOnUnauthorized` callback registration in `services/api.js` so `api.js` and `hooks/useAuth.js` remain decoupled without circular imports.
- Passed `skipAuthSignOut: true` on `POST /api/login` so a wrong-password `401` throws `AuthError` directly to the Login form without triggering global session-expiry side effects.
- Omitted the static HTML mockup's `Default / Loading / Error` preview bar on the Login screen since it was only a design-preview helper in Stitch.

### Anything left over
- Device testing on Expo Go (right password, wrong password, airplane mode, close/reopen persistence, logout, and token expiry) is ready for the user to run via `npx expo start`.


## Phase 3: Home screen and unified file browser

### What was built
- **Bottom Tab Navigation (`app/(tabs)/_layout.js`)**: Configured Expo Router tabs for `Home` (`/home`), `Files` (`/files`), and `Settings` (`/settings`, placeholder), styled to match Stitch screens 2 and 3. Removed the temporary `app/home.js` placeholder.
- **Home Dashboard (`app/(tabs)/home.js`)**: Implemented from Stitch screens `2. Home Dashboard` and `2b. Home Dashboard (Dark)` with app header, owner greeting, and `Public Files` / `Private Files` cards. Fetches real root item counts via `GET /api/list`, shows a skeleton while loading, hides counts on failure, and supports pull-to-refresh. Quick Upload button is omitted for a later phase.
- **Unified File Browser (`app/(tabs)/files.js`)**: Single reusable screen accepting `space` (`public` or `private`) and `path` query parameters:
  - Space title with `PUBLIC` / `PRIVATE` badge, Public/Private segmented switch, debounced (300 ms) whole-space search (`q` param), and horizontally scrollable mono breadcrumbs (`components/Breadcrumbs.js`).
  - Renders folders followed by files (`components/FileRow.js`), with no size/date on folders, truncated long names (`numberOfLines={1}`) safe at 360px width, and Android hardware `BackHandler` navigating up one folder before leaving the screen.
  - Supports pull-to-refresh, loading skeletons (`components/SkeletonRow.js`), empty state (`"Nothing here yet"`), and error state with a `Retry` button. Later-phase buttons (Create Folder, Upload, file actions) are omitted.
- **Utilities & Data Layer**:
  - `utils/formatBytes.js`: Formats byte sizes into B, KB, MB, and GB.
  - `utils/formatDate.js`: Formats ISO timestamps as `"Dec 4, 2026"`.
  - `utils/fileTypes.js` & `components/FileIcon.js`: Document-style icons with colored type labels (`PDF`, `DOC`, `XLS`, `PPT`, `TXT`, `ZIP`, `IMG`, `AUD`, `VID`, `</>`, `FILE`).
  - `services/fileService.js` & `hooks/useFiles.js`: `GET /api/list` wrapper, 300 ms search debounce, stale-request guard, and automatic `401` sign-out via `apiFetch`.
- **Settings Placeholder (`app/(tabs)/settings.js`)**: Placeholder tab with a `Log Out` button until Phase 7.

### Decisions made
- Used `router.setParams` for folder navigation and breadcrumb jumps on `/files` combined with `BackHandler` in `useFocusEffect` so Android back steps up one folder at a time without accumulating stale nested stack entries.
- Placed `formatDate` in `utils/formatDate.js` using a fixed month-name array for consistent `"Dec 4, 2026"` output across Android JS engines.

### Anything left over
- Device testing on Expo Go (public/private listings, nested folders, Android back button, breadcrumbs, whole-space search inside subfolders, pull-to-refresh, airplane mode error/retry, empty folder, and 360px long filename truncation) is ready for the user to run via `npx expo start`.


## Phase 4: Create folder, delete, and the file actions sheet

### What was built
- **Folder Validation & Key Helpers (`utils/folderName.js`)**:
  - `validateFolderName`: trims input, rejects empty, `"."`, `".."`, `"/"`, and names over 100 characters, and computes the server-sanitized preview (`[^\w.\- ]` -> `_`, trimmed) so the UI can show `"Will be saved as ..."` when the saved name will differ.
  - `buildStorageKey`: joins `space`, `path`, and `name` with `/` while skipping empty segments.
- **Manage API Service (`services/fileService.js`)**:
  - Added `createFolder({ space, path, name })` (`POST /api/manage` with `action: "mkdir"`) and `deleteItem({ key, folder })` (`POST /api/manage` with `action: "delete"`).
- **Row Triggers (`components/FileRow.js`)**:
  - Added `onMorePress` (`more-vert` 44×44 button) and `onLongPress` to `FileRow`, and `onLongPress` to `FolderRow`.
- **File Actions Sheet (`components/FileActionsSheet.js`)**:
  - Implemented from Stitch screen `4. File Actions` with item header and only the `Delete` action for files and folders (later-phase actions omitted).
- **Create Folder Modal (`components/CreateFolderModal.js`)**:
  - Implemented from Stitch screen `5. Create Folder` with destination path display, folder name input, live sanitization preview, inline validation/server errors, and disabled buttons while submitting.
- **Delete Confirmation Modal (`components/DeleteConfirmModal.js`)**:
  - Implemented from Stitch screen `7. Delete Confirmation` showing the item name, a warning that folders delete everything inside, inline error handling, and disabled buttons while deleting.
- **Toast & Header Button (`components/Toast.js`, `app/(tabs)/files.js`)**:
  - Added the `New folder` icon button to the Files screen header only, wired all modals, refreshed the listing on success, and displayed a short top toast.

### Decisions made
- Kept `FileActionsSheet` focused strictly on `Delete` for Phase 4 so no non-functional buttons are shown before Open, Download, Copy link, and Share are implemented in later phases.
- Placed the `"Will be saved as ..."` sanitization preview directly beneath the folder name input whenever validation passes and the sanitized name differs from the trimmed input.

### Anything left over
- Device testing on Expo Go (creating folders in public root and nested private folders, special-character preview vs. server result, empty folder persistence, deleting files and non-empty folders, canceling delete, airplane-mode error handling, and verifying changes on the web app) is ready for the user to run via `npx expo start`.


## Phase 5: Uploads with progress

### What was built
- **Packages Installed**: Added `expo-document-picker`, `expo-image-picker`, and `expo-file-system` via `npx expo install`.
- **Upload Services (`services/fileService.js`, `services/uploadService.js`, `services/uploadEvents.js`)**:
  - `getUploadUrl`: requests a presigned PUT URL (`POST /api/upload-url`) right before each file begins uploading, passing `{ space, path, name, type }` with `application/octet-stream` fallback.
  - `uploadSingleFile`: reads the picked file into a `Blob` (`fetch(uri)` with `XMLHttpRequest` `responseType: 'blob'` and `decodeURI` fallbacks for `file://` URIs), then uploads via `XMLHttpRequest` `PUT` with the exact matching `Content-Type` header, `xhr.upload.onprogress` percentage callback, and `xhr.abort()` cancellation support. Attempts best-effort deletion of picker cache copies after upload succeeds (and on queue removal).
  - `uploadEvents`: tracks whether `/files` should refresh on focus after at least one successful upload.
- **Upload Screen (`app/upload.js`, `components/UploadFileRow.js`, `components/ConfirmLeaveModal.js`)**:
  - Implemented from Stitch screen `6. Upload Files` accepting `space` and `path` (plus `allowSpacePick=1` from Home Quick Upload to choose Public Root or Private Root).
  - Supports `Select Files` (multiple documents) and `Select Photos` (multiple gallery images and videos with `IMG_<timestamp>.jpg` / `VID_<timestamp>.mp4` fallbacks when `fileName` is absent).
  - Checks existing destination files against the server-cleaned filename (`[^\w.\- ]` -> `_`, trimmed) to label matching names as `"Will replace existing file"` and show `"Will be saved as ..."` when the cleaned name differs.
  - Uploads sequentially one file at a time; shows `Queued`, `Uploading` percentage + progress bar, `Done`, or `Failed` with expandable reason and per-item `Retry` button without stopping remaining queued files.
  - Blocks leaving mid-upload via a unified guard (`handleBackPress`, Android `BackHandler`, and `beforeRemove`) showing `ConfirmLeaveModal` (`"Stop uploading?"`), aborting the active XHR on confirmation.
- **Entry Points (`app/(tabs)/home.js`, `app/(tabs)/files.js`)**:
  - Added the `Quick Upload` button on Home and the `Upload` button in the Files header, plus automatic listing refresh on return to `/files` after at least one upload succeeds.

### Decisions made
- Used `fetch(uri)` / `XMLHttpRequest` `blob` + `XMLHttpRequest` `PUT` instead of `expo-file-system/legacy` `createUploadTask`, because Android Expo Go `DocumentPicker` and `ImagePicker` cache URIs sit outside `expo-file-system`'s scoped directory permissions.
- Used a unified leave guard (`BackHandler` + `beforeRemove` + header back) with `ConfirmLeaveModal` because the root `<Slot />` layout does not reliably dispatch `beforeRemove` on Android hardware Back presses.

### Anything left over
- Device testing on Expo Go (1 small file, 5 files at once, 50 MB+ file, gallery photo, airplane mode mid-upload + Retry, nested private folder upload, duplicate filename replacement, and verifying uploads on the web app) is ready for the user to run via `npx expo start`.


## Phase 6: Open, download, share and preview

### What was built
- **Packages Installed**: Added `expo-sharing` and `expo-clipboard` via `npx expo install`.
- **Link & Download Services (`services/fileService.js`, `services/downloadService.js`)**:
  - `buildPublicFileUrl`: constructs `${API_BASE_URL}/f/${encodeURI(key)}?inline` for public files.
  - `createShareLink` & `getFileAccessUrl`: requests a 24-hour share link (`POST /api/manage` with `{ action: "share", key, hours: 24 }`) for private files, or returns the built inline URL for public files. Links are never logged or stored.
  - `downloadAndShareFile`: downloads via `FileSystem.createDownloadResumable` from `expo-file-system/legacy` into `FileSystem.cacheDirectory` with progress reporting, then opens the Android system share sheet via `Sharing.shareAsync`.
- **Preview Classification (`utils/fileTypes.js`)**: Added `getPreviewKind(filename)` returning `'image'` (`jpg`, `jpeg`, `png`, `webp`, `gif`), `'text'` (`txt`, `md`, `log`, `json`, `csv`, and code extensions), or `'other'`.
- **File Preview Screen (`app/file/preview.js`)**:
  - Implemented from Stitch screen `8. File Open & Preview` taking `key` as a query parameter.
  - Previews images with `Image`, text/code files up to the first 500 KB in `monoMd`, and renders an info card with an `Open` button for other file types (no PDF/Office/video viewers).
  - Includes header `Download`, `Copy Link`, and `Share` actions, plus `"Expires in 24 hours"` notices for private links.
- **Actions Sheet & Download Modal (`components/FileActionsSheet.js`, `components/DownloadModal.js`, `components/FileRow.js`, `app/(tabs)/files.js`)**:
  - Added `Open`, `Download`, `Copy Link`, and `Share` to `FileActionsSheet` for files while keeping `Open` and `Delete` for folders.
  - Added `DownloadModal` with a progress bar and `Retry` button on failure, and wired `FileRow` tap to open `app/file/preview.js`.

### Decisions made
- Used a shared `DownloadModal` component so both the Files actions sheet and the Preview screen show consistent download progress and Retry handling before handing off to `expo-sharing`.
- Never logged or persisted private share links; error sanitization redacts any `http://` or `https://` URLs to `[url]`.

### Anything left over
- Device testing on Expo Go (image/text previews in both spaces, PDF/docx handoff via share sheet, copying public/private links and verifying browser access vs. `/f/private/...` Forbidden, and airplane-mode download + Retry) is ready for the user to run via `npx expo start`.


## Phase 7: Settings, dark mode and polish

### What was built
- **Theme Switching (`hooks/useTheme.js`, `app.json`, `app/_layout.js`)**:
  - Updated `app.json` `"userInterfaceStyle"` to `"automatic"` so `useColorScheme()` reflects the OS theme.
  - Added `ThemeProvider` and updated `useTheme()` to support `'light'`, `'dark'`, and `'system'` preferences persisted in `@react-native-async-storage/async-storage` (never used for tokens), deriving every screen and modal from `lightColors` / `darkColors` in `constants/theme.js`.
- **Settings Screen (`app/(tabs)/settings.js`)**:
  - Implemented from Stitch screen `9. Settings` with app branding and version (`Constants.expoConfig.version`), `Light` / `Dark` / `System` theme selector, read-only server address (`API_BASE_URL` from `constants/config.js`), and `Log Out` button. No account section is shown since login is password-only.
- **Offline Banner, 401 Session Expiry, & Error Sanitization (`services/api.js`, `hooks/useAuth.js`, `components/OfflineBanner.js`, `app/auth/login.js`)**:
  - Added global network status tracking in `apiFetch` and `OfflineBanner` at the root layout to display `"No internet connection"` when offline.
  - On `401` (excluding wrong-password login), `useAuth` sets `"Session expired, sign in again."` and displays it inline on the Login screen after redirect.
  - Added `sanitizeServerMessage` in `services/api.js` so raw 5xx/HTML/oversized server errors are replaced with plain-language messages.
- **Touch Target & Layout Polish**:
  - Audited interactive controls across `app/(tabs)/files.js`, `app/upload.js`, `app/file/preview.js`, `components/UploadFileRow.js`, `components/FileActionsSheet.js`, and `components/CreateFolderModal.js` to ensure all touch targets are at least 44 dp and long text truncates/wraps without horizontal overflow at 360 dp and 412 dp.

### Decisions made
- Used `AsyncStorage` exclusively for the non-sensitive theme preference while keeping the session token in `expo-secure-store`.
- Tracked offline state via `apiFetch` network status callbacks in `AuthProvider` rather than adding an extra native network-info module, keeping dependencies minimal.

### Anything left over
- Device testing on Expo Go (switching Light/Dark/System on each screen, restarting the app to verify persistence, testing at 360 dp and 412 dp widths, and walking through the full app in dark mode) is ready for the user to run via `npx expo start`.


## Phase 8: Android APK build and final checks

### What was built
- **Android & EAS Configuration (`app.json`, `eas.json`)**:
  - Updated `app.json` with `android.package` (`com.dinesh.personalarchive`), `android.versionCode` (`1`), `android.adaptiveIcon.backgroundColor` (`#9C3E1A`), and the `expo-splash-screen` plugin (`backgroundColor: "#9C3E1A"`, `image: "./assets/splash-icon.png"`), alongside `name: "Personal Archive"`, `slug: "personal-archive"`, `version: "1.0.0"`, `orientation: "portrait"`, and `userInterfaceStyle: "automatic"`.
  - Created `eas.json` with `preview` (`distribution: "internal"`, `android.buildType: "apk"`) and `production` profiles.
- **App Icons & Splash Assets (`assets/`)**:
  - Generated `icon.png`, `android-icon-foreground.png`, `android-icon-background.png`, `android-icon-monochrome.png`, `splash-icon.png`, and `favicon.png` in `#9C3E1A` with a white archive-box glyph (lid above box with label slot) using a one-off Node `zlib` script (zero extra dependencies added to `package.json`).
- **Documentation (`README.md`)**:
  - Wrote `README.md` covering app overview, local Expo Go setup, EAS APK build steps, and known limits.
- **Final Review & Health Checks**:
  - Verified no B2 keys, `SESSION_SECRET`, tokens, or signed/private URLs are logged or hardcoded; `API_BASE_URL` lives only in `constants/config.js`; session token uses `expo-secure-store` only; `.env` is untracked (`git ls-files .env*` empty).
  - Ran `npx expo install --check` (`Dependencies are up to date`) and `npx expo-doctor` (20/20 checks passed).

### Decisions made
- Used a zero-dependency Node `zlib` PNG generator in scratch for the `#9C3E1A` archive-box icon and splash assets so `package.json` stays clean.
- Set `android.package` to `com.dinesh.personalarchive` (can be changed in `app.json` before running `eas build` if a different package ID is preferred).

### Anything left over
- `eas-cli` is not installed globally in this environment; run `npm install -g eas-cli`, `eas login`, and `eas build -p android --profile preview` to build the APK, then run through the Phase 8 acceptance checklist on the installed APK.


## Release 1.0.1

- Kept the user signed in when launched offline with a stored token instead of clearing the session on network failure.
- Stabilized `DownloadModal` with ref-backed `item`/`onClose` and request IDs so parent re-renders do not restart downloads and stale cancelled results are ignored.
- Moved download cache cleanup (`dl_*` files older than 1 hour) to app launch and download start so target apps finish reading shared files.
- Matched upload duplicate-name checks to the server's filename cleaning rule and showed `"Will be saved as ..."` when the cleaned name differs.
- Added gallery video selection (`mediaTypes: ['images', 'videos']`) with `VID_<timestamp>.mp4` fallback and cleaned up picker cache copies when removing queued items.
- Added a themed `ConfirmLeaveModal` (`"Stop uploading?"`) guarded by `BackHandler` + `beforeRemove` + header back, plus unmount upload cancellation on `app/upload.js`.
- Added `AbortController` cleanup to text preview fetches in `app/file/preview.js`.
- Updated `FileActionsSheet` with a dedicated tap-outside backdrop layer and a swipe-down dismiss gesture on the handle and header.
- Bumped `app.json` to version `1.0.1` (`android.versionCode` `2`), updated `LICENSE` copyright, and refreshed `README.md`.
