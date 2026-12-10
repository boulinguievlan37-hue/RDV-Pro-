import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  reauthenticateWithPopup,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile as updateFirebaseAuthProfile,
  type User,
} from 'firebase/auth';
import type { UserProfile } from '../types.ts';
import { auth, facebookProvider, googleProvider } from '../lib/firebase.ts';
import {
  createCompanyRecord,
  deleteOwnUserAccount,
  loadUserProfileDocs,
  saveUserProfileDocs,
} from '../lib/firestoreStore.ts';
import {
  clearPendingAccountIntent,
  clearPendingEmails,
  clearPendingRegistrationDraft,
  formatFirebaseAuthError,
  loadPendingEmails,
  loadPendingRegistrationDraft,
  mergeEmailsIntoProfile,
  savePendingEmails,
  sanitizePendingEmails,
  type PendingEmailsDraft,
  type PendingRegistrationDraft,
} from '../lib/onboarding.ts';
import {
  clearPrivatePlanningCaches,
  loadCachedUserProfile,
  saveCachedUserProfile,
} from '../lib/planningCache.ts';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  profile: UserProfile | null;
  authError: string | null;
  needsEmailProviderSetup: boolean;
  needsFacebookProviderSetup: boolean;
  clearAuthError: () => void;
  pendingEmails: PendingEmailsDraft;
  setPendingEmails: (draft: PendingEmailsDraft) => void;
  signInWithGoogle: (emails?: Partial<PendingEmailsDraft>) => Promise<User | null>;
  signInWithFacebook: (emails?: Partial<PendingEmailsDraft>) => Promise<User | null>;
  signInWithEmailPassword: (email: string, password: string) => Promise<User | null>;
  signUpWithEmailPassword: (
    email: string,
    password: string,
    displayName?: string,
  ) => Promise<User | null>;
  resetPasswordByEmail: (email: string) => Promise<boolean>;
  logout: () => Promise<void>;
  updateProfile: (next: UserProfile) => Promise<void>;
  deleteMyAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function finalizePendingRegistration(
  firebaseUser: User,
  baseProfile: UserProfile,
  draft: PendingRegistrationDraft,
): Promise<UserProfile> {
  if (draft.kind === 'company') {
    const companyEmail = (
      draft.data.contactEmail ||
      baseProfile.companyEmail ||
      firebaseUser.email ||
      ''
    ).trim();
    const personalEmail = (
      draft.data.personalEmail ||
      baseProfile.personalEmail ||
      firebaseUser.email ||
      companyEmail
    ).trim();

    const createdId = await createCompanyRecord(firebaseUser.uid, {
      name: draft.data.name,
      sector: draft.data.sector,
      city: draft.data.city,
      locality: draft.data.locality,
      country: draft.data.country,
      address: draft.data.address,
      latitude: draft.data.latitude,
      longitude: draft.data.longitude,
      publicPhone: draft.data.publicPhone,
      contactEmail: companyEmail,
      openingDays: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'],
      openingTime: '08:00',
      closingTime: '18:30',
      averageDuration: 30,
      ownerDisplayName: baseProfile.displayName || firebaseUser.displayName || draft.data.name,
      logoUrl: draft.data.logoUrl ?? null,
    });

    const completed: UserProfile = {
      ...baseProfile,
      uid: firebaseUser.uid,
      displayName: baseProfile.displayName || firebaseUser.displayName || draft.data.name,
      email: personalEmail || companyEmail,
      personalEmail,
      companyEmail,
      phone: draft.data.publicPhone || baseProfile.phone,
      city: draft.data.city || draft.data.locality || baseProfile.city,
      country: draft.data.country || baseProfile.country,
      accountType: 'company',
      onboardingCompleted: true,
      activeCompanyId: createdId,
    };
    await saveUserProfileDocs(completed);
    return completed;
  }

  const personalEmail = (
    draft.data.personalEmail ||
    baseProfile.personalEmail ||
    firebaseUser.email ||
    ''
  ).trim();
  const companyEmail = (draft.data.companyEmail || baseProfile.companyEmail || '').trim();

  const completed: UserProfile = {
    ...baseProfile,
    uid: firebaseUser.uid,
    displayName: draft.data.displayName.trim() || baseProfile.displayName || 'Client RDV Pro',
    profession: draft.data.profession.trim() || 'Particulier',
    city: draft.data.city.trim() || 'Libreville',
    country: draft.data.country.trim() || 'Gabon',
    email: personalEmail,
    personalEmail,
    companyEmail,
    phone: draft.data.phone.trim() || '+241 06 12 34 56',
    photoUrl: draft.data.photoUrl ?? baseProfile.photoUrl ?? firebaseUser.photoURL ?? null,
    accountType: 'client',
    onboardingCompleted: true,
    activeCompanyId: null,
  };
  await saveUserProfileDocs(completed);
  return completed;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [needsEmailProviderSetup, setNeedsEmailProviderSetup] = useState(false);
  const [needsFacebookProviderSetup, setNeedsFacebookProviderSetup] = useState(false);
  const [pendingEmails, setPendingEmailsState] = useState<PendingEmailsDraft>(() =>
    loadPendingEmails(),
  );

  const clearAuthError = () => {
    setAuthError(null);
    setNeedsEmailProviderSetup(false);
    setNeedsFacebookProviderSetup(false);
  };

  const setPendingEmails = (draft: PendingEmailsDraft) => {
    const clean = sanitizePendingEmails(draft);
    setPendingEmailsState(clean);
    savePendingEmails(clean);
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthError(null);
      setNeedsEmailProviderSetup(false);
      setNeedsFacebookProviderSetup(false);

      if (firebaseUser) {
        try {
          const loadedProfile = await loadUserProfileDocs(firebaseUser);
          const pending = loadPendingEmails();
          const hasPendingEmails = Boolean(pending.personalEmail || pending.companyEmail);
          let resolvedProfile = mergeEmailsIntoProfile(
            loadedProfile,
            pending,
            firebaseUser.email,
          );

          const pendingDraft = loadPendingRegistrationDraft();
          if (pendingDraft) {
            if (!resolvedProfile.onboardingCompleted) {
              resolvedProfile = await finalizePendingRegistration(
                firebaseUser,
                resolvedProfile,
                pendingDraft,
              );
            }
            clearPendingRegistrationDraft();
          } else if (hasPendingEmails) {
            await saveUserProfileDocs(resolvedProfile);
          }

          if (hasPendingEmails) {
            clearPendingEmails();
            setPendingEmailsState({ personalEmail: '', companyEmail: '' });
          }

          saveCachedUserProfile(resolvedProfile);
          setProfile(resolvedProfile);
        } catch (err) {
          console.error('Auth initialization error:', err);
          const cachedProfile = loadCachedUserProfile(firebaseUser.uid);
          if (cachedProfile) {
            setProfile(cachedProfile);
          } else {
            setAuthError(
              err instanceof Error
                ? err.message
                : 'Impossible de charger ou créer votre profil RDV Pro.',
            );
            const pending = loadPendingEmails();
            setProfile(
              mergeEmailsIntoProfile(
                {
                  uid: firebaseUser.uid,
                  displayName: firebaseUser.displayName ?? 'Utilisateur RDV Pro',
                  profession: 'Particulier',
                  city: 'Libreville',
                  country: 'Gabon',
                  email: firebaseUser.email ?? '',
                  phone: '+241 06 12 34 56',
                  accountType: null,
                  onboardingCompleted: false,
                  activeCompanyId: null,
                },
                pending,
                firebaseUser.email,
              ),
            );
          }
        }
      } else {
        setProfile(null);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const signInWithGoogle = async (emails?: Partial<PendingEmailsDraft>): Promise<User | null> => {
    setAuthError(null);
    setNeedsEmailProviderSetup(false);
    setNeedsFacebookProviderSetup(false);
    if (emails) {
      setPendingEmails(sanitizePendingEmails(emails));
    }
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      return cred.user;
    } catch (err) {
      const formatted = formatFirebaseAuthError(err, 'google');
      setAuthError(formatted.message);
      setNeedsEmailProviderSetup(formatted.needsEmailProviderSetup);
      setNeedsFacebookProviderSetup(formatted.needsFacebookProviderSetup);
      return null;
    }
  };

  const signInWithFacebook = async (
    emails?: Partial<PendingEmailsDraft>,
  ): Promise<User | null> => {
    setAuthError(null);
    setNeedsEmailProviderSetup(false);
    setNeedsFacebookProviderSetup(false);
    if (emails) {
      setPendingEmails(sanitizePendingEmails(emails));
    }
    try {
      const cred = await signInWithPopup(auth, facebookProvider);
      return cred.user;
    } catch (err) {
      const formatted = formatFirebaseAuthError(err, 'facebook');
      setAuthError(formatted.message);
      setNeedsEmailProviderSetup(formatted.needsEmailProviderSetup);
      setNeedsFacebookProviderSetup(formatted.needsFacebookProviderSetup);
      return null;
    }
  };

  const signInWithEmailPassword = async (
    email: string,
    password: string,
  ): Promise<User | null> => {
    setAuthError(null);
    setNeedsEmailProviderSetup(false);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      return cred.user;
    } catch (err) {
      const formatted = formatFirebaseAuthError(err);
      setAuthError(formatted.message);
      setNeedsEmailProviderSetup(formatted.needsEmailProviderSetup);
      return null;
    }
  };

  const signUpWithEmailPassword = async (
    email: string,
    password: string,
    displayName?: string,
  ): Promise<User | null> => {
    setAuthError(null);
    setNeedsEmailProviderSetup(false);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (displayName && displayName.trim()) {
        try {
          await updateFirebaseAuthProfile(cred.user, {
            displayName: displayName.trim().slice(0, 100),
          });
        } catch {
          // Non-blocking displayName update
        }
      }
      return cred.user;
    } catch (err) {
      const formatted = formatFirebaseAuthError(err);
      setAuthError(formatted.message);
      setNeedsEmailProviderSetup(formatted.needsEmailProviderSetup);
      return null;
    }
  };

  const resetPasswordByEmail = async (email: string): Promise<boolean> => {
    setAuthError(null);
    setNeedsEmailProviderSetup(false);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      return true;
    } catch (err) {
      const formatted = formatFirebaseAuthError(err);
      setAuthError(formatted.message);
      setNeedsEmailProviderSetup(formatted.needsEmailProviderSetup);
      return false;
    }
  };

  const logout = async () => {
    const uid = auth.currentUser?.uid ?? user?.uid;
    clearPendingEmails();
    clearPendingAccountIntent();
    clearPendingRegistrationDraft();
    clearPrivatePlanningCaches(uid);
    setPendingEmailsState({ personalEmail: '', companyEmail: '' });
    await signOut(auth);
  };

  const updateProfile = async (next: UserProfile) => {
    await saveUserProfileDocs(next);
    saveCachedUserProfile(next);
    setProfile(next);
  };

  const deleteMyAccount = async () => {
    const currentUser = auth.currentUser ?? user;
    if (!currentUser) return;

    if (currentUser.emailVerified) {
      await deleteOwnUserAccount(currentUser.uid);
    } else {
      try {
        await deleteOwnUserAccount(currentUser.uid);
      } catch {
        // Unverified accounts cannot hold Firestore records under strict rules
      }
    }

    try {
      await deleteUser(currentUser);
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/requires-recent-login') {
        const usesGoogle = currentUser.providerData.some(
          (provider) => provider.providerId === 'google.com',
        );
        const usesFacebook = currentUser.providerData.some(
          (provider) => provider.providerId === 'facebook.com',
        );
        if (usesGoogle) {
          await reauthenticateWithPopup(currentUser, googleProvider);
          await deleteUser(currentUser);
        } else if (usesFacebook) {
          await reauthenticateWithPopup(currentUser, facebookProvider);
          await deleteUser(currentUser);
        } else {
          clearPendingEmails();
          clearPendingAccountIntent();
          clearPendingRegistrationDraft();
          setPendingEmailsState({ personalEmail: '', companyEmail: '' });
          setProfile(null);
          await signOut(auth);
          throw new Error(
            'Session trop ancienne pour supprimer définitivement l’accès. Reconnectez-vous brièvement puis relancez la suppression.',
          );
        }
      } else {
        throw err;
      }
    }

    clearPendingEmails();
    clearPendingAccountIntent();
    clearPendingRegistrationDraft();
    clearPrivatePlanningCaches(currentUser.uid);
    setPendingEmailsState({ personalEmail: '', companyEmail: '' });
    setProfile(null);
    try {
      await signOut(auth);
    } catch {
      // Already signed out when Firebase Auth user is deleted
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        profile,
        authError,
        needsEmailProviderSetup,
        needsFacebookProviderSetup,
        clearAuthError,
        pendingEmails,
        setPendingEmails,
        signInWithGoogle,
        signInWithFacebook,
        signInWithEmailPassword,
        signUpWithEmailPassword,
        resetPasswordByEmail,
        logout,
        updateProfile,
        deleteMyAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
