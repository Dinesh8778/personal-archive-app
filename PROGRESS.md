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
