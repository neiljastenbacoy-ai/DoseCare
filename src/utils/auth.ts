import type { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

export interface AccountProfile {
  id: string;
  name: string;
  email: string;
}

function displayName(user: User): string {
  const metadata = (user.user_metadata ?? {}) as { full_name?: unknown; name?: unknown };
  const fullName =
    typeof metadata.full_name === 'string'
      ? metadata.full_name.trim()
      : typeof metadata.name === 'string'
        ? metadata.name.trim()
        : '';
  if (fullName) return fullName;
  const email = user.email ?? '';
  return email ? email.split('@')[0] : 'Friend';
}

function toProfile(user: User): AccountProfile {
  return {
    id: user.id,
    name: displayName(user),
    email: user.email ?? '',
  };
}

function friendlyAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) return 'Incorrect email or password.';
  if (lower.includes('already registered') || lower.includes('already been registered')) {
    return 'An account already exists for this email. Sign in instead.';
  }
  if (lower.includes('email not confirmed')) return 'Confirm your email address first, then sign in.';
  if (lower.includes('password should be at least')) return 'Password is too short. Use at least 8 characters.';
  if (lower.includes('unable to validate email') || lower.includes('invalid email')) {
    return 'Enter a valid email address.';
  }
  if (lower.includes('rate limit') || lower.includes('too many')) {
    return 'Too many attempts. Wait a moment and try again.';
  }
  if (lower.includes('network') || lower.includes('fetch')) {
    return 'Could not reach the server. Check your connection and try again.';
  }
  return message;
}

export async function signUpAccount(params: {
  name: string;
  email: string;
  password: string;
}): Promise<{ profile: AccountProfile | null; needsEmailConfirmation: boolean }> {
  const { data, error } = await supabase.auth.signUp({
    email: params.email.trim(),
    password: params.password,
    options: {
      data: { full_name: params.name.trim() },
    },
  });

  if (error) throw new Error(friendlyAuthError(error.message));
  if (!data.session || !data.user) {
    return { profile: null, needsEmailConfirmation: true };
  }
  return { profile: toProfile(data.user), needsEmailConfirmation: false };
}

export async function loginAccount(email: string, password: string): Promise<AccountProfile> {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) throw new Error(friendlyAuthError(error.message));
  if (!data.user) throw new Error('Unable to sign in. Please try again.');
  return toProfile(data.user);
}

export async function logoutAccount(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(friendlyAuthError(error.message));
}

export async function getCurrentProfile(): Promise<AccountProfile | null> {
  const { data, error } = await supabase.auth.getSession();
  if (error) return null;
  const user = data.session?.user;
  return user ? toProfile(user) : null;
}
