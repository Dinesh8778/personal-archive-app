import {
  lightColors,
  fonts,
  typography,
  spacing,
  radius,
} from '../constants/theme';

export function useTheme() {
  return {
    colors: lightColors,
    fonts,
    typography,
    spacing,
    radius,
    isDark: false,
    scheme: 'light',
  };
}
