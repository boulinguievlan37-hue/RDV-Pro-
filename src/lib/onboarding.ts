import type { UserProfile } from '../types.ts';

export interface PendingEmailsDraft {
  personalEmail: string;
  companyEmail: string;
}

export type OnboardingScreenStep = 'splash' | 'welcome' | 'register_choice' | 'login';

export type OnboardingTransitionAction =
  | 'auto_advance'
  | 'continue'
  | 'back'
  | 'choose_login'
  | 'choose_register';

export function resolveOnboardingTransition(
  current: OnboardingScreenStep,
  action: OnboardingTransitionAction,
): OnboardingScreenStep {
  if (current === 'splash') {
    if (action === 'auto_advance' || action === 'continue') return 'welcome';
    if (action === 'choose_login') return 'login';
    if (action === 'choose_register') return 'register_choice';
    return 'splash';
  }
  if (current === 'welcome') {
    if (action === 'back') return 'splash';
    if (action === 'choose_login') return 'login';
    if (action === 'choose_register') return 'register_choice';
    return 'welcome';
  }
  if (current === 'register_choice') {
    if (action === 'back') return 'welcome';
    if (action === 'choose_login') return 'login';
    return 'register_choice';
  }
  if (current === 'login') {
    if (action === 'back') return 'welcome';
    if (action === 'choose_register') return 'register_choice';
    return 'login';
  }
  return current;
}

export function validatePasswordStrength(password: string): string | null {
  if (!password || password.length < 6) {
    return 'Le mot de passe doit contenir au moins 6 caractères.';
  }
  if (password.length > 128) {
    return 'Le mot de passe est trop long (128 caractères maximum).';
  }
  return null;
}

export interface FormattedFirebaseAuthError {
  message: string;
  needsEmailProviderSetup: boolean;
  needsFacebookProviderSetup: boolean;
}

export function formatFirebaseAuthError(
  err: unknown,
  provider: 'email' | 'google' | 'facebook' = 'email',
): FormattedFirebaseAuthError {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';
  const rawMessage = err instanceof Error ? err.message : String(err ?? '');

  if (code === 'auth/operation-not-allowed' || rawMessage.includes('operation-not-allowed')) {
    if (provider === 'facebook') {
      return {
        needsEmailProviderSetup: false,
        needsFacebookProviderSetup: true,
        message:
          'La connexion avec Facebook doit d’abord être activée dans la console Firebase (Authentication → Sign-in method → Facebook).',
      };
    }
    return {
      needsEmailProviderSetup: true,
      needsFacebookProviderSetup: false,
      message:
        'La connexion par E-mail / Mot de passe doit d’abord être activée dans la console Firebase (Authentication → Sign-in method → E-mail/Mot de passe).',
    };
  }
  if (
    code === 'auth/account-exists-with-different-credential' ||
    rawMessage.includes('account-exists-with-different-credential')
  ) {
    return {
      needsEmailProviderSetup: false,
      needsFacebookProviderSetup: false,
      message:
        'Un compte existe déjà avec la même adresse e-mail via Google. Connectez-vous avec Google.',
    };
  }
  if (code === 'auth/unauthorized-domain' || rawMessage.includes('unauthorized-domain')) {
    return {
      needsEmailProviderSetup: false,
      needsFacebookProviderSetup: provider === 'facebook',
      message:
        'Ce domaine doit être autorisé dans Firebase Authentication (Settings → Authorized domains).',
    };
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found' ||
    rawMessage.includes('invalid-credential')
  ) {
    return {
      needsEmailProviderSetup: false,
      needsFacebookProviderSetup: false,
      message: 'Adresse e-mail ou mot de passe incorrect. Vérifiez vos identifiants.',
    };
  }
  if (code === 'auth/email-already-in-use' || rawMessage.includes('email-already-in-use')) {
    return {
      needsEmailProviderSetup: false,
      needsFacebookProviderSetup: false,
      message:
        'Un compte existe déjà avec cette adresse e-mail. Connectez-vous depuis l’écran Connexion.',
    };
  }
  if (code === 'auth/weak-password' || rawMessage.includes('weak-password')) {
    return {
      needsEmailProviderSetup: false,
      needsFacebookProviderSetup: false,
      message: 'Mot de passe trop faible : saisissez au moins 6 caractères.',
    };
  }
  if (code === 'auth/invalid-email' || rawMessage.includes('invalid-email')) {
    return {
      needsEmailProviderSetup: false,
      needsFacebookProviderSetup: false,
      message: 'L’adresse e-mail saisie n’est pas valide.',
    };
  }
  if (code === 'auth/too-many-requests' || rawMessage.includes('too-many-requests')) {
    return {
      needsEmailProviderSetup: false,
      needsFacebookProviderSetup: false,
      message: 'Trop de tentatives. Patientez quelques instants avant de réessayer.',
    };
  }
  if (code === 'auth/popup-closed-by-user' || rawMessage.includes('popup-closed-by-user')) {
    return {
      needsEmailProviderSetup: false,
      needsFacebookProviderSetup: false,
      message:
        provider === 'facebook'
          ? 'La fenêtre de connexion Facebook a été fermée avant la validation.'
          : 'La fenêtre de connexion Google a été fermée avant la validation.',
    };
  }
  if (code === 'auth/network-request-failed') {
    return {
      needsEmailProviderSetup: false,
      needsFacebookProviderSetup: false,
      message: 'Erreur réseau lors de la connexion. Vérifiez votre connexion Internet.',
    };
  }

  return {
    needsEmailProviderSetup: false,
    needsFacebookProviderSetup: false,
    message:
      rawMessage && !rawMessage.startsWith('Firebase:')
        ? rawMessage
        : 'Impossible de finaliser l’authentification. Réessayez.',
  };
}

