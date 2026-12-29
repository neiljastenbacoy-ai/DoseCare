import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, StatusBar, Alert, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { RootStackParamList } from '../navigation/types';
import { spacing, radius } from '../theme/colors';
import { signUpAccount } from '../utils/auth';
import { useApp } from '../context/AppContext';
import { BrandMark } from '../components/BrandMark';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function CreateAccountScreen() {
  const navigation = useNavigation<Nav>();
  const { themeColors: colors, state, syncAccountProfile } = useApp();
  const styles = createStyles(colors);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!name.trim() || !email.trim() || !password || !confirmPassword) {
      Alert.alert('Missing details', 'Complete every field to continue.');
      return;
    }
    if (!email.includes('@') || !email.includes('.')) {
      Alert.alert('Check your email', 'Enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      Alert.alert('Password too short', 'Use at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Passwords differ', 'Both passwords must match.');
      return;
    }

    setLoading(true);
    try {
      const result = await signUpAccount({ name: name.trim(), email: email.trim(), password });
      if (result.needsEmailConfirmation) {
        Alert.alert(
          'Confirm your email',
          `We sent a confirmation link to ${email.trim()}. Open it, then come back and sign in.`,
          [{ text: 'Go to sign in', onPress: () => navigation.navigate('Login') }]
        );
        return;
      }
      if (result.profile) {
        syncAccountProfile(result.profile.name);
        navigation.reset({ index: 0, routes: [{ name: 'MainTabs' }] });
      }
    } catch (error) {
      Alert.alert(
        'Unable to create account',
        error instanceof Error ? error.message : 'Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle={state.settings.theme === 'dark' ? 'light-content' : 'dark-content'} />
      <View style={styles.header}>
        <TouchableOpacity style={styles.back} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <BrandMark size={52} borderRadius={15} style={styles.brandMark} />
        <Text style={styles.eyebrow}>START YOUR ROUTINE</Text>
        <Text style={styles.title}>Create your{"\n"}DoseCare account</Text>
        <View style={styles.form}>
          {[
            { label: 'Full name', value: name, setter: setName, placeholder: 'Your name', icon: 'person-outline', secure: false },
            { label: 'Email address', value: email, setter: setEmail, placeholder: 'you@example.com', icon: 'mail-outline', secure: false },
            { label: 'Password', value: password, setter: setPassword, placeholder: 'At least 8 characters', icon: 'lock-closed-outline', secure: true },
            { label: 'Confirm password', value: confirmPassword, setter: setConfirmPassword, placeholder: 'Repeat your password', icon: 'shield-checkmark-outline', secure: true },
          ].map((field) => (
            <View key={field.label}>
              <Text style={styles.label}>{field.label}</Text>
              <View style={styles.inputWrap}>
                <Ionicons name={field.icon as keyof typeof Ionicons.glyphMap} size={20} color={colors.textMuted} />
                <TextInput
                  style={styles.input}
                  value={field.value}
                  onChangeText={field.setter}
                  placeholder={field.placeholder}
                  secureTextEntry={field.secure && !showPassword}
                  keyboardType={field.label === 'Email address' ? 'email-address' : 'default'}
                  autoCapitalize={field.label === 'Email address' ? 'none' : 'words'}
                />
                {field.secure && (
                  <TouchableOpacity onPress={() => setShowPassword((value) => !value)}>
                    <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.textMuted} />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ))}
        </View>
        <Text style={styles.localNote}>
          <Ionicons name="cloud-done-outline" size={13} color={colors.primary} /> Account and care data sync securely with Supabase.
        </Text>
        <TouchableOpacity style={styles.primaryButton} onPress={submit} disabled={loading}>
          <Text style={styles.primaryText}>{loading ? 'Creating account...' : 'Create account'}</Text>
          <Ionicons name="arrow-forward" size={20} color={colors.white} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.loginLink} onPress={() => navigation.navigate('Login')}>
          <Text style={styles.linkText}>Already have an account? <Text style={styles.linkBold}>Sign in</Text></Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (colors: import('../theme/colors').AppColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { paddingHorizontal: spacing.md, paddingTop: 8 },
  back: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: spacing.xl, paddingTop: 20, paddingBottom: 32 },
  brandMark: { marginBottom: 14 },
  eyebrow: { color: colors.primary, fontSize: 11, fontWeight: '800', letterSpacing: 1.4, marginBottom: 8 },
  title: { fontSize: 34, lineHeight: 40, letterSpacing: -1, fontWeight: '800', color: colors.textPrimary },
  form: { marginTop: 24 },
  label: { fontSize: 13, fontWeight: '700', color: colors.textPrimary, marginBottom: 7, marginTop: 10 },
  inputWrap: {
    height: 54, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border,
    backgroundColor: colors.card, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 9,
  },
  input: { flex: 1, height: '100%', fontSize: 15, color: colors.textPrimary },
  localNote: { marginTop: 14, marginBottom: 16, color: colors.textSecondary, fontSize: 12, textAlign: 'center' },
  primaryButton: {
    height: 56, borderRadius: radius.md, backgroundColor: colors.primary,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
  },
  primaryText: { color: colors.white, fontSize: 16, fontWeight: '800' },
  loginLink: { marginTop: 16, alignItems: 'center' },
  linkText: { color: colors.textSecondary, fontSize: 14 },
  linkBold: { color: colors.primary, fontWeight: '800' },
});
