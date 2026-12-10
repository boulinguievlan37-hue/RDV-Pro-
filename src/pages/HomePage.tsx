import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Briefcase,
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogOut,
  MapPin,
  X,
} from 'lucide-react';
import {
  AppCompanyBuildingIcon,
  AppEnvelopeIcon,
  AppUserSettingsIcon,
} from '../components/AppIcons.tsx';
import firebaseConfig from '../../firebase-applet-config.json';
import { useAuth } from '../context/AuthContext.tsx';
import { createCompanyRecord } from '../lib/firestoreStore.ts';
import {
  clearPendingAccountIntent,
  clearPendingRegistrationDraft,
  isValidEmailAddress,
  resolveOnboardingTransition,
  savePendingRegistrationDraft,
  validatePasswordStrength,
  type OnboardingScreenStep,
} from '../lib/onboarding.ts';
import { CompanyGeolocationPicker } from '../components/CompanyGeolocationPicker.tsx';
import { CountrySelect } from '../components/CountrySelect.tsx';
import { ImagePickerField } from '../components/ImagePickerField.tsx';
import { PhoneNumberInput } from '../components/PhoneNumberInput.tsx';
import { PWAInstallButton } from '../components/PWAInstallButton.tsx';
import { RdvProBrandMark } from '../components/RdvProBrandMark.tsx';
import { useAppPreferences } from '../context/AppPreferencesContext.tsx';
import { geocodeLocation } from '../lib/api.ts';
import { formatTpl } from '../lib/i18n.ts';

function GoogleMark() {
  return (
    <span className="line-icon-badge size-7" aria-hidden="true">
      <svg viewBox="0 0 24 24" className="size-4">
        <path
          fill="#4285F4"
          d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65Z"
        />
        <path
          fill="#34A853"
          d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.96H1.28v3.11A12 12 0 0 0 12 24Z"
        />
        <path
          fill="#FBBC05"
          d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28V6.61H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.11Z"
        />
        <path
          fill="#EA4335"
          d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.11C6.23 6.87 8.88 4.76 12 4.76Z"
        />
      </svg>
    </span>
  );
}

function FacebookMark() {
  return (
    <span className="line-icon-badge size-7" aria-hidden="true">
      <svg viewBox="0 0 24 24" className="size-4">
        <circle cx="12" cy="12" r="11" fill="#1877F2" />
        <path
          fill="#ffffff"
          d="M15.12 15.46l.44-2.88h-2.76V10.7c0-.79.39-1.56 1.62-1.56h1.26V6.68s-1.14-.2-2.23-.2c-2.28 0-3.77 1.38-3.77 3.88v2.22H7.15v2.88h2.53V22.5a11.1 11.1 0 0 0 3.12 0v-7.04h2.32Z"
        />
      </svg>
    </span>
  );
}

