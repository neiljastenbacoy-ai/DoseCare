import React, { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { TodayScreen } from '../screens/TodayScreen';
import { ScheduleScreen } from '../screens/ScheduleScreen';
import { HistoryScreen } from '../screens/HistoryScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { AddMedicationScreen } from '../screens/AddMedicationScreen';
import { WelcomeScreen } from '../screens/WelcomeScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { CreateAccountScreen } from '../screens/CreateAccountScreen';
import { MedicationDetailScreen } from '../screens/MedicationDetailScreen';
import { useApp } from '../context/AppContext';
import type { AppColors } from '../theme/colors';
import { RootStackParamList, MainTabParamList } from './types';
import { getLocalAccount } from '../utils/auth';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

function MainTabs() {
  const { themeColors: colors } = useApp();
  const styles = createTabStyles(colors);
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          ...styles.tabBar,
        },
        tabBarActiveTintColor: colors.tabActive,
        tabBarInactiveTintColor: colors.tabInactive,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '500',
        },
        tabBarIcon: ({ color, size }) => {
          let icon: keyof typeof Ionicons.glyphMap = 'home';
          if (route.name === 'Today') icon = 'calendar-outline';
          if (route.name === 'Schedule') icon = 'time-outline';
          if (route.name === 'History') icon = 'list-outline';
          if (route.name === 'SettingsTab') icon = 'settings-outline';
          return <Ionicons name={icon} size={22} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Today" component={TodayScreen} options={{ title: 'Today' }} />
      <Tab.Screen name="Schedule" component={ScheduleScreen} options={{ title: 'Schedule' }} />
      <Tab.Screen
        name="History"
        component={HistoryScreen}
        options={{ title: 'History' }}
      />
      <Tab.Screen
        name="SettingsTab"
        component={SettingsScreen}
        options={{ title: 'Settings' }}
      />
    </Tab.Navigator>
  );
}

export function RootNavigator() {
  const { state, themeColors: colors, syncAccountProfile } = useApp();
  const [initialRoute, setInitialRoute] = useState<
    'Welcome' | 'MainTabs' | null
  >(null);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem('@dosecare_session_v1')
      .then(async (session) => {
        const account = session ? await getLocalAccount() : null;
        if (!active) return;
        if (account) {
          syncAccountProfile(account.name);
          setInitialRoute('MainTabs');
          return;
        }
        setInitialRoute('Welcome');
      })
      .catch(() => {
        if (active) setInitialRoute('Welcome');
      });
    return () => {
      active = false;
    };
  }, [syncAccountProfile]);

  if (!initialRoute) return null;

  return (
    <NavigationContainer
      theme={{
        ...(state.settings.theme === 'dark' ? DarkTheme : DefaultTheme),
        colors: {
          ...(state.settings.theme === 'dark' ? DarkTheme.colors : DefaultTheme.colors),
          background: colors.background,
          card: colors.card,
          text: colors.textPrimary,
          border: colors.border,
          primary: colors.primary,
        },
      }}
    >
      <Stack.Navigator
        initialRouteName={initialRoute}
        screenOptions={{ headerShown: false }}
      >
        <Stack.Screen name="Welcome" component={WelcomeScreen} />
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="CreateAccount" component={CreateAccountScreen} />
        <Stack.Screen name="MainTabs" component={MainTabs} />
        <Stack.Screen
          name="AddMedication"
          component={AddMedicationScreen}
          options={{ presentation: 'modal' }}
        />
        <Stack.Screen
          name="MedicationDetail"
          component={MedicationDetailScreen}
          options={{ presentation: 'modal' }}
        />
        <Stack.Screen name="Settings" component={SettingsScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const createTabStyles = (colors: AppColors) => ({
  tabBar: {
    backgroundColor: colors.background,
    borderTopColor: colors.border,
    height: 64,
    paddingBottom: 8,
    paddingTop: 6,
  },
});
