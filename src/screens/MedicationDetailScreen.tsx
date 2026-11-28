import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, StatusBar, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { useApp } from '../context/AppContext';
import { spacing, radius } from '../theme/colors';

type Nav = NativeStackNavigationProp<RootStackParamList>;
type DetailRoute = RouteProp<RootStackParamList, 'MedicationDetail'>;

export function MedicationDetailScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<DetailRoute>();
  const { state, dispatch, themeColors: colors } = useApp();
  const styles = createStyles(colors);
  const medication = state.medications.find((item) => item.id === route.params.medicationId);
  const schedule = state.schedules.find((item) => item.medicationId === route.params.medicationId);

  if (!medication) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.back} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>
        <Text style={styles.empty}>Medication not found.</Text>
      </SafeAreaView>
    );
  }

  const removeMedication = () => {
    Alert.alert(
      'Delete medication',
      `Remove ${medication.name} and all of its schedule records?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            dispatch({ type: 'DELETE_MEDICATION', id: medication.id });
            navigation.goBack();
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle={state.settings.theme === 'dark' ? 'light-content' : 'dark-content'} />
      <View style={styles.header}>
        <TouchableOpacity style={styles.back} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.back} onPress={removeMedication}>
          <Ionicons name="trash-outline" size={20} color={colors.error} />
        </TouchableOpacity>
      </View>
      <View style={styles.content}>
        <View style={styles.icon}>
          <Ionicons name="medical" size={30} color={colors.primary} />
        </View>
        <Text style={styles.name}>{medication.name}</Text>
        {medication.strength ? <Text style={styles.strength}>{medication.strength}</Text> : null}
        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.label}>Dose</Text>
            <Text style={styles.value}>{medication.doseAmount} {medication.doseUnit}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Form</Text>
            <Text style={styles.value}>{medication.form}</Text>
          </View>
          {medication.quantityRemaining !== undefined && (
            <View style={styles.row}>
              <Text style={styles.label}>Remaining</Text>
              <Text style={styles.value}>{medication.quantityRemaining}</Text>
            </View>
          )}
          {schedule && (
            <View style={styles.row}>
              <Text style={styles.label}>Schedule</Text>
              <Text style={styles.value}>
                {schedule.type === 'interval'
                  ? `Every ${schedule.intervalHours} hours`
                  : schedule.specificTimes?.join(', ') || 'Not set'}
              </Text>
            </View>
          )}
        </View>
        {medication.instructions ? (
          <View style={styles.instructions}>
            <Text style={styles.instructionsTitle}>Instructions</Text>
            <Text style={styles.instructionsText}>{medication.instructions}</Text>
          </View>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const createStyles = (colors: import('../theme/colors').AppColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: spacing.md, paddingTop: 8 },
  back: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  content: { alignItems: 'center', paddingHorizontal: spacing.md, paddingTop: 24 },
  icon: { width: 72, height: 72, borderRadius: 24, backgroundColor: colors.backgroundSecondary, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  name: { fontSize: 28, fontWeight: '800', color: colors.textPrimary, textAlign: 'center' },
  strength: { fontSize: 16, color: colors.textSecondary, marginTop: 4 },
  card: { width: '100%', backgroundColor: colors.card, borderRadius: radius.lg, marginTop: 24, paddingHorizontal: spacing.md, borderWidth: 1, borderColor: colors.borderLight },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  label: { color: colors.textSecondary, fontSize: 14 },
  value: { color: colors.textPrimary, fontSize: 14, fontWeight: '700', textTransform: 'capitalize' },
  instructions: { width: '100%', backgroundColor: colors.dueSoonBg, borderRadius: radius.md, padding: 16, marginTop: 12 },
  instructionsTitle: { fontSize: 13, fontWeight: '700', color: colors.warning, marginBottom: 4 },
  instructionsText: { fontSize: 14, color: colors.textPrimary, lineHeight: 20 },
  empty: { textAlign: 'center', marginTop: 40, color: colors.textSecondary },
});