function FirebaseEmailSetupGuide() {
  const { t } = useAppPreferences();
  const [copied, setCopied] = useState(false);
  const providersUrl = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/providers`;

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(providersUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard permission is unavailable
    }
  };

  return (
    <div
      data-testid="banner-firebase-email-guide"
      className="mt-3 rounded-2xl border border-[#cbe8a6] bg-[#edf9df] p-3.5 text-start text-xs leading-relaxed text-[#181b18]"
    >
      <p className="font-bold">{t('home.emailGuideTitle')}</p>
      <p className="mt-1 text-[11px] text-[#253123]">{t('home.emailGuideIntro')}</p>
      <ul className="mt-1.5 space-y-1 text-[11px] text-[#253123]">
        <li>{t('home.emailGuideStep1')}</li>
        <li>{t('home.emailGuideStep2')}</li>
        <li>{t('home.emailGuideStep3')}</li>
        <li>{t('home.emailGuideStep4')}</li>
      </ul>
      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        <a
          href={providersUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-bold text-[#2f6f1d] underline hover:text-[#181b18]"
        >
          <span>Firebase Console</span>
          <ExternalLink size={12} aria-hidden="true" />
        </a>
        <button
          type="button"
          onClick={() => void handleCopyUrl()}
          data-testid="button-copy-firebase-auth-url"
          className="inline-flex items-center gap-1 rounded-full border border-[#cbe8a6] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#181b18] transition-colors hover:bg-[#f3f7f2]"
        >
          {copied ? <Check size={12} className="text-[#2f6f1d]" /> : <Copy size={12} />}
          <span>{copied ? t('modals.copied') : t('modals.copy')}</span>
        </button>
      </div>
    </div>
  );
}

function FirebaseFacebookSetupGuide() {
  const { t } = useAppPreferences();
  const [copied, setCopied] = useState(false);
  const providersUrl = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/providers`;
  const domain =
    firebaseConfig.authDomain ||
    (typeof window !== 'undefined' ? window.location.host : 'localhost');

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(providersUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard permission is unavailable
    }
  };

  return (
    <div
      data-testid="banner-firebase-facebook-guide"
      className="mt-3 rounded-2xl border border-[#cbe8a6] bg-[#edf9df] p-3.5 text-start text-xs leading-relaxed text-[#181b18]"
    >
      <p className="font-bold">{t('home.fbGuideTitle')}</p>
      <p className="mt-1 text-[11px] text-[#253123]">{t('home.fbGuideIntro')}</p>
      <ul className="mt-1.5 space-y-1 text-[11px] text-[#253123]">
        <li>{t('home.fbGuideStep1')}</li>
        <li>{t('home.fbGuideStep2')}</li>
        <li>{formatTpl(t('home.fbGuideStep3'), { domain })}</li>
        <li>{t('home.fbGuideStep4')}</li>
      </ul>
      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        <a
          href={providersUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-bold text-[#2f6f1d] underline hover:text-[#181b18]"
        >
          <span>Firebase Console</span>
          <ExternalLink size={12} aria-hidden="true" />
        </a>
        <button
          type="button"
          onClick={() => void handleCopyUrl()}
          data-testid="button-copy-firebase-facebook-url"
          className="inline-flex items-center gap-1 rounded-full border border-[#cbe8a6] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#181b18] transition-colors hover:bg-[#f3f7f2]"
        >
          {copied ? <Check size={12} className="text-[#2f6f1d]" /> : <Copy size={12} />}
          <span>{copied ? t('modals.copied') : t('modals.copy')}</span>
        </button>
      </div>
    </div>
  );
}

export function HomePage({
  navigate,
  initialStep = 'splash',
  onSelectCompanyId,
}: {
  navigate: (path: string) => void;
  initialStep?: OnboardingScreenStep;
  onSelectCompanyId?: (id: string) => void;
}) {
  const {
    user,
    authReady,
    profile,
    authError,
    needsEmailProviderSetup,
    needsFacebookProviderSetup,
    clearAuthError,
    signInWithGoogle,
    signInWithFacebook,
    signUpWithEmailPassword,
    logout,
    updateProfile,
  } = useAuth();

  const { t, countryPreset, syncCountryFromName } = useAppPreferences();
  const prevPresetRef = useRef(countryPreset);

  const [step, setStep] = useState<OnboardingScreenStep>(initialStep);
  const [legalDialog, setLegalDialog] = useState<'privacy' | 'terms' | null>(null);

  // Step 4 (Connexion) social auth state
  const [submittingFacebook, setSubmittingFacebook] = useState(false);
  const [submittingGoogle, setSubmittingGoogle] = useState(false);

  // Step 3 pre-auth profile wizard ('company' | 'client' | null)
  const [activeWizard, setActiveWizard] = useState<'company' | 'client' | null>(null);
  const [signupPassword, setSignupPassword] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [wizardError, setWizardError] = useState<string | null>(null);
  const [submittingWizard, setSubmittingWizard] = useState(false);

  const [companyForm, setCompanyForm] = useState({
    name: '',
    sector: 'Santé · Cabinet',
    country: countryPreset.name,
    locality: countryPreset.defaultCity,
    city: countryPreset.defaultCity,
    address: '',
    latitude: countryPreset.defaultLat,
    longitude: countryPreset.defaultLng,
    publicPhone: `${countryPreset.phonePrefix} 01 00 00 00`,
    contactEmail: '',
    logoUrl: null as string | null,
  });

  const [clientForm, setClientForm] = useState({
    displayName: '',
    personalEmail: '',
    companyEmail: '',
    phone: `${countryPreset.phonePrefix} 06 12 34 56`,
    country: countryPreset.name,
    city: countryPreset.defaultCity,
    profession: t('clientHome.defaultProfession'),
    photoUrl: null as string | null,
  });

  // Keep untouched defaults synced if user changes country preset externally
  useEffect(() => {
    const prev = prevPresetRef.current;
    if (prev.code === countryPreset.code) return;
    prevPresetRef.current = countryPreset;
    setCompanyForm((curr) => ({
      ...curr,
      country: curr.country === prev.name ? countryPreset.name : curr.country,
      locality: curr.locality === prev.defaultCity ? countryPreset.defaultCity : curr.locality,
      city: curr.city === prev.defaultCity ? countryPreset.defaultCity : curr.city,
      latitude:
        Math.abs(curr.latitude - prev.defaultLat) < 0.002
          ? countryPreset.defaultLat
          : curr.latitude,
      longitude:
        Math.abs(curr.longitude - prev.defaultLng) < 0.002
          ? countryPreset.defaultLng
          : curr.longitude,
    }));
    setClientForm((curr) => ({
      ...curr,
      country: curr.country === prev.name ? countryPreset.name : curr.country,
      city: curr.city === prev.defaultCity ? countryPreset.defaultCity : curr.city,
    }));
  }, [countryPreset]);

  // Sync URL prop change
  useEffect(() => {
    setStep(initialStep);
  }, [initialStep]);

  // Step 1 -> Step 2 automatic transition after 1.5s when unauthenticated
  useEffect(() => {
    if (!authReady || user || step !== 'splash') return;
    const timer = window.setTimeout(() => {
      setStep((prev) => resolveOnboardingTransition(prev, 'auto_advance'));
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [authReady, user, step]);

  // If authenticated user has not completed onboarding yet, show Step 3 directly
  useEffect(() => {
    if (!authReady || !user) return;
    if (profile && !profile.onboardingCompleted) {
      setStep('register_choice');
    }
  }, [authReady, user, profile]);

  useEffect(() => {
    if (profile) {
      const pEmail = profile.personalEmail || profile.email || user?.email || '';
      const cEmail = profile.companyEmail || '';
      setCompanyForm((prev) => ({
        ...prev,
        contactEmail: prev.contactEmail || cEmail || pEmail || '',
      }));
      setClientForm((prev) => ({
        ...prev,
        displayName:
          prev.displayName ||
          (profile.displayName !== 'Utilisateur RDV Pro' ? profile.displayName : '') ||
          user?.displayName ||
          '',
        personalEmail: prev.personalEmail || pEmail || '',
        companyEmail: prev.companyEmail || cEmail || '',
        photoUrl: prev.photoUrl ?? profile.photoUrl ?? user?.photoURL ?? null,
      }));
    }
  }, [profile, user?.email, user?.displayName, user?.photoURL]);

  const goToStep = (next: OnboardingScreenStep) => {
    clearAuthError();
    setWizardError(null);
    setStep(next);
  };

  // Step 4: Facebook sign in
  const handleFacebookLogin = async () => {
    clearAuthError();
    setSubmittingFacebook(true);
    try {
      clearPendingAccountIntent();
      clearPendingRegistrationDraft();
      await signInWithFacebook();
    } finally {
      setSubmittingFacebook(false);
    }
  };

  const handleGoogleLogin = async () => {
    clearAuthError();
    setSubmittingGoogle(true);
    try {
      clearPendingAccountIntent();
      clearPendingRegistrationDraft();
      await signInWithGoogle();
    } finally {
      setSubmittingGoogle(false);
    }
  };

  // Step 3: Validate Company Draft
  const validateCompanyDraft = (): string | null => {
    if (companyForm.name.trim().length < 2) {
      return t('home.fillCompanyErr');
    }
    if (companyForm.sector.trim().length < 2) {
      return t('home.fillCompanyErr');
    }
    if (companyForm.country.trim().length < 2) {
      return t('home.fillCompanyErr');
    }
    if (
      (companyForm.locality.trim().length < 2 && companyForm.city.trim().length < 2) ||
      companyForm.address.trim().length < 3
    ) {
      return t('home.fillCompanyErr');
    }
    if (
      !Number.isFinite(companyForm.latitude) ||
      companyForm.latitude < -90 ||
      companyForm.latitude > 90 ||
      !Number.isFinite(companyForm.longitude) ||
      companyForm.longitude < -180 ||
      companyForm.longitude > 180
    ) {
      return t('prefs.gpsUnavailable');
    }
    if (companyForm.publicPhone.trim().length < 4) {
      return t('home.fillCompanyErr');
    }
    if (!isValidEmailAddress(companyForm.contactEmail)) {
      return t('home.emailRequiredErr');
    }
    return null;
  };

  const resolveCompanyDraftPayload = async () => {
    let latitude = Number(companyForm.latitude);
    let longitude = Number(companyForm.longitude);
    const cleanCountry = companyForm.country.trim();
    const cleanLocality = (companyForm.locality || companyForm.city).trim();
    const cleanCity = (companyForm.city || companyForm.locality).trim();
    const cleanAddress = companyForm.address.trim();

    const isDefaultCoords =
      (Math.abs(latitude - countryPreset.defaultLat) < 0.0001 &&
        Math.abs(longitude - countryPreset.defaultLng) < 0.0001) ||
      (Math.abs(latitude - 0.4162) < 0.0001 && Math.abs(longitude - 9.4673) < 0.0001);

    if (isDefaultCoords && cleanAddress.length >= 3) {
      try {
        const geocoded = await geocodeLocation({
          mode: 'forward',
          address: cleanAddress,
          locality: cleanLocality,
          city: cleanCity,
          country: cleanCountry,
        });
        if (Number.isFinite(geocoded.latitude) && Number.isFinite(geocoded.longitude)) {
          latitude = Number(geocoded.latitude.toFixed(6));
          longitude = Number(geocoded.longitude.toFixed(6));
        }
      } catch {
        // Proceed cleanly with current finite coordinates if offline/unresolvable
      }
    }

    return {
      name: companyForm.name.trim(),
      sector: companyForm.sector.trim(),
      city: cleanCity,
      locality: cleanLocality,
      country: cleanCountry,
      address: cleanAddress,
      latitude,
      longitude,
      publicPhone: companyForm.publicPhone.trim(),
      contactEmail: companyForm.contactEmail.trim(),
      personalEmail: companyForm.contactEmail.trim(),
      logoUrl: companyForm.logoUrl,
    };
  };

  // Step 3: Validate Client Draft
  const validateClientDraft = (): string | null => {
    if (clientForm.displayName.trim().length < 2) {
      return t('home.fillNameErr');
    }
    if (!isValidEmailAddress(clientForm.personalEmail)) {
      return t('home.emailRequiredErr');
    }
    if (clientForm.companyEmail.trim() && !isValidEmailAddress(clientForm.companyEmail)) {
      return t('home.emailRequiredErr');
    }
    if (clientForm.phone.trim().length < 4) {
      return t('home.fillNameErr');
    }
    if (clientForm.country.trim().length < 2 || clientForm.city.trim().length < 2) {
      return t('home.fillNameErr');
    }
    return null;
  };

  const handleFinalizeCompanyWithEmail = async (e: FormEvent) => {
    e.preventDefault();
    clearAuthError();
    setWizardError(null);

    const draftErr = validateCompanyDraft();
    if (draftErr) {
      setWizardError(draftErr);
      return;
    }

    // If user is already authenticated (returning Google/Facebook/Email user completing Step 3)
    if (user && profile) {
      setSubmittingWizard(true);
      try {
        const companyDraftData = await resolveCompanyDraftPayload();
        const createdId = await createCompanyRecord(user.uid, {
          name: companyDraftData.name,
          sector: companyDraftData.sector,
          city: companyDraftData.city,
          locality: companyDraftData.locality,
          country: companyDraftData.country,
          address: companyDraftData.address,
          latitude: companyDraftData.latitude,
          longitude: companyDraftData.longitude,
          publicPhone: companyDraftData.publicPhone,
          contactEmail: companyDraftData.contactEmail,
          openingDays: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'],
          openingTime: '08:00',
          closingTime: '18:30',
          averageDuration: 30,
          ownerDisplayName: profile.displayName || user.displayName || companyDraftData.name,
          logoUrl: companyDraftData.logoUrl,
        });

        await updateProfile({
          ...profile,
          uid: user.uid,
          email:
            profile.personalEmail ||
            user.email ||
            companyDraftData.contactEmail,
          personalEmail:
            profile.personalEmail ||
            user.email ||
            companyDraftData.contactEmail,
          companyEmail: companyDraftData.contactEmail,
          phone: companyDraftData.publicPhone,
          country: companyDraftData.country,
          city: companyDraftData.city,
          accountType: 'company',
          onboardingCompleted: true,
          activeCompanyId: createdId,
        });

        clearPendingAccountIntent();
        clearPendingRegistrationDraft();
        onSelectCompanyId?.(createdId);
        setActiveWizard(null);
        navigate('/company');
      } catch (err) {
        setWizardError(err instanceof Error ? err.message : t('home.authErr'));
      } finally {
        setSubmittingWizard(false);
      }
      return;
    }

    // Unauthenticated pre-auth completion via Email + Password
    const pwdErr = validatePasswordStrength(signupPassword);
    if (pwdErr) {
      setWizardError(pwdErr);
      return;
    }

    setSubmittingWizard(true);
    try {
      const companyDraftData = await resolveCompanyDraftPayload();
      const authEmail = companyDraftData.contactEmail;
      savePendingRegistrationDraft({ kind: 'company', data: companyDraftData });

      const createdUser = await signUpWithEmailPassword(
        authEmail,
        signupPassword,
        companyDraftData.name,
      );
      if (!createdUser) {
        clearPendingRegistrationDraft();
      }
    } finally {
      setSubmittingWizard(false);
    }
  };

  const handleFinalizeCompanyWithSocial = async (provider: 'google' | 'facebook') => {
    clearAuthError();
    setWizardError(null);

    const draftErr = validateCompanyDraft();
    if (draftErr) {
      setWizardError(draftErr);
      return;
    }

    setSubmittingWizard(true);
    try {
      const companyDraftData = await resolveCompanyDraftPayload();
      savePendingRegistrationDraft({ kind: 'company', data: companyDraftData });
      const signedInUser =
        provider === 'facebook'
          ? await signInWithFacebook({
              personalEmail: companyDraftData.contactEmail,
              companyEmail: companyDraftData.contactEmail,
            })
          : await signInWithGoogle({
              personalEmail: companyDraftData.contactEmail,
              companyEmail: companyDraftData.contactEmail,
            });
      if (!signedInUser) {
        clearPendingRegistrationDraft();
      }
    } finally {
      setSubmittingWizard(false);
    }
  };

  const handleFinalizeClientWithEmail = async (e: FormEvent) => {
    e.preventDefault();
    clearAuthError();
    setWizardError(null);

    const draftErr = validateClientDraft();
    if (draftErr) {
      setWizardError(draftErr);
      return;
    }

    const clientDraftData = {
      displayName: clientForm.displayName.trim(),
      personalEmail: clientForm.personalEmail.trim(),
      companyEmail: clientForm.companyEmail.trim(),
      phone: clientForm.phone.trim(),
      country: clientForm.country.trim(),
      city: clientForm.city.trim(),
      profession: clientForm.profession.trim() || t('clientHome.defaultProfession'),
      photoUrl: clientForm.photoUrl,
    };

    // If user is already authenticated (completing Step 3)
    if (user && profile) {
      setSubmittingWizard(true);
      try {
        await updateProfile({
          ...profile,
          uid: user.uid,
          displayName: clientDraftData.displayName,
          personalEmail: clientDraftData.personalEmail,
          companyEmail: clientDraftData.companyEmail,
          email: clientDraftData.personalEmail,
          phone: clientDraftData.phone,
          country: clientDraftData.country,
          city: clientDraftData.city,
          profession: clientDraftData.profession,
          photoUrl: clientDraftData.photoUrl,
          accountType: 'client',
          onboardingCompleted: true,
          activeCompanyId: null,
        });
        clearPendingAccountIntent();
        clearPendingRegistrationDraft();
        setActiveWizard(null);
        navigate('/client');
      } catch (err) {
        setWizardError(err instanceof Error ? err.message : t('home.authErr'));
      } finally {
        setSubmittingWizard(false);
      }
      return;
    }

    // Unauthenticated pre-auth completion via Email + Password
    const pwdErr = validatePasswordStrength(signupPassword);
    if (pwdErr) {
      setWizardError(pwdErr);
      return;
    }

    savePendingRegistrationDraft({ kind: 'client', data: clientDraftData });
    setSubmittingWizard(true);
    try {
      const createdUser = await signUpWithEmailPassword(
        clientDraftData.personalEmail,
        signupPassword,
        clientDraftData.displayName,
      );
      if (!createdUser) {
        clearPendingRegistrationDraft();
      }
    } finally {
      setSubmittingWizard(false);
    }
  };

  const handleFinalizeClientWithSocial = async (provider: 'google' | 'facebook') => {
    clearAuthError();
    setWizardError(null);

    const draftErr = validateClientDraft();
    if (draftErr) {
      setWizardError(draftErr);
      return;
    }

    const clientDraftData = {
      displayName: clientForm.displayName.trim(),
      personalEmail: clientForm.personalEmail.trim(),
      companyEmail: clientForm.companyEmail.trim(),
      phone: clientForm.phone.trim(),
      country: clientForm.country.trim(),
      city: clientForm.city.trim(),
      profession: clientForm.profession.trim() || t('clientHome.defaultProfession'),
      photoUrl: clientForm.photoUrl,
    };

    savePendingRegistrationDraft({ kind: 'client', data: clientDraftData });
    setSubmittingWizard(true);
    try {
      const signedInUser =
        provider === 'facebook'
          ? await signInWithFacebook({
              personalEmail: clientDraftData.personalEmail,
              companyEmail: clientDraftData.companyEmail,
            })
          : await signInWithGoogle({
              personalEmail: clientDraftData.personalEmail,
              companyEmail: clientDraftData.companyEmail,
            });
      if (!signedInUser) {
        clearPendingRegistrationDraft();
      }
    } finally {
      setSubmittingWizard(false);
    }
  };

  const legalModal = legalDialog && (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-2xl border border-border bg-white p-6 shadow-xl animate-rise">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <h2 className="display text-lg font-bold text-[#181b18]">
            {legalDialog === 'privacy' ? t('home.privacyPolicy') : t('home.termsOfUse')}
          </h2>
          <button
            type="button"
            onClick={() => setLegalDialog(null)}
            aria-label={t('header.close')}
            className="grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-muted"
          >
            <X size={18} />
          </button>
        </div>
        <div className="mt-4 space-y-2.5 text-sm leading-relaxed text-slate-600">
          {legalDialog === 'privacy' ? (
            <>
              <p>{t('home.legalPrivacyP1')}</p>
              <p>{t('home.legalPrivacyP2')}</p>
              <p>{t('home.legalPrivacyP3')}</p>
            </>
          ) : (
            <>
              <p>{t('home.legalTermsP1')}</p>
              <p>{t('home.legalTermsP2')}</p>
              <p>{t('home.legalTermsP3')}</p>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={() => setLegalDialog(null)}
          className="mt-5 w-full rounded-full bg-[#a3eb58] py-3 text-sm font-bold text-[#181b18] transition-colors hover:bg-[#93df46]"
        >
          {t('home.understood')}
        </button>
      </div>
    </div>
  );

  // Brief loader while Firebase checks existing session
  if (!authReady) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#f4f6f4] px-6 dark:bg-[#0f1410]">
        <RdvProBrandMark size="md" variant="splash" />
        <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 size={14} className="animate-spin text-[#2f6f1d]" />
          <span>{t('home.sessionChecking')}</span>
        </div>
      </div>
    );
  }

  // =========================================================================
  // ÉTAPE 1 — Splash Screen ("RDV PRO" + Cercles vert citron aux coins)
  // =========================================================================
  if (step === 'splash' && !user) {
    return (
      <div
        data-testid="onboarding-step-1"
        onClick={() => goToStep(resolveOnboardingTransition('splash', 'continue'))}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            goToStep(resolveOnboardingTransition('splash', 'continue'));
          }
        }}
        aria-label="Accéder à l’écran de bienvenue RDV Pro"
        className="relative flex min-h-[100dvh] w-full cursor-pointer flex-col items-center justify-center overflow-hidden bg-[#f4f6f4] px-6 select-none focus:outline-none dark:bg-[#0f1410]"
      >
        {/* Top-right vibrant lime circle */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 -top-14 size-52 rounded-full bg-[#7be328] sm:-right-16 sm:-top-16 sm:size-72 lg:size-88"
        />

        {/* Bottom-left vibrant lime circle */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 size-80 rounded-full bg-[#7be328] sm:-bottom-28 sm:-left-28 sm:size-[26rem] lg:size-[30rem]"
        />

        <div className="relative z-10 flex flex-col items-center animate-rise">
          <RdvProBrandMark size="lg" variant="splash" />
        </div>
      </div>
    );
  }

  // =========================================================================
  // ÉTAPE 2 — Bienvenue ("Se connecter" -> Étape 4 | "S'inscrire" -> Étape 3)
  // =========================================================================
  if (step === 'welcome' && !user) {
    return (
      <div
        data-testid="onboarding-step-2"
        className="flex min-h-[100dvh] flex-col bg-[#f3f7f2] lg:items-center lg:justify-center lg:p-8"
      >
        {legalModal}

        <div className="flex flex-1 flex-col justify-between bg-white lg:min-h-[680px] lg:w-full lg:max-w-[460px] lg:flex-initial lg:overflow-hidden lg:rounded-[32px] lg:border lg:border-border lg:shadow-lg">
          {/* Top back arrow + quick language/theme switcher */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-5">
            <button
              type="button"
              onClick={() => goToStep(resolveOnboardingTransition('welcome', 'back'))}
              data-testid="button-step2-back"
              aria-label={t('header.back')}
              className="grid size-11 place-items-center rounded-full text-[#181b18] transition-colors hover:bg-muted"
            >
              <ArrowLeft size={22} className="rtl:rotate-180" aria-hidden="true" />
            </button>
            <PWAInstallButton compact />
          </div>

          {/* Center Brand Mark */}
          <div className="flex flex-1 items-center justify-center px-6 py-8 animate-rise">
            <RdvProBrandMark size="lg" />
          </div>

          {/* Bottom Lime-Mint Rounded Sheet */}
          <div className="rounded-t-[36px] bg-[#a3eb58] px-7 pb-9 pt-9 text-[#181b18] shadow-sm sm:px-8">
            <h1 className="display text-3xl font-extrabold tracking-tight text-[#181b18]">
              {t('welcome.title')}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#253123]">
              {t('welcome.subtitle')}
            </p>

            <div className="mt-7 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => goToStep(resolveOnboardingTransition('welcome', 'choose_login'))}
                data-testid="button-welcome-login"
                className="min-h-[48px] whitespace-nowrap rounded-full bg-[#1c1f1d] px-4 py-3 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#2c312e]"
              >
                {t('welcome.login')}
              </button>
              <button
                type="button"
                onClick={() => goToStep(resolveOnboardingTransition('welcome', 'choose_register'))}
                data-testid="button-welcome-register"
                className="min-h-[48px] whitespace-nowrap rounded-full border border-[#181b18]/15 bg-white px-4 py-3 text-sm font-bold text-[#181b18] transition-colors hover:bg-[#edf9df]"
              >
                {t('welcome.register')}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // ÉTAPE 4 — Connexion (Branche "Se connecter" de l'Étape 2)
  // =========================================================================
  if (step === 'login' && !user) {
    return (
      <div
        data-testid="onboarding-step-4"
        className="flex min-h-[100dvh] flex-col bg-[#a3eb58] lg:items-center lg:justify-center lg:bg-[#f3f7f2] lg:p-8"
      >
        {legalModal}

        <div className="flex flex-1 flex-col bg-[#a3eb58] lg:w-full lg:max-w-[480px] lg:flex-initial lg:overflow-hidden lg:rounded-[32px] lg:border lg:border-border lg:shadow-lg">
          {/* Lime-mint Header */}
          <div className="px-6 pb-8 pt-5 text-[#181b18]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => goToStep(resolveOnboardingTransition('login', 'back'))}
                data-testid="button-step4-back"
                aria-label={t('header.back')}
                className="-ms-2 grid size-11 place-items-center rounded-full text-[#181b18] transition-colors hover:bg-black/10"
              >
                <ArrowLeft size={22} className="rtl:rotate-180" aria-hidden="true" />
              </button>
              <PWAInstallButton compact />
            </div>

            <h1 className="mt-3 display text-3xl font-extrabold tracking-tight text-[#181b18]">
              {t('login.title')}
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-[#253123]">
              {t('login.subtitle')}
            </p>
          </div>

          {/* Curved White Form Sheet */}
          <div className="flex flex-1 flex-col justify-between rounded-t-[34px] bg-white px-6 pb-7 pt-8 sm:px-8">
            <div className="animate-rise space-y-3.5">
              {authError && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {authError}
                </p>
              )}

              {needsFacebookProviderSetup && <FirebaseFacebookSetupGuide />}

              {/* Facebook Sign-In */}
              <button
                type="button"
                disabled={submittingFacebook || submittingGoogle}
                onClick={() => void handleFacebookLogin()}
                data-testid="button-facebook-signin"
                className="flex min-h-[50px] w-full items-center justify-center gap-3 rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-[#181b18] shadow-2xs transition-colors hover:bg-[#edf9df] disabled:opacity-60"
              >
                {submittingFacebook ? (
                  <Loader2 size={18} className="animate-spin text-[#2f6f1d]" />
                ) : (
                  <FacebookMark />
                )}
                <span>{t('login.facebook')}</span>
              </button>

              <div className="flex items-center gap-3 py-2">
                <span className="h-px flex-1 bg-slate-200" />
                <span className="text-[11px] font-semibold tracking-wider text-slate-400">
                  {t('login.or')}
                </span>
                <span className="h-px flex-1 bg-slate-200" />
              </div>

              {/* Google Sign-In */}
              <button
                type="button"
                disabled={submittingGoogle || submittingFacebook}
                onClick={() => void handleGoogleLogin()}
                data-testid="button-google-signin"
                className="flex min-h-[50px] w-full items-center justify-center gap-3 rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-[#f3f7f2] disabled:opacity-60"
              >
                {submittingGoogle ? (
                  <Loader2 size={18} className="animate-spin text-[#2f6f1d]" />
                ) : (
                  <GoogleMark />
                )}
                <span>{t('login.google')}</span>
              </button>
            </div>

            <div className="mt-6 space-y-2.5 border-t border-slate-100 pt-4 text-center">
              <p className="text-xs text-slate-500">
                {t('login.noAccount')}{' '}
                <button
                  type="button"
                  onClick={() => goToStep(resolveOnboardingTransition('login', 'choose_register'))}
                  data-testid="link-login-to-register"
                  className="font-bold text-[#2f6f1d] underline-offset-4 hover:underline"
                >
                  {t('welcome.register')}
                </button>
              </p>
              <button
                type="button"
                onClick={() => navigate('/client')}
                data-testid="button-continue-guest"
                className="text-xs font-semibold text-slate-500 hover:text-[#181b18]"
              >
                {t('login.exploreGuest')}
              </button>
              <p className="text-[11px] leading-relaxed text-slate-400">
                {t('home.termsAcceptPrefix')}{' '}
                <button
                  type="button"
                  onClick={() => setLegalDialog('privacy')}
                  className="underline hover:text-slate-600"
                >
                  {t('home.privacyPolicy')}
                </button>{' '}
                {t('home.termsAnd')}{' '}
                <button
                  type="button"
                  onClick={() => setLegalDialog('terms')}
                  className="underline hover:text-slate-600"
                >
                  {t('home.termsOfUse')}
                </button>
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // ÉTAPE 3 — Création de compte (Branche "S'inscrire" de l'Étape 2)
  // =========================================================================
  return (
    <div
      data-testid="onboarding-step-3"
      className="flex min-h-[100dvh] flex-col bg-[#f3f7f2]"
    >
      {legalModal}

      {/* Minimal Header: Back to Étape 2 + Quick Prefs + Déconnexion if signed in */}
      <header className="w-full px-5 pt-4 sm:px-8">
        <div className="mx-auto flex w-full max-w-[920px] flex-wrap items-center justify-between gap-2">
          {!user ? (
            <button
              type="button"
              onClick={() => {
                if (activeWizard) {
                  setActiveWizard(null);
                  setWizardError(null);
                  clearAuthError();
                } else {
                  goToStep(resolveOnboardingTransition('register_choice', 'back'));
                }
              }}
              data-testid="button-step3-back"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-white"
            >
              <ArrowLeft size={18} className="rtl:rotate-180" aria-hidden="true" />
              <span>{activeWizard ? t('home.backToChoice') : t('header.back')}</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              {activeWizard && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveWizard(null);
                    setWizardError(null);
                    clearAuthError();
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-slate-700 hover:bg-white"
                >
                  <ArrowLeft size={18} className="rtl:rotate-180" aria-hidden="true" />
                  <span>{t('home.backToChoice')}</span>
                </button>
              )}
            </div>
          )}

          {user && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  void logout().then(() => {
                    setActiveWizard(null);
                    setStep('welcome');
                  });
                }}
                data-testid="button-choice-logout"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-border bg-white px-4 py-2 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <LogOut size={14} aria-hidden="true" />
                <span>{t('header.logout')}</span>
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[920px] flex-1 flex-col items-center justify-center px-4 pb-10 pt-3 sm:px-6">
        {!activeWizard ? (
          <section className="w-full max-w-[780px] rounded-[28px] border border-border bg-white px-5 py-8 shadow-sm md:px-10 md:py-10 animate-rise">
            <div className="mx-auto max-w-xl text-center">
              <h1 className="text-balance display text-2xl font-extrabold tracking-tight text-foreground md:text-4xl">
                {t('home.step3Title')}
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground md:text-base">
                {t('home.step3Subtitle')}
              </p>
            </div>

            <div className="mx-auto mt-8 grid max-w-3xl gap-5 sm:grid-cols-2">
              {/* Card 1: ENTREPRISE */}
              <div className="flex flex-col justify-between rounded-2xl border border-[#cbe8a6] bg-[#edf9df] p-6 text-center transition-all hover:border-[#a3eb58] hover:shadow-md">
                <div>
                  <div className="mx-auto line-icon-badge size-14 text-[#181b18]">
                    <AppCompanyBuildingIcon size={24} aria-hidden={true} />
                  </div>
                  <h2 className="mt-4 display text-lg font-extrabold tracking-wide text-foreground">
                    {t('home.companyBadge')}
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                    {t('home.companyDesc')}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    clearAuthError();
                    setWizardError(null);
                    setActiveWizard('company');
                  }}
                  data-testid="link-start-company"
                  className="mt-6 min-h-[44px] w-full rounded-full bg-[#a3eb58] px-4 py-3 text-xs font-bold tracking-wider text-[#181b18] uppercase shadow-xs transition-colors hover:bg-[#93df46]"
                >
                  {t('home.createCompanyBtn')}
                </button>
              </div>

              {/* Card 2: PERSONNE PHYSIQUE */}
              <div className="flex flex-col justify-between rounded-2xl border border-border bg-white p-6 text-center transition-all hover:border-[#a3eb58] hover:shadow-md">
                <div>
                  <div className="mx-auto line-icon-badge size-14 text-[#181b18]">
                    <AppUserSettingsIcon size={24} aria-hidden={true} />
                  </div>
                  <h2 className="mt-4 display text-lg font-extrabold tracking-wide text-foreground">
                    {t('home.clientBadge')}
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                    {t('home.clientDesc')}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    clearAuthError();
                    setWizardError(null);
                    setActiveWizard('client');
                  }}
                  data-testid="link-start-client"
                  className="mt-6 min-h-[44px] w-full rounded-full bg-[#1c1f1d] px-4 py-3 text-xs font-bold tracking-wider text-white uppercase shadow-xs transition-colors hover:bg-[#2c312e]"
                >
                  {t('home.createClientBtn')}
                </button>
              </div>
            </div>

            {!user && (
              <p className="mt-7 text-center text-xs text-muted-foreground">
                {t('home.alreadyRegistered')}{' '}
                <button
                  type="button"
                  onClick={() =>
                    goToStep(resolveOnboardingTransition('register_choice', 'choose_login'))
                  }
                  data-testid="link-register-to-login"
                  className="font-bold text-[#2f6f1d] underline-offset-4 hover:underline"
                >
                  {t('welcome.login')}
                </button>
              </p>
            )}
          </section>
        ) : activeWizard === 'company' ? (
          /* =================================================================
             PRE-AUTH FORM: ENTREPRISE -> Link Google or Email/Password at end
             ================================================================= */
          <section className="w-full max-w-xl rounded-[28px] border border-border bg-white p-6 shadow-sm sm:p-8 animate-rise">
            <div className="border-b border-border pb-4">
              <p className="text-xs font-bold text-[#2f6f1d]">{t('home.companyBadge')}</p>
              <h1 className="mt-0.5 display text-xl font-extrabold text-foreground sm:text-2xl">
                {t('home.newCompanyTitle')}
              </h1>
              <p className="mt-1 text-xs text-muted-foreground">
                {t('home.newCompanySub')}
              </p>
            </div>

            <form onSubmit={handleFinalizeCompanyWithEmail} className="mt-5 space-y-4">
              <ImagePickerField
                label={companyForm.name || t('home.companyBadge')}
                hint={t('gps.pickerSubtitle')}
                value={companyForm.logoUrl}
                alt={companyForm.name || t('home.companyBadge')}
                kind="company"
                testId="input-onboarding-company-logo"
                onChange={(nextLogo) =>
                  setCompanyForm((prev) => ({ ...prev, logoUrl: nextLogo }))
                }
              />

              <label className="block text-xs font-semibold text-foreground">
                {t('home.structureName')}
                <input
                  type="text"
                  required
                  value={companyForm.name}
                  onChange={(e) => setCompanyForm({ ...companyForm, name: e.target.value })}
                  placeholder="Cabinet Médical Nesty"
                  data-testid="input-onboarding-company-name"
                  className="mt-1 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm font-normal outline-none focus:border-[#2f6f1d]"
                />
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-xs font-semibold text-foreground">
                  {t('home.sector')}
                  <input
                    type="text"
                    required
                    value={companyForm.sector}
                    onChange={(e) => setCompanyForm({ ...companyForm, sector: e.target.value })}
                    placeholder="Santé · Cabinet"
                    className="mt-1 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm font-normal outline-none focus:border-[#2f6f1d]"
                  />
                </label>

                <div className="block text-xs font-semibold text-foreground">
                  <span>{t('home.publicPhone')}</span>
                  <div className="mt-1">
                    <PhoneNumberInput
                      required
                      value={companyForm.publicPhone}
                      countryName={companyForm.country}
                      onCountryPresetSelect={(preset) => {
                        syncCountryFromName(preset.code);
                        setCompanyForm((prev) => ({
                          ...prev,
                          country: prev.country.trim() || preset.name,
                        }));
                      }}
                      onChange={(nextPhone) =>
                        setCompanyForm((prev) => ({ ...prev, publicPhone: nextPhone }))
                      }
                      testId="input-onboarding-company-phone"
                      heightClass="h-11"
                    />
                  </div>
                </div>
              </div>

              <CompanyGeolocationPicker
                testIdPrefix="onboarding-company-geo"
                value={{
                  country: companyForm.country,
                  locality: companyForm.locality,
                  city: companyForm.city,
                  address: companyForm.address,
                  latitude: companyForm.latitude,
                  longitude: companyForm.longitude,
                }}
                onChange={(loc) =>
                  setCompanyForm((prev) => ({
                    ...prev,
                    country: loc.country,
                    locality: loc.locality,
                    city: loc.city,
                    address: loc.address,
                    latitude: loc.latitude,
                    longitude: loc.longitude,
                  }))
                }
              />

              <label className="block text-xs font-semibold text-foreground">
                {t('home.companyEmail')}
                <input
                  type="email"
                  required
                  value={companyForm.contactEmail}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, contactEmail: e.target.value })
                  }
                  placeholder="contact@entreprise.com"
                  data-testid="input-onboarding-company-email"
                  className="mt-1 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm font-normal outline-none focus:border-[#2f6f1d]"
                />
              </label>

              {!user && (
                <div className="rounded-2xl border border-[#cbe8a6] bg-[#edf9df]/70 p-4 space-y-3">
                  <label className="block text-xs font-semibold text-foreground">
                    {t('home.passwordLabel')}
                    <div className="relative mt-1">
                      <Lock
                        size={15}
                        className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <input
                        type={showSignupPassword ? 'text' : 'password'}
                        value={signupPassword}
                        onChange={(e) => {
                          setSignupPassword(e.target.value);
                          setWizardError(null);
                        }}
                        placeholder={t('home.passwordPlaceholder')}
                        data-testid="input-onboarding-company-password"
                        className="h-11 w-full rounded-xl border border-border bg-white ps-10 pe-11 text-sm font-normal outline-none focus:border-[#2f6f1d]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSignupPassword((p) => !p)}
                        aria-label={showSignupPassword ? 'Hide' : 'Show'}
                        className="absolute end-2.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-muted"
                      >
                        {showSignupPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </label>
                </div>
              )}

              {(wizardError || authError) && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {wizardError ?? authError}
                </p>
              )}

              {needsEmailProviderSetup && <FirebaseEmailSetupGuide />}
              {needsFacebookProviderSetup && <FirebaseFacebookSetupGuide />}

              {user ? (
                <button
                  type="submit"
                  disabled={submittingWizard}
                  data-testid="button-onboarding-create-company"
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#a3eb58] px-5 py-3 text-sm font-bold text-[#181b18] shadow-xs transition-colors hover:bg-[#93df46] disabled:opacity-55"
                >
                  {submittingWizard && <Loader2 size={16} className="animate-spin" />}
                  <span>{t('home.saveCompanyAuthBtn')}</span>
                </button>
              ) : (
                <div className="space-y-2.5 pt-1">
                  <button
                    type="submit"
                    disabled={submittingWizard}
                    data-testid="button-onboarding-create-company-email"
                    className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#a3eb58] px-5 py-3 text-sm font-bold text-[#181b18] shadow-xs transition-colors hover:bg-[#93df46] disabled:opacity-55"
                  >
                    {submittingWizard && <Loader2 size={16} className="animate-spin" />}
                    <span>{t('home.createCompanyEmailBtn')}</span>
                  </button>

                  <div className="flex items-center gap-3 py-1">
                    <span className="h-px flex-1 bg-slate-200" />
                    <span className="text-[11px] font-semibold text-slate-400">{t('login.or')}</span>
                    <span className="h-px flex-1 bg-slate-200" />
                  </div>

                  <button
                    type="button"
                    disabled={submittingWizard}
                    onClick={() => void handleFinalizeCompanyWithSocial('facebook')}
                    data-testid="button-onboarding-create-company-facebook"
                    className="flex min-h-[48px] w-full items-center justify-center gap-3 rounded-full border border-border bg-white px-5 py-3 text-sm font-semibold text-foreground shadow-2xs transition-colors hover:bg-[#edf9df] disabled:opacity-55"
                  >
                    <FacebookMark />
                    <span>{t('home.finishWithFacebook')}</span>
                  </button>

                  <button
                    type="button"
                    disabled={submittingWizard}
                    onClick={() => void handleFinalizeCompanyWithSocial('google')}
                    data-testid="button-onboarding-create-company-google"
                    className="flex min-h-[48px] w-full items-center justify-center gap-3 rounded-full border border-border bg-white px-5 py-3 text-sm font-semibold text-foreground shadow-2xs transition-colors hover:bg-[#f3f7f2] disabled:opacity-55"
                  >
                    <GoogleMark />
                    <span>{t('home.finishWithGoogle')}</span>
                  </button>
                </div>
              )}
            </form>
          </section>
        ) : (
          /* =================================================================
             PRE-AUTH FORM: PERSONNE PHYSIQUE -> Link Google or Email at end
             ================================================================= */
          <section className="w-full max-w-xl rounded-[28px] border border-border bg-white p-6 shadow-sm sm:p-8 animate-rise">
            <div className="border-b border-border pb-4">
              <p className="text-xs font-bold text-[#2f6f1d]">{t('home.clientBadge')}</p>
              <h1 className="mt-0.5 display text-xl font-extrabold text-foreground sm:text-2xl">
                {t('home.newClientTitle')}
              </h1>
              <p className="mt-1 text-xs text-muted-foreground">
                {t('home.newClientSub')}
              </p>
            </div>

            <form onSubmit={handleFinalizeClientWithEmail} className="mt-5 space-y-4">
              <ImagePickerField
                label={t('clientProfile.photoLabel')}
                hint={t('clientProfile.personalInfoSub')}
                value={clientForm.photoUrl}
                alt={clientForm.displayName || t('clientProfile.photoLabel')}
                kind="user"
                testId="input-onboarding-client-photo"
                onChange={(nextPhoto) =>
                  setClientForm((prev) => ({ ...prev, photoUrl: nextPhoto }))
                }
              />

              <label className="block text-xs font-semibold text-foreground">
                {t('clientProfile.fullName')}
                <div className="relative mt-1">
                  <AppUserSettingsIcon
                    size={16}
                    className="pointer-events-none absolute start-3.5 top-3 text-[#181b18]"
                    aria-hidden={true}
                  />
                  <input
                    type="text"
                    required
                    value={clientForm.displayName}
                    onChange={(e) =>
                      setClientForm({ ...clientForm, displayName: e.target.value })
                    }
                    placeholder="Jean Dupont"
                    data-testid="input-onboarding-client-name"
                    className="h-11 w-full rounded-xl border border-border bg-background ps-10 pe-3 text-sm font-normal outline-none focus:border-[#2f6f1d]"
                  />
                </div>
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-xs font-semibold text-foreground">
                  {t('clientProfile.personalEmail')}
                  <div className="relative mt-1">
                    <AppEnvelopeIcon
                      size={16}
                      className="pointer-events-none absolute start-3.5 top-3 text-[#181b18]"
                      aria-hidden={true}
                    />
                    <input
                      type="email"
                      required
                      value={clientForm.personalEmail}
                      onChange={(e) =>
                        setClientForm({ ...clientForm, personalEmail: e.target.value })
                      }
                      placeholder="prenom.nom@gmail.com"
                      data-testid="input-onboarding-client-email"
                      className="h-11 w-full rounded-xl border border-border bg-background ps-10 pe-3 text-sm font-normal outline-none focus:border-[#2f6f1d]"
                    />
                  </div>
                </label>

                <label className="block text-xs font-semibold text-foreground">
                  {t('clientProfile.companyEmail')}
                  <div className="relative mt-1">
                    <AppCompanyBuildingIcon
                      size={16}
                      className="pointer-events-none absolute start-3.5 top-3 text-[#181b18]"
                      aria-hidden={true}
                    />
                    <input
                      type="email"
                      value={clientForm.companyEmail}
                      onChange={(e) =>
                        setClientForm({ ...clientForm, companyEmail: e.target.value })
                      }
                      placeholder="contact@societe.com"
                      data-testid="input-onboarding-client-company-email"
                      className="h-11 w-full rounded-xl border border-border bg-background ps-10 pe-3 text-sm font-normal outline-none focus:border-[#2f6f1d]"
                    />
                  </div>
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="block text-xs font-semibold text-foreground">
                  <span>{t('clientProfile.phone')}</span>
                  <div className="mt-1">
                    <PhoneNumberInput
                      required
                      value={clientForm.phone}
                      countryName={clientForm.country}
                      onCountryPresetSelect={(preset) => {
                        syncCountryFromName(preset.code);
                        setClientForm((prev) => ({
                          ...prev,
                          country: prev.country.trim() || preset.name,
                        }));
                      }}
                      onChange={(nextPhone) =>
                        setClientForm((prev) => ({ ...prev, phone: nextPhone }))
                      }
                      testId="input-onboarding-client-phone"
                      heightClass="h-11"
                    />
                  </div>
                </div>

                <label className="block text-xs font-semibold text-foreground">
                  {t('clientProfile.profession')}
                  <div className="relative mt-1">
                    <Briefcase
                      size={16}
                      className="pointer-events-none absolute start-3.5 top-3 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      required
                      value={clientForm.profession}
                      onChange={(e) =>
                        setClientForm({ ...clientForm, profession: e.target.value })
                      }
                      placeholder={t('clientProfile.professionPh')}
                      className="h-11 w-full rounded-xl border border-border bg-background ps-10 pe-3 text-sm font-normal outline-none focus:border-[#2f6f1d]"
                    />
                  </div>
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-xs font-semibold text-foreground">
                  {t('clientProfile.country')}
                  <div className="mt-1">
                    <CountrySelect
                      required
                      value={clientForm.country}
                      testId="input-onboarding-client-country"
                      onChange={(val, preset) => {
                        if (preset) syncCountryFromName(preset.code);
                        setClientForm((prev) => ({ ...prev, country: val }));
                      }}
                    />
                  </div>
                </label>

                <label className="block text-xs font-semibold text-foreground">
                  {t('clientProfile.city')}
                  <div className="relative mt-1">
                    <MapPin
                      size={16}
                      className="pointer-events-none absolute start-3.5 top-3 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      required
                      value={clientForm.city}
                      onChange={(e) => setClientForm({ ...clientForm, city: e.target.value })}
                      className="h-11 w-full rounded-xl border border-border bg-background ps-10 pe-3 text-sm font-normal outline-none focus:border-[#2f6f1d]"
                    />
                  </div>
                </label>
              </div>

              {!user && (
                <div className="rounded-2xl border border-[#cbe8a6] bg-[#edf9df]/70 p-4 space-y-3">
                  <label className="block text-xs font-semibold text-foreground">
                    {t('home.passwordLabel')}
                    <div className="relative mt-1">
                      <Lock
                        size={15}
                        className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <input
                        type={showSignupPassword ? 'text' : 'password'}
                        value={signupPassword}
                        onChange={(e) => {
                          setSignupPassword(e.target.value);
                          setWizardError(null);
                        }}
                        placeholder={t('home.passwordPlaceholder')}
                        data-testid="input-onboarding-client-password"
                        className="h-11 w-full rounded-xl border border-border bg-white ps-10 pe-11 text-sm font-normal outline-none focus:border-[#2f6f1d]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSignupPassword((p) => !p)}
                        aria-label={showSignupPassword ? 'Hide' : 'Show'}
                        className="absolute end-2.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-muted"
                      >
                        {showSignupPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </label>
                </div>
              )}

              {(wizardError || authError) && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {wizardError ?? authError}
                </p>
              )}

              {needsEmailProviderSetup && <FirebaseEmailSetupGuide />}
              {needsFacebookProviderSetup && <FirebaseFacebookSetupGuide />}

              {user ? (
                <button
                  type="submit"
                  disabled={submittingWizard}
                  data-testid="button-onboarding-create-client"
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#a3eb58] px-5 py-3 text-sm font-bold text-[#181b18] shadow-xs transition-colors hover:bg-[#93df46] disabled:opacity-55"
                >
                  {submittingWizard && <Loader2 size={16} className="animate-spin" />}
                  <span>{t('home.saveClientAuthBtn')}</span>
                </button>
              ) : (
                <div className="space-y-2.5 pt-1">
                  <button
                    type="submit"
                    disabled={submittingWizard}
                    data-testid="button-onboarding-create-client-email"
                    className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#a3eb58] px-5 py-3 text-sm font-bold text-[#181b18] shadow-xs transition-colors hover:bg-[#93df46] disabled:opacity-55"
                  >
                    {submittingWizard && <Loader2 size={16} className="animate-spin" />}
                    <span>{t('home.createClientEmailBtn')}</span>
                  </button>

                  <div className="flex items-center gap-3 py-1">
                    <span className="h-px flex-1 bg-slate-200" />
                    <span className="text-[11px] font-semibold text-slate-400">{t('login.or')}</span>
                    <span className="h-px flex-1 bg-slate-200" />
                  </div>

                  <button
                    type="button"
                    disabled={submittingWizard}
                    onClick={() => void handleFinalizeClientWithSocial('facebook')}
                    data-testid="button-onboarding-create-client-facebook"
                    className="flex min-h-[48px] w-full items-center justify-center gap-3 rounded-full border border-border bg-white px-5 py-3 text-sm font-semibold text-foreground shadow-2xs transition-colors hover:bg-[#edf9df] disabled:opacity-55"
                  >
                    <FacebookMark />
                    <span>{t('home.finishWithFacebook')}</span>
                  </button>

                  <button
                    type="button"
                    disabled={submittingWizard}
                    onClick={() => void handleFinalizeClientWithSocial('google')}
                    data-testid="button-onboarding-create-client-google"
                    className="flex min-h-[48px] w-full items-center justify-center gap-3 rounded-full border border-border bg-white px-5 py-3 text-sm font-semibold text-foreground shadow-2xs transition-colors hover:bg-[#f3f7f2] disabled:opacity-55"
                  >
                    <GoogleMark />
                    <span>{t('home.finishWithGoogle')}</span>
                  </button>
                </div>
              )}
            </form>
          </section>
        )}
      </main>
    </div>
  );
}
