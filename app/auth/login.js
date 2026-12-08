import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';
import { DESIGN_WIDTH } from '../../constants/theme';
import { AuthError, NetworkError } from '../../services/api';

export default function LoginScreen() {
  const { signIn, sessionExpiredMessage, clearSessionExpiredMessage } = useAuth();
  const { colors, typography, spacing, radius } = useTheme();

  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const submittingRef = useRef(false);

  async function handleLogin() {
    if (submittingRef.current || isSubmitting) {
      return;
    }

    if (!password) {
      setErrorMessage('Please enter your archive password.');
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setErrorMessage('');
    clearSessionExpiredMessage();

    try {
      await signIn(password);
    } catch (err) {
      if (err instanceof AuthError) {
        setErrorMessage('Invalid password. Please check and try again.');
      } else if (err instanceof NetworkError) {
        setErrorMessage('No internet connection. Please check your network and try again.');
      } else {
        setErrorMessage(err?.message || 'Unable to sign in. Please try again.');
      }
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  const displayError = errorMessage || sessionExpiredMessage;

  const inputBorderColor = displayError
    ? colors.error
    : isFocused
      ? colors.accent
      : colors.border;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingHorizontal: spacing.pageX,
              paddingVertical: spacing.xl,
            },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          {/* Top Bar */}
          <View style={styles.topBar}>
            <Text
              style={[
                typography.monoSm,
                { color: colors.textSecondary },
              ]}
            >
              OWNER ACCESS
            </Text>
          </View>

          {/* Centered Auth Card */}
          <View style={styles.centerWrap}>
            <View
              style={[
                styles.card,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                  borderRadius: radius.lg,
                  padding: spacing.xl,
                  gap: spacing.xl,
                  maxWidth: DESIGN_WIDTH,
                },
              ]}
            >
              {/* Brand Identity */}
              <View style={{ gap: spacing.md }}>
                <View
                  style={[
                    styles.brandIconBox,
                    {
                      backgroundColor: colors.accentContainer,
                      borderColor: colors.border,
                      borderRadius: radius.md,
                    },
                  ]}
                >
                  <MaterialCommunityIcons
                    name="folder-lock-outline"
                    size={24}
                    color={colors.accent}
                  />
                </View>

                <View style={{ gap: spacing.xs }}>
                  <Text
                    style={[
                      typography.headlineLg,
                      { color: colors.text },
                    ]}
                  >
                    Personal Archive
                  </Text>
                  <Text
                    style={[
                      typography.bodyMd,
                      { color: colors.textSecondary },
                    ]}
                  >
                    Your personal cloud storage
                  </Text>
                </View>
              </View>

              {/* Password-Only Form */}
              <View style={{ gap: spacing.lg }}>
                <View style={{ gap: spacing.xs }}>
                  <Text
                    style={[
                      typography.labelMd,
                      { color: colors.text },
                    ]}
                  >
                    Password
                  </Text>

                  <View
                    style={[
                      styles.inputContainer,
                      {
                        backgroundColor: colors.surface,
                        borderColor: inputBorderColor,
                        borderRadius: radius.md,
                      },
                    ]}
                  >
                    <TextInput
                      style={[
                        styles.input,
                        typography.bodyMd,
                        { color: colors.text, paddingLeft: spacing.md },
                      ]}
                      value={password}
                      onChangeText={(text) => {
                        setPassword(text);
                        if (errorMessage) setErrorMessage('');
                        if (sessionExpiredMessage) clearSessionExpiredMessage();
                      }}
                      placeholder="Enter archive password"
                      placeholderTextColor={colors.textSecondary}
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                      autoCorrect={false}
                      autoComplete="password"
                      returnKeyType="done"
                      editable={!isSubmitting}
                      onFocus={() => setIsFocused(true)}
                      onBlur={() => setIsFocused(false)}
                      onSubmitEditing={handleLogin}
                    />

                    <Pressable
                      onPress={() => setShowPassword((prev) => !prev)}
                      style={styles.eyeButton}
                      accessibilityRole="button"
                      accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                      hitSlop={4}
                    >
                      <MaterialIcons
                        name={showPassword ? 'visibility-off' : 'visibility'}
                        size={20}
                        color={colors.textSecondary}
                      />
                    </Pressable>
                  </View>

                  {displayError ? (
                    <View
                      style={[styles.errorRow, { paddingTop: spacing.xs, gap: spacing.xs }]}
                      accessibilityRole="alert"
                    >
                      <MaterialIcons
                        name="error-outline"
                        size={16}
                        color={colors.error}
                      />
                      <Text
                        style={[
                          typography.bodySm,
                          styles.errorText,
                          { color: colors.error },
                        ]}
                      >
                        {displayError}
                      </Text>
                    </View>
                  ) : null}
                </View>

                <Pressable
                  onPress={handleLogin}
                  disabled={isSubmitting}
                  accessibilityRole="button"
                  accessibilityState={{ busy: isSubmitting, disabled: isSubmitting }}
                  style={({ pressed }) => [
                    styles.submitButton,
                    {
                      backgroundColor: colors.accent,
                      borderRadius: radius.md,
                      paddingHorizontal: spacing.lg,
                      paddingVertical: spacing.sm,
                      gap: spacing.sm,
                      opacity: isSubmitting ? 0.8 : pressed ? 0.9 : 1,
                    },
                  ]}
                >
                  {isSubmitting ? (
                    <>
                      <ActivityIndicator size="small" color={colors.onAccent} />
                      <Text
                        style={[
                          typography.labelLg,
                          { color: colors.onAccent },
                        ]}
                      >
                        Signing in...
                      </Text>
                    </>
                  ) : (
                    <Text
                      style={[
                        typography.labelLg,
                        { color: colors.onAccent },
                      ]}
                    >
                      Log In
                    </Text>
                  )}
                </Pressable>
              </View>
            </View>
          </View>

          {/* Subtle footer note */}
          <View style={styles.footer}>
            <Text
              style={[
                typography.monoSm,
                styles.footerText,
                { color: colors.textSecondary },
              ]}
            >
              Backblaze B2 · Single-owner vault
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  centerWrap: {
    width: '100%',
    alignItems: 'center',
    marginVertical: 'auto',
    paddingVertical: 24,
  },
  card: {
    width: '100%',
    borderWidth: 1,
  },
  brandIconBox: {
    width: 44,
    height: 44,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    borderWidth: 1,
  },
  input: {
    flex: 1,
    minHeight: 48,
    paddingVertical: 8,
  },
  eyeButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  errorText: {
    flex: 1,
  },
  submitButton: {
    width: '100%',
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    alignItems: 'center',
  },
  footerText: {
    textAlign: 'center',
  },
});
