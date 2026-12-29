import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  StatusBar,
  Modal,
  TextInput,
  Alert,
  Share,
  AppState,
  Linking,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useApp, SyncStatus } from '../context/AppContext';
import { spacing, radius } from '../theme/colors';
import { format } from 'date-fns';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { logoutAccount } from '../utils/auth';
import {
  getDoseNotificationPermissionStatus,
  requestDoseNotificationPermission,
} from '../utils/doseNotifications';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const SYNC_LABEL: Record<SyncStatus, string> = {
  signed_out: 'Signed out',
  loading: 'Loading...',
  syncing: 'Syncing...',
  synced: 'Synced',
  error: 'Offline',
};

export function SettingsScreen() {
  const { state, dispatch, setActivePatient, updateSettings, themeColors: colors, syncStatus, syncError } = useApp();
  const styles = createStyles(colors);
  const navigation = useNavigation<Nav>();
  const { settings, patients } = state;
  const [clockNow, setClockNow] = useState(() => new Date());
  const [patientModal, setPatientModal] = useState<{ mode: 'add' | 'edit'; id?: string } | null>(null);
  const [patientName, setPatientName] = useState('');
  const [patientRelation, setPatientRelation] = useState<'Me' | 'Family' | 'Other'>('Me');
  const [notificationPermissionGranted, setNotificationPermissionGranted] = useState<boolean | null>(null);

  useEffect(() => {
    const updateClock = () => setClockNow(new Date());
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let mounted = true;
    const refreshPermission = () => {
      getDoseNotificationPermissionStatus()
        .then((granted) => {
          if (mounted) setNotificationPermissionGranted(granted);
        })
        .catch((error: unknown) => {
          console.error('Unable to check notification permission.', error);
          if (mounted) setNotificationPermissionGranted(false);
        });
    };

    refreshPermission();
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') refreshPermission();
    });
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  const enableNotifications = async () => {
    try {
      const granted = await requestDoseNotificationPermission();
      setNotificationPermissionGranted(granted);
      if (granted) {
        updateSettings({ notificationsEnabled: true });
        return;
      }

      Alert.alert(
        'Notification permission needed',
        'Allow DoseCare notifications in your device settings to receive dose reminders.',
        [
          { text: 'Not now', style: 'cancel' },
          {
            text: 'Open settings',
            onPress: openNotificationSettings,
          },
        ]
      );
    } catch (error) {
      console.error('Unable to enable dose notifications.', error);
      Alert.alert('Notifications unavailable', 'DoseCare could not enable device notifications.');
    }
  };

  const openNotificationSettings = () => {
    Linking.openSettings().catch((error: unknown) => {
      console.error('Unable to open device settings.', error);
      Alert.alert('Could not open settings', 'Open DoseCare notification settings on your device.');
    });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle={settings.theme === 'dark' ? 'light-content' : 'dark-content'} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.pageLabel}>PREFERENCES & DATA</Text>
        <Text style={styles.pageTitle}>Settings</Text>

        {/* Patient profiles */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Patient profiles</Text>
            <TouchableOpacity
              style={styles.addLink}
              onPress={() => {
                setPatientName('');
                setPatientRelation('Family');
                setPatientModal({ mode: 'add' });
              }}
            >
              <Ionicons name="add" size={18} color={colors.primary} />
              <Text style={styles.addLinkText}>Add</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.cardSub}>Choose whose care plan you are viewing.</Text>

          {patients.map((p) => (
            <View key={p.id} style={styles.patientRow}>
              <View style={[styles.avatar, p.isActive && styles.avatarActive]}>
                <Text style={styles.avatarText}>{p.initials}</Text>
              </View>
              <View style={styles.patientInfo}>
                <Text style={styles.patientName}>{p.name}</Text>
                <Text style={styles.patientRel}>{p.relation}</Text>
              </View>
              {p.isActive && (
                <View style={styles.activeBadge}>
                  <Text style={styles.activeBadgeText}>ACTIVE</Text>
                </View>
              )}
              <TouchableOpacity
                onPress={() => setActivePatient(p.id)}
              >
                <Text style={styles.editLink}>Use</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  setPatientName(p.name);
                  setPatientRelation(p.relation);
                  setPatientModal({ mode: 'edit', id: p.id });
                }}
              >
                <Text style={styles.editLink}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => Alert.alert(
                  'Delete patient',
                  `Delete ${p.name} and this profile?`,
                  [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Delete',
                      style: 'destructive',
                      onPress: () => {
                        dispatch({ type: 'DELETE_PATIENT', id: p.id });
                      },
                    },
                  ]
                )}
              >
                <Text style={styles.deleteLink}>Delete</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>

        {/* Live clock */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Live clock</Text>
          <Text style={styles.cardSub}>
            Uses the current date and time from this device.
          </Text>
          <Text style={styles.fieldLabel}>Current date and time</Text>
          <View style={styles.clockBox}>
            <Text style={styles.clockValue}>
              {format(clockNow, settings.timeFormat === '24h' ? 'dd/MM/yyyy HH:mm:ss' : 'dd/MM/yyyy hh:mm:ss a')}
            </Text>
            <View style={styles.liveBadge}>
              <View style={styles.liveBadgeDot} />
              <Text style={styles.liveBadgeText}>LIVE</Text>
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Medication notifications</Text>
          <Text style={styles.cardSub}>
            Schedule device alerts for medications with reminders enabled.
          </Text>
          {Platform.OS === 'web' ? (
            <Text style={styles.notificationNote}>
              Device notifications are available in the iOS and Android apps.
            </Text>
          ) : (
            <>
              <View style={styles.switchRow}>
                <Text style={styles.notificationSwitchLabel}>Enable dose notifications</Text>
                <Switch
                  accessibilityLabel="Enable dose notifications"
                  value={settings.notificationsEnabled}
                  disabled={notificationPermissionGranted === null}
                  onValueChange={(enabled) => {
                    if (enabled) {
                      void enableNotifications();
                    } else {
                      updateSettings({ notificationsEnabled: false });
                    }
                  }}
                  trackColor={{ true: colors.primary, false: colors.border }}
                  thumbColor={colors.white}
                />
              </View>
              {settings.notificationsEnabled && notificationPermissionGranted === false && (
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={openNotificationSettings}
                >
                  <Text style={styles.permissionWarning}>
                    Notifications are blocked. Open device settings to allow them.
                  </Text>
                </TouchableOpacity>
              )}
              {settings.notificationsEnabled && notificationPermissionGranted && (
                <>
                  {Platform.OS === 'ios' ? (
                    <View style={styles.switchRow}>
                      <Text style={styles.notificationSwitchLabel}>Play notification sound</Text>
                      <Switch
                        accessibilityLabel="Play notification sound"
                        value={settings.soundEnabled}
                        onValueChange={(soundEnabled) => updateSettings({ soundEnabled })}
                        trackColor={{ true: colors.primary, false: colors.border }}
                        thumbColor={colors.white}
                      />
                    </View>
                  ) : (
                    <Text style={styles.notificationNote}>
                      Notification sound is controlled by Android notification settings.
                    </Text>
                  )}
                  {Platform.OS === 'android' ? (
                    <Text style={styles.notificationNote}>
                      Sound and vibration follow your Android notification settings.
                    </Text>
                  ) : (
                    <Text style={styles.notificationNote}>
                      Vibration follows your iPhone notification settings.
                    </Text>
                  )}
                  <Text style={styles.notificationNote}>
                    DoseCare queues up to the next 60 dose alerts and refreshes them when you reopen the app. Focus, silent mode, and battery settings can affect delivery.
                  </Text>
                  <Text style={styles.notificationNote}>
                    Alerts include medication names. Adjust lock-screen previews in your device settings.
                  </Text>
                </>
              )}
            </>
          )}
        </View>

        {/* Appearance */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Appearance</Text>
          <View style={styles.themeRow}>
            <TouchableOpacity
              style={[
                styles.themeOption,
                settings.theme === 'light' && styles.themeOptionActive,
              ]}
              onPress={() => updateSettings({ theme: 'light' })}
            >
              <View style={[styles.themeSwatch, { backgroundColor: '#F5F3EF' }]} />
              <Text style={styles.themeLabel}>Light</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.themeOption,
                settings.theme === 'dark' && styles.themeOptionActive,
              ]}
              onPress={() => updateSettings({ theme: 'dark' })}
            >
              <View style={[styles.themeSwatch, { backgroundColor: '#1A2A2E' }]} />
              <Text style={styles.themeLabel}>Dark</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.fieldRow}>
            <Text style={styles.switchLabel}>Time format</Text>
            <TouchableOpacity
              onPress={() =>
                updateSettings({
                  timeFormat: settings.timeFormat === '12h' ? '24h' : '12h',
                })
              }
            >
              <Text style={styles.fieldValue}>
                {settings.timeFormat === '12h' ? '12-hour' : '24-hour'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Data */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Data</Text>
          <Text style={styles.cardSub}>
            Your care plans are backed up to your Supabase account.
          </Text>
          <View style={styles.syncStatusRow}>
            <Ionicons
              name={
                syncStatus === 'error'
                  ? 'cloud-offline-outline'
                  : syncStatus === 'synced'
                    ? 'cloud-done-outline'
                    : 'cloud-outline'
              }
              size={18}
              color={syncStatus === 'error' ? colors.error : colors.primary}
            />
            <Text style={styles.dataBtnText}>Cloud database</Text>
            <Text
              style={[
                styles.syncStateText,
                syncStatus === 'error' && styles.syncStateTextError,
              ]}
            >
              {SYNC_LABEL[syncStatus]}
            </Text>
          </View>
          {syncStatus === 'error' && syncError ? (
            <Text style={styles.syncErrorText}>{syncError}</Text>
          ) : null}
          <TouchableOpacity
            style={styles.dataBtn}
            onPress={async () => {
              const payload = JSON.stringify(state, null, 2);
              await Share.share({ title: 'DoseCare data export', message: payload });
            }}
          >
            <Ionicons name="download-outline" size={18} color={colors.primary} />
            <Text style={styles.dataBtnText}>Export all data</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.dataBtn, styles.signOutBtn]}
            onPress={async () => {
              try {
                await logoutAccount();
                dispatch({ type: 'RESET' });
                navigation.reset({ index: 0, routes: [{ name: 'Welcome' }] });
              } catch (error) {
                Alert.alert(
                  'Unable to sign out',
                  error instanceof Error ? error.message : 'Please try again.'
                );
              }
            }}
          >
            <Ionicons name="log-out-outline" size={18} color={colors.error} />
            <Text style={styles.signOutText}>Sign out</Text>
          </TouchableOpacity>
        </View>

        <Modal
          visible={patientModal !== null}
          transparent
          animationType="fade"
          onRequestClose={() => setPatientModal(null)}
        >
          <View style={styles.modalBackdrop}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>
                {patientModal?.mode === 'edit' ? 'Edit patient' : 'Add patient'}
              </Text>
              <Text style={styles.modalLabel}>Name</Text>
              <TextInput
                value={patientName}
                onChangeText={setPatientName}
                placeholder="Patient name"
                style={styles.modalInput}
                autoFocus
              />
              <Text style={styles.modalLabel}>Relationship</Text>
              <View style={styles.relationRow}>
                {(['Me', 'Family', 'Other'] as const).map((relation) => (
                  <TouchableOpacity
                    key={relation}
                    style={[
                      styles.relationChip,
                      patientRelation === relation && styles.relationChipActive,
                    ]}
                    onPress={() => setPatientRelation(relation)}
                  >
                    <Text
                      style={[
                        styles.relationText,
                        patientRelation === relation && styles.relationTextActive,
                      ]}
                    >
                      {relation}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.modalCancel}
                  onPress={() => setPatientModal(null)}
                >
                  <Text style={styles.modalCancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.modalSave}
                  onPress={() => {
                    const name = patientName.trim();
                    if (!name) {
                      Alert.alert('Name required', 'Enter a patient name.');
                      return;
                    }
                    const initials = name
                      .split(' ')
                      .filter(Boolean)
                      .slice(0, 2)
                      .map((part) => part[0].toUpperCase())
                      .join('');
                    if (patientModal?.mode === 'edit' && patientModal.id) {
                      dispatch({
                        type: 'UPDATE_PATIENT',
                        id: patientModal.id,
                        updates: { name, initials, relation: patientRelation },
                      });
                    } else {
                      dispatch({
                        type: 'ADD_PATIENT',
                        patient: {
                          name,
                          initials,
                          relation: patientRelation,
                          isActive: false,
                        },
                      });
                    }
                    setPatientModal(null);
                  }}
                >
                  <Text style={styles.modalSaveText}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        <View style={styles.disclaimer}>
          <Text style={styles.disclaimerText}>
            For personal organization only. Follow your prescriber's instructions; this app does not replace professional medical advice.
          </Text>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (colors: import('../theme/colors').AppColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingHorizontal: spacing.md, paddingTop: 8 },
  pageLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
    letterSpacing: 0.8,
  },
  pageTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 20,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  cardSub: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
    marginBottom: 12,
  },
  addLink: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  addLinkText: { color: colors.primary, fontWeight: '600', fontSize: 14 },
  patientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarActive: { backgroundColor: colors.primary },
  avatarText: { color: colors.white, fontWeight: '700', fontSize: 13 },
  patientInfo: { flex: 1 },
  patientName: { fontSize: 15, fontWeight: '600', color: colors.textPrimary },
  patientRel: { fontSize: 12, color: colors.textSecondary },
  activeBadge: {
    backgroundColor: colors.backgroundSecondary,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginRight: 8,
  },
  activeBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primary,
  },
  editLink: { color: colors.primary, fontSize: 13, marginRight: 12 },
  deleteLink: { color: colors.error, fontSize: 13 },
  fieldLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 6,
  },
  clockBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background,
    borderRadius: radius.md,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
  },
  clockValue: { fontSize: 15, color: colors.textPrimary },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  liveBadgeDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.primary,
    marginRight: 5,
  },
  liveBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primary,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
  },
  switchLabel: { fontSize: 15, color: colors.textPrimary },
  notificationSwitchLabel: {
    flex: 1,
    paddingRight: 12,
    fontSize: 15,
    color: colors.textPrimary,
  },
  notificationNote: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.textSecondary,
    marginTop: 6,
  },
  permissionWarning: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.error,
    marginTop: 8,
  },
  fieldRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
  },
  fieldValue: { fontSize: 14, color: colors.textSecondary },
  themeRow: { flexDirection: 'row', gap: 12, marginBottom: 8 },
  themeOption: {
    flex: 1,
    alignItems: 'center',
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.border,
  },
  themeOptionActive: { borderColor: colors.primary },
  themeSwatch: {
    width: 48,
    height: 32,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  themeLabel: { fontSize: 13, fontWeight: '600', color: colors.textPrimary },
  dataBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: 14,
    marginBottom: 10,
  },
  dataBtnText: { fontSize: 15, fontWeight: '600', color: colors.primary },
  syncStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: 14,
    paddingHorizontal: 14,
    marginBottom: 10,
  },
  syncStateText: { marginLeft: 'auto', fontSize: 13, fontWeight: '700', color: colors.primary },
  syncStateTextError: { color: colors.error },
  syncErrorText: { fontSize: 12, lineHeight: 18, color: colors.error, marginBottom: 10 },
  signOutBtn: {
    borderColor: colors.overdueBg,
    backgroundColor: colors.overdueBg,
  },
  signOutText: { fontSize: 15, fontWeight: '600', color: colors.error },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,28,30,0.55)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    padding: spacing.lg,
  },
  modalTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 16,
  },
  modalLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
    marginBottom: 7,
    marginTop: 8,
  },
  modalInput: {
    height: 52,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    paddingHorizontal: 14,
    color: colors.textPrimary,
  },
  relationRow: { flexDirection: 'row', gap: 8 },
  relationChip: {
    flex: 1,
    height: 42,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  relationChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  relationText: { fontSize: 13, color: colors.textSecondary },
  relationTextActive: { color: colors.white, fontWeight: '700' },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 20 },
  modalCancel: {
    flex: 1,
    height: 50,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelText: { color: colors.textPrimary, fontWeight: '700' },
  modalSave: {
    flex: 1,
    height: 50,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSaveText: { color: colors.white, fontWeight: '700' },
  dangerBtn: {
    backgroundColor: colors.overdueBg,
    borderColor: colors.overdueBg,
  },
  dangerText: { fontSize: 15, fontWeight: '600', color: colors.error },
  disclaimer: {
    backgroundColor: colors.dueSoonBg,
    borderRadius: radius.md,
    padding: 14,
    borderLeftWidth: 3,
    borderLeftColor: colors.warning,
    marginTop: 8,
  },
  disclaimerText: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 18,
  },
});
