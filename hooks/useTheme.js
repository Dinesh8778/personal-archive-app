import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  darkColors,
  fonts,
  lightColors,
  radius,
  spacing,
  typography,
} from '../constants/theme';

const THEME_STORAGE_KEY = 'personal_archive_theme_preference';
const VALID_PREFERENCES = new Set(['light', 'dark', 'system']);

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] = useState('system');
  const [isThemeLoaded, setIsThemeLoaded] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function loadPreference() {
      try {
        const saved = await AsyncStorage.getItem(THEME_STORAGE_KEY);
        if (mounted && saved && VALID_PREFERENCES.has(saved)) {
          setPreferenceState(saved);
        }
      } catch {
        // Fallback to system theme
      } finally {
        if (mounted) {
          setIsThemeLoaded(true);
        }
      }
    }
    loadPreference();
    return () => {
      mounted = false;
    };
  }, []);

  const setPreference = useCallback(async (nextPref) => {
    if (!VALID_PREFERENCES.has(nextPref)) return;
    setPreferenceState(nextPref);
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, nextPref);
    } catch {
      // Ignore storage write error; in-memory preference still applies
    }
  }, []);

  const resolvedScheme =
    preference === 'system'
      ? systemScheme === 'dark'
        ? 'dark'
        : 'light'
      : preference;

  const value = useMemo(() => {
    const isDark = resolvedScheme === 'dark';
    return {
      preference,
      setPreference,
      isThemeLoaded,
      colors: isDark ? darkColors : lightColors,
      fonts,
      typography,
      spacing,
      radius,
      isDark,
      scheme: resolvedScheme,
    };
  }, [preference, setPreference, isThemeLoaded, resolvedScheme]);

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}
