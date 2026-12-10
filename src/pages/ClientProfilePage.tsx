import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Briefcase,
  Check,
  Loader2,
  LogOut,
  MapPin,
  Trash2,
} from 'lucide-react';
import {
  AppCompanyBuildingIcon,
  AppEnvelopeIcon,
  AppUserSettingsIcon,
} from '../components/AppIcons.tsx';
import type { UserProfile } from '../types.ts';
import { useAppPreferences } from '../context/AppPreferencesContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { syncClientPhotoOnActiveAppointments } from '../lib/firestoreStore.ts';
import { AppPreferencesPanel } from '../components/AppPreferencesPanel.tsx';
import { CountrySelect } from '../components/CountrySelect.tsx';
import { ImagePickerField } from '../components/ImagePickerField.tsx';
import { Layout } from '../components/Layout.tsx';
import { PhoneNumberInput } from '../components/PhoneNumberInput.tsx';

export function ClientProfilePage({
  currentPath,
  navigate,
}: {
  currentPath: string;
  navigate: (path: string) => void;
}) {
  const { user, profile, signInWithGoogle, updateProfile, logout, deleteMyAccount } = useAuth();
  const { countryPreset, t, syncCountryFromName } = useAppPreferences();
  const [confirmDeleteOwn, setConfirmDeleteOwn] = useState(false);
  const [deletingOwn, setDeletingOwn] = useState(false);
  const [accountErr, setAccountErr] = useState<string | null>(null);
  const [form, setForm] = useState<UserProfile>({
    uid: user?.uid ?? '',
    displayName: profile?.displayName ?? '',
    profession: profile?.profession ?? t('clientHome.defaultProfession'),
    city: profile?.city ?? countryPreset.defaultCity,
    country: profile?.country ?? countryPreset.name,
    email: profile?.personalEmail ?? profile?.email ?? user?.email ?? '',
    personalEmail: profile?.personalEmail ?? profile?.email ?? user?.email ?? '',
    companyEmail: profile?.companyEmail ?? '',
    phone: profile?.phone ?? `${countryPreset.phonePrefix} 06 12 34 56`,
    photoUrl: profile?.photoUrl ?? user?.photoURL ?? null,
  });

  const [baselineForm, setBaselineForm] = useState<UserProfile | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      const resolvedCountry = profile.country ?? countryPreset.name;
      const nextForm: UserProfile = {
        ...profile,
        country: resolvedCountry,
        personalEmail: profile.personalEmail ?? profile.email ?? user?.email ?? '',
        companyEmail: profile.companyEmail ?? '',
        photoUrl: profile.photoUrl ?? user?.photoURL ?? null,
      };
      setForm(nextForm);
      setBaselineForm(nextForm);
      if (profile.country) {
        syncCountryFromName(profile.country);
      }
    } else {
      setBaselineForm(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile, user?.email, user?.photoURL]);

  const isRegisteredClient = Boolean(user && profile?.onboardingCompleted);

  const isDirty = useMemo(() => {
    if (!isRegisteredClient || !baselineForm) return true;
    return (
      form.displayName.trim() !== baselineForm.displayName.trim() ||
      (form.personalEmail ?? form.email ?? '').trim() !==
        (baselineForm.personalEmail ?? baselineForm.email ?? '').trim() ||
      (form.companyEmail ?? '').trim() !== (baselineForm.companyEmail ?? '').trim() ||
      (form.phone ?? '').trim() !== (baselineForm.phone ?? '').trim() ||
      (form.country ?? '').trim() !== (baselineForm.country ?? '').trim() ||
      (form.city ?? '').trim() !== (baselineForm.city ?? '').trim() ||
      (form.profession ?? '').trim() !== (baselineForm.profession ?? '').trim() ||
      (form.photoUrl ?? null) !== (baselineForm.photoUrl ?? null)
    );
  }, [baselineForm, form, isRegisteredClient]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    setSaved(false);

    if (!user) {
      await signInWithGoogle({
        personalEmail: form.personalEmail || form.email,
        companyEmail: form.companyEmail || '',
      });
      return;
    }

    setSaving(true);
    try {
      const wasOnboarded = Boolean(profile?.onboardingCompleted);
      const personalEmail = (form.personalEmail || form.email || user.email || '').trim();
      const nextPhotoUrl = form.photoUrl ?? null;
      const savedPayload: UserProfile = {
        ...form,
        uid: user.uid,
        displayName: form.displayName.trim(),
        email: personalEmail,
        personalEmail,
        companyEmail: (form.companyEmail || '').trim(),
        phone: form.phone.trim(),
        country: (form.country || countryPreset.name).trim(),
        city: form.city.trim(),
        profession: form.profession.trim(),
        photoUrl: nextPhotoUrl,
        accountType: profile?.accountType ?? 'client',
        onboardingCompleted: true,
      };
      await updateProfile(savedPayload);
      await syncClientPhotoOnActiveAppointments(user.uid, nextPhotoUrl);
      setBaselineForm(savedPayload);
      setForm(savedPayload);
      setSaved(true);
      if (!wasOnboarded) {
        navigate('/client');
      }
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : t('clientProfile.saveError'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Layout
      space="client"
      currentPath={currentPath}
      navigate={navigate}
      sectionTitle={t('clientProfile.sectionTitle')}
      headerBadge={{ label: t('nav.clientSpace'), tone: 'green' }}
      onBack={() => navigate('/')}
    >
      <div className="mx-auto max-w-[760px] space-y-5">
        {/* Profile Editor Card */}
        <div className="rounded-3xl border border-[#e1eae0] bg-card p-6 shadow-2xs md:p-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            <ImagePickerField
              label={t('clientProfile.photoLabel')}
              hint={t('clientProfile.personalInfoSub')}
              value={form.photoUrl}
              alt={form.displayName || t('clientProfile.photoLabel')}
              kind="user"
              testId="input-profile-photo"
              onChange={(nextPhoto) => {
                setForm((prev) => ({ ...prev, photoUrl: nextPhoto }));
                setSaved(false);
              }}
            />

            <label className="block text-xs font-bold text-[#181b18] sm:text-sm">
              {t('clientProfile.fullName')}
              <div className="relative mt-1.5">
                <AppUserSettingsIcon
                  size={16}
                  className="pointer-events-none absolute start-3.5 top-3.5 text-[#181b18]"
                  aria-hidden={true}
                />
                <input
                  type="text"
                  required
                  value={form.displayName}
                  onChange={(e) => {
                    setForm({ ...form, displayName: e.target.value });
                    setSaved(false);
                  }}
                  placeholder="Jean Dupont"
                  data-testid="input-profile-name"
                  className="h-11.5 w-full rounded-2xl border border-[#e1eae0] bg-[#f8faf7] ps-10 pe-4 text-sm font-normal outline-none focus:border-[#2f6f1d] focus:bg-white focus:ring-3 focus:ring-[#a3eb58]/30"
                />
              </div>
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-bold text-[#181b18] sm:text-sm">
                {t('clientProfile.personalEmail')}
                <div className="relative mt-1.5">
                  <AppEnvelopeIcon
                    size={16}
                    className="pointer-events-none absolute start-3.5 top-3.5 text-[#181b18]"
                    aria-hidden={true}
                  />
                  <input
                    type="email"
                    required
                    value={form.personalEmail ?? form.email}
                    onChange={(e) => {
                      setForm({ ...form, email: e.target.value, personalEmail: e.target.value });
                      setSaved(false);
                    }}
                    placeholder="exemple@domaine.com"
                    data-testid="input-profile-email"
                    className="h-11.5 w-full rounded-2xl border border-[#e1eae0] bg-[#f8faf7] ps-10 pe-4 text-sm font-normal outline-none focus:border-[#2f6f1d] focus:bg-white focus:ring-3 focus:ring-[#a3eb58]/30"
                  />
                </div>
              </label>

              <label className="block text-xs font-bold text-[#181b18] sm:text-sm">
                {t('clientProfile.companyEmail')}
                <div className="relative mt-1.5">
                  <AppCompanyBuildingIcon
                    size={16}
                    className="pointer-events-none absolute start-3.5 top-3.5 text-[#181b18]"
                    aria-hidden={true}
                  />
                  <input
                    type="email"
                    value={form.companyEmail ?? ''}
                    onChange={(e) => {
                      setForm({ ...form, companyEmail: e.target.value });
                      setSaved(false);
                    }}
                    placeholder="contact@societe.com"
                    data-testid="input-profile-company-email"
                    className="h-11.5 w-full rounded-2xl border border-[#e1eae0] bg-[#f8faf7] ps-10 pe-4 text-sm font-normal outline-none focus:border-[#2f6f1d] focus:bg-white focus:ring-3 focus:ring-[#a3eb58]/30"
                  />
                </div>
              </label>
            </div>

            <div className="block text-xs font-bold text-[#181b18] sm:text-sm">
              <span>{t('clientProfile.phone')}</span>
              <div className="mt-1.5">
                <PhoneNumberInput
                  required
                  value={form.phone}
                  countryName={form.country}
                  onCountryPresetSelect={(preset) => {
                    syncCountryFromName(preset.code);
                    setForm((prev) => ({
                      ...prev,
                      country: prev.country?.trim() ? prev.country : preset.name,
                    }));
                    setSaved(false);
                  }}
                  onChange={(nextPhone) => {
                    setForm((prev) => ({ ...prev, phone: nextPhone }));
                    setSaved(false);
                  }}
                  testId="input-profile-phone"
                  heightClass="h-11.5"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-bold text-[#181b18] sm:text-sm">
                {t('clientProfile.country')}
                <div className="mt-1.5">
                  <CountrySelect
                    required
                    value={form.country ?? countryPreset.name}
                    testId="input-profile-country"
                    iconClassName="text-[#5f6c60]"
                    className="h-11.5 w-full rounded-2xl border border-[#e1eae0] bg-[#f8faf7] ps-10 pe-4 text-sm font-normal text-[#181b18] outline-none focus:border-[#2f6f1d] focus:bg-white focus:ring-3 focus:ring-[#a3eb58]/30"
                    onChange={(val, preset) => {
                      if (preset) syncCountryFromName(preset.code);
                      setForm((prev) => ({ ...prev, country: val }));
                      setSaved(false);
                    }}
                  />
                </div>
              </label>

              <label className="block text-xs font-bold text-[#181b18] sm:text-sm">
                {t('clientProfile.city')}
                <div className="relative mt-1.5">
                  <MapPin
                    size={16}
                    className="pointer-events-none absolute start-3.5 top-3.5 text-[#5f6c60]"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    required
                    value={form.city}
                    onChange={(e) => {
                      setForm({ ...form, city: e.target.value });
                      setSaved(false);
                    }}
                    placeholder={countryPreset.defaultCity}
                    data-testid="input-profile-city"
                    className="h-11.5 w-full rounded-2xl border border-[#e1eae0] bg-[#f8faf7] ps-10 pe-4 text-sm font-normal outline-none focus:border-[#2f6f1d] focus:bg-white focus:ring-3 focus:ring-[#a3eb58]/30"
                  />
                </div>
              </label>
            </div>

            <label className="block text-xs font-bold text-[#181b18] sm:text-sm">
              {t('clientProfile.profession')}
              <div className="relative mt-1.5">
                <Briefcase
                  size={16}
                  className="pointer-events-none absolute start-3.5 top-3.5 text-[#5f6c60]"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  required
                  value={form.profession}
                  onChange={(e) => {
                    setForm({ ...form, profession: e.target.value });
                    setSaved(false);
                  }}
                  placeholder={t('clientProfile.professionPh')}
                  data-testid="input-profile-profession"
                  className="h-11.5 w-full rounded-2xl border border-[#e1eae0] bg-[#f8faf7] ps-10 pe-4 text-sm font-normal outline-none focus:border-[#2f6f1d] focus:bg-white focus:ring-3 focus:ring-[#a3eb58]/30"
                />
              </div>
            </label>

            {saveError && <p className="text-xs font-medium text-destructive">{saveError}</p>}

            {saved && (
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2f6f1d]">
                <Check size={14} aria-hidden="true" />
                <span>{t('settings.saved')}</span>
              </p>
            )}

            {(!isRegisteredClient || isDirty) && (
              <button
                type="submit"
                disabled={saving}
                data-testid="button-save-profile"
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#a3eb58] px-5 py-3.5 text-sm font-bold text-[#181b18] shadow-xs transition-colors hover:bg-[#93df46] disabled:opacity-55"
              >
                {saving && <Loader2 size={16} className="animate-spin" />}
                <span>
                  {user ? t('clientProfile.saveBtn') : t('clientProfile.createBtn')}
                </span>
              </button>
            )}

            {!isRegisteredClient && (
              <div className="pt-2 text-center text-xs text-[#5f6c60]">
                {user ? (
                  <button
                    type="button"
                    onClick={() => navigate('/client')}
                    className="font-semibold text-[#2f6f1d] underline underline-offset-4 hover:text-[#181b18]"
                  >
                    {t('clientProfile.goToBooking')}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void signInWithGoogle()}
                    className="font-semibold text-[#2f6f1d] underline underline-offset-4 hover:text-[#181b18]"
                  >
                    {t('clientProfile.alreadyClient')}
                  </button>
                )}
              </div>
            )}
          </form>

          {user && (
            <div className="mt-6 space-y-3 border-t border-[#eef3eb] pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-[#181b18]">{t('settings.logout')}</p>
                  <p className="text-[11px] text-[#5f6c60]">{t('settings.logoutDesc')}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    void logout().then(() => navigate('/'));
                  }}
                  data-testid="button-client-logout"
                  className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-xs font-bold text-destructive hover:bg-red-100"
                >
                  <LogOut size={13} />
                  <span>{t('settings.logout')}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#eef3eb] pt-3">
                <div>
                  <p className="text-xs font-bold text-[#181b18]">
                    {t('settings.deleteAccount')}
                  </p>
                  <p className="text-[11px] text-[#5f6c60]">
                    {t('settings.deleteAccountDesc')}
                  </p>
                </div>
                {!confirmDeleteOwn ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteOwn(true)}
                    data-testid="button-client-delete-account"
                    className="inline-flex items-center gap-1.5 rounded-full border border-red-200 px-4 py-2 text-xs font-semibold text-destructive hover:bg-red-50"
                  >
                    <Trash2 size={13} />
                    <span>{t('settings.deleteAccount')}</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteOwn(false)}
                      className="rounded-full border border-[#e1eae0] px-3 py-1.5 text-xs font-semibold"
                    >
                      {t('common.cancel')}
                    </button>
                    <button
                      type="button"
                      disabled={deletingOwn}
                      onClick={() => {
                        setDeletingOwn(true);
                        setAccountErr(null);
                        void deleteMyAccount()
                          .then(() => navigate('/'))
                          .catch((err) =>
                            setAccountErr(
                              err instanceof Error ? err.message : t('clientProfile.deleteError'),
                            ),
                          )
                          .finally(() => setDeletingOwn(false));
                      }}
                      className="rounded-full bg-destructive px-3.5 py-1.5 text-xs font-bold text-white disabled:opacity-55"
                    >
                      {deletingOwn ? '…' : t('common.confirm')}
                    </button>
                  </div>
                )}
              </div>

              {accountErr && (
                <p className="text-xs font-medium text-destructive">{accountErr}</p>
              )}
            </div>
          )}
        </div>

        {/* Language, Theme, International & GPS Preferences Card */}
        <section
          data-testid="client-preferences-card"
          className="rounded-3xl border border-[#e1eae0] bg-card p-6 shadow-2xs md:p-8"
        >
          <div className="mb-5 border-b border-[#eef3eb] pb-4">
            <h2 className="display text-lg font-bold text-[#181b18] md:text-xl">
              {t('prefs.title')}
            </h2>
            <p className="mt-0.5 text-xs text-[#5f6c60]">{t('prefs.subtitle')}</p>
          </div>
          <AppPreferencesPanel />
        </section>
      </div>
    </Layout>
  );
}
