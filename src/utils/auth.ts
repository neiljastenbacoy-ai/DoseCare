import AsyncStorage from '@react-native-async-storage/async-storage';

const ACCOUNT_KEY = '@dosecare_account_v1';
const SESSION_KEY = '@dosecare_session_v1';

export interface LocalAccount {
  name: string;
  email: string;
  password: string;
}

export async function createLocalAccount(account: LocalAccount): Promise<void> {
  await AsyncStorage.setItem(ACCOUNT_KEY, JSON.stringify(account));
  await AsyncStorage.setItem(SESSION_KEY, JSON.stringify({ email: account.email }));
}

export async function getLocalAccount(): Promise<LocalAccount | null> {
  const raw = await AsyncStorage.getItem(ACCOUNT_KEY);
  return raw ? (JSON.parse(raw) as LocalAccount) : null;
}

export async function loginLocalAccount(email: string, password: string): Promise<LocalAccount> {
  const account = await getLocalAccount();
  if (!account) throw new Error('No account found on this device.');
  if (account.email.toLowerCase() !== email.trim().toLowerCase()) {
    throw new Error('No account matches this email.');
  }
  if (account.password !== password) {
    throw new Error('Incorrect password.');
  }

  await AsyncStorage.setItem(SESSION_KEY, JSON.stringify({ email: account.email }));
  return account;
}

export async function logoutLocalAccount(): Promise<void> {
  await AsyncStorage.removeItem(SESSION_KEY);
}
