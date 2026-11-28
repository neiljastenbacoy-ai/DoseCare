export type RootStackParamList = {
  Welcome: undefined;
  Login: undefined;
  CreateAccount: undefined;
  MainTabs: undefined;
  AddMedication: undefined;
  MedicationDetail: { medicationId: string };
  Settings: undefined;
};

export type MainTabParamList = {
  Today: undefined;
  Schedule: undefined;
  History: undefined;
  SettingsTab: undefined;
};
