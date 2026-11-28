import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { RootStackParamList } from '../navigation/types';
import { spacing, radius } from '../theme/colors';
import { useApp } from '../context/AppContext';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function WelcomeScreen() {
  const navigation = useNavigation<Nav>();
  const { themeColors: colors, state } = useApp();
  const styles = createStyles(colors);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar
        barStyle={state.settings.theme === 'dark' ? 'light-content' : 'dark-content'}
      />
      <View style={styles.content}>
        <View style={styles.brandMark}>
          <Ionicons name="medkit" size={38} color={colors.white} />
        </View>
        <Text style={styles.brand}>DoseCare</Text>
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>MEDICATION CARE, SIMPLIFIED</Text>
          <Text style={styles.title}>Your care routine,{"\n"}all in one place.</Text>
          <Text style={styles.subtitle}>
            Keep medications, schedules, and dose history organized in a calm, reliable daily experience.
          </Text>
        </View>
        <View style={styles.features}>
          {[
            ['calendar-outline', 'Smart daily schedule'],
            ['notifications-outline', 'Clear dose reminders'],
            ['phone-portrait-outline', 'Saved on this device'],
          ].map(([icon, label]) => (
            <View style={styles.feature} key={label}>
              <Ionicons name={icon as keyof typeof Ionicons.glyphMap} size={20} color={colors.primary} />
              <Text style={styles.featureText}>{label}</Text>
            </View>
          ))}
        </View>
      </View>
      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.primaryButton}
          activeOpacity={0.9}
          onPress={() => navigation.navigate('CreateAccount')}
        >
          <Text style={styles.primaryText}>Create account</Text>
          <Ionicons name="arrow-forward" size={20} color={colors.white} />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.secondaryButton}
          activeOpacity={0.9}
          onPress={() => navigation.navigate('Login')}
        >
          <Text style={styles.secondaryText}>I already have an account</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const createStyles = (colors: import('../theme/colors').AppColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { flex: 1, paddingHorizontal: spacing.xl, paddingTop: 24 },
  brandMark: {
    width: 64, height: 64, borderRadius: 20, backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center', marginBottom: 10,
  },
  brand: { fontSize: 20, fontWeight: '800', color: colors.textPrimary },
  hero: { marginTop: 48 },
  eyebrow: { fontSize: 11, fontWeight: '800', letterSpacing: 1.4, color: colors.primary, marginBottom: 12 },
  title: { fontSize: 38, lineHeight: 44, letterSpacing: -1.2, fontWeight: '800', color: colors.textPrimary },
  subtitle: { marginTop: 16, maxWidth: 360, fontSize: 16, lineHeight: 24, color: colors.textSecondary },
  features: { marginTop: 28, gap: 12 },
  feature: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  featureText: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
  actions: { paddingHorizontal: spacing.xl, paddingBottom: 24, gap: 10 },
  primaryButton: {
    height: 56, borderRadius: radius.md, backgroundColor: colors.primary,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
  },
  primaryText: { color: colors.white, fontSize: 16, fontWeight: '800' },
  secondaryButton: { height: 52, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { color: colors.primary, fontSize: 15, fontWeight: '700' },
});