const PENDING_EMAILS_STORAGE_KEY = 'rdvpro.pendingEmails.v1';

export function isValidEmailAddress(raw: string | null | undefined): boolean {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed || trimmed.length > 120) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

export function sanitizePendingEmails(input?: {
  personalEmail?: string | null;
  companyEmail?: string | null;
}): PendingEmailsDraft {
  return {
    personalEmail: String(input?.personalEmail ?? '').trim().slice(0, 120),
    companyEmail: String(input?.companyEmail ?? '').trim().slice(0, 120),
  };
}

export function loadPendingEmails(): PendingEmailsDraft {
  if (typeof window === 'undefined') {
    return { personalEmail: '', companyEmail: '' };
  }
  try {
    const raw = window.sessionStorage.getItem(PENDING_EMAILS_STORAGE_KEY);
    if (!raw) return { personalEmail: '', companyEmail: '' };
    const parsed = JSON.parse(raw) as Partial<PendingEmailsDraft>;
    return sanitizePendingEmails(parsed);
  } catch {
    return { personalEmail: '', companyEmail: '' };
  }
}

export function savePendingEmails(draft: PendingEmailsDraft): void {
  if (typeof window === 'undefined') return;
  try {
    const clean = sanitizePendingEmails(draft);
    if (!clean.personalEmail && !clean.companyEmail) {
      window.sessionStorage.removeItem(PENDING_EMAILS_STORAGE_KEY);
      return;
    }
    window.sessionStorage.setItem(PENDING_EMAILS_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Ignore storage quota / privacy mode failures
  }
}

export function clearPendingEmails(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(PENDING_EMAILS_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function mergeEmailsIntoProfile(
  base: UserProfile,
  pending: PendingEmailsDraft,
  googleEmail?: string | null,
): UserProfile {
  const cleanPending = sanitizePendingEmails(pending);
  const safeGoogleEmail = String(googleEmail ?? '').trim().slice(0, 120);
  const personalEmail =
    cleanPending.personalEmail || base.personalEmail || base.email || safeGoogleEmail;
  const companyEmail = cleanPending.companyEmail || base.companyEmail || '';
  const primaryEmail = personalEmail || companyEmail || base.email || safeGoogleEmail;

  return {
    ...base,
    email: primaryEmail,
    personalEmail,
    companyEmail,
  };
}

export function resolvePostAuthDestination(
  profile: UserProfile | null | undefined,
): '/company' | '/client' | '/' {
  if (!profile || !profile.onboardingCompleted) {
    return '/';
  }
  if (profile.accountType === 'company') {
    return '/company';
  }
  if (profile.accountType === 'client') {
    return '/client';
  }
  return '/';
}

export type PendingAccountIntent = 'company' | 'client' | null;

const PENDING_INTENT_STORAGE_KEY = 'rdvpro.pendingIntent.v1';

export function loadPendingAccountIntent(): PendingAccountIntent {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(PENDING_INTENT_STORAGE_KEY);
    return raw === 'company' || raw === 'client' ? raw : null;
  } catch {
    return null;
  }
}

export function savePendingAccountIntent(intent: PendingAccountIntent): void {
  if (typeof window === 'undefined') return;
  try {
    if (!intent) {
      window.sessionStorage.removeItem(PENDING_INTENT_STORAGE_KEY);
      return;
    }
    window.sessionStorage.setItem(PENDING_INTENT_STORAGE_KEY, intent);
  } catch {
    // Ignore storage failures
  }
}

export function clearPendingAccountIntent(): void {
  savePendingAccountIntent(null);
}

export interface PendingCompanyRegistrationDraft {
  name: string;
  sector: string;
  city: string;
  locality: string;
  country: string;
  address: string;
  latitude: number;
  longitude: number;
  publicPhone: string;
  contactEmail: string;
  personalEmail?: string;
  logoUrl?: string | null;
}

export interface PendingClientRegistrationDraft {
  displayName: string;
  personalEmail: string;
  companyEmail?: string;
  phone: string;
  country: string;
  city: string;
  profession: string;
  photoUrl?: string | null;
}

export type PendingRegistrationDraft =
  | { kind: 'company'; data: PendingCompanyRegistrationDraft }
  | { kind: 'client'; data: PendingClientRegistrationDraft };

const PENDING_REGISTRATION_STORAGE_KEY = 'rdvpro.pendingRegistration.v1';

export function savePendingRegistrationDraft(draft: PendingRegistrationDraft | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!draft) {
      window.sessionStorage.removeItem(PENDING_REGISTRATION_STORAGE_KEY);
      return;
    }
    window.sessionStorage.setItem(PENDING_REGISTRATION_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // Retry without inline image payload if sessionStorage quota is tight
    try {
      if (draft?.kind === 'company') {
        window.sessionStorage.setItem(
          PENDING_REGISTRATION_STORAGE_KEY,
          JSON.stringify({ kind: 'company', data: { ...draft.data, logoUrl: null } }),
        );
      } else if (draft?.kind === 'client') {
        window.sessionStorage.setItem(
          PENDING_REGISTRATION_STORAGE_KEY,
          JSON.stringify({ kind: 'client', data: { ...draft.data, photoUrl: null } }),
        );
      }
    } catch {
      // Ignore
    }
  }
}

export function loadPendingRegistrationDraft(): PendingRegistrationDraft | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(PENDING_REGISTRATION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingRegistrationDraft>;
    if (
      (parsed.kind === 'company' || parsed.kind === 'client') &&
      parsed.data &&
      typeof parsed.data === 'object'
    ) {
      return parsed as PendingRegistrationDraft;
    }
    return null;
  } catch {
    return null;
  }
}

export function clearPendingRegistrationDraft(): void {
  savePendingRegistrationDraft(null);
}
