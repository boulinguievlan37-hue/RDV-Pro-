import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Bell,
  BellRing,
  Briefcase,
  Check,
  ChevronDown,
  ChevronRight,
  Globe2,
  Link2,
  Loader2,
  LogOut,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AppEnvelopeIcon,
  AppFinancialPlanningIcon,
} from '../components/AppIcons.tsx';
import type { CalendarSyncStatus, Company, EmailTemplate } from '../types.ts';
import {
  buildTimeSlotsGrid,
  clampSlotStepMinutes,
  normalizeOpeningDays,
  ORDERED_WEEKDAYS,
  toggleWorkingDayInList,
} from '../lib/scheduleSlots.ts';
import { useAppPreferences } from '../context/AppPreferencesContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { formatTpl, translateSoundPreset, translateWeekday } from '../lib/i18n.ts';
import {
  getCompanySettingsDoc,
  saveCompanyProfile,
  saveCompanySettingsDoc,
  subscribeCompanies,
  subscribeCompanyEmailTemplates,
  updateCompanyScheduleConfig,
} from '../lib/firestoreStore.ts';
import {
  getBrowserNotificationPermission,
  loadNotificationPreferences,
  NOTIFICATION_SOUND_PRESETS,
  playNotificationSound,
  resolveSoundPresetForUrgency,
  saveNotificationPreferences,
  sendTestBrowserNotification,
  type NotificationPreferences,
  type NotificationSoundPreset,
} from '../lib/realtimeAlerts.ts';
import { AppPreferencesPanel } from '../components/AppPreferencesPanel.tsx';
import { AuthGateBanner } from '../components/AuthGateBanner.tsx';
import { CompanyGeolocationPicker } from '../components/CompanyGeolocationPicker.tsx';
import { EmailTemplatesPanel } from '../components/EmailTemplatesPanel.tsx';
import { ImagePickerField } from '../components/ImagePickerField.tsx';
import { Layout } from '../components/Layout.tsx';
import { PhoneNumberInput } from '../components/PhoneNumberInput.tsx';
import { QueryState } from '../components/QueryState.tsx';

const ALL_DAYS = [...ORDERED_WEEKDAYS];

type SettingsSection =
  | 'account'
  | 'preferences'
  | 'notifications'
  | 'emailTemplates'
  | 'services'
  | 'ai'
  | 'security';

export function CompanySettingsPage({
  currentPath,
  navigate,
  companyId,
  onSelectCompanyId,
}: {
  currentPath: string;
  navigate: (path: string) => void;
  companyId: string;
  onSelectCompanyId: (id: string) => void;
}) {
  const { user, authReady, profile, logout, deleteMyAccount } = useAuth();
  const { language, countryPreset, t, syncCountryFromName } = useAppPreferences();
  const syncedCompanyIdRef = useRef<string | null>(null);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [confirmDeleteOwn, setConfirmDeleteOwn] = useState(false);
  const [accountActionError, setAccountActionError] = useState<string | null>(null);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loadingCompanies, setLoadingCompanies] = useState(true);
  const [loadingSettings, setLoadingSettings] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [openSection, setOpenSection] = useState<SettingsSection | null>('account');
  const [accountTab, setAccountTab] = useState<'profile' | 'hours'>('profile');

  const [form, setForm] = useState({
    name: '',
    sector: '',
    country: countryPreset.name,
    locality: '',
    city: '',
    email: '',
    phone: '',
    address: '',
    latitude: countryPreset.defaultLat,
    longitude: countryPreset.defaultLng,
    open: '08:00',
    close: '18:30',
    duration: '30',
    logoUrl: null as string | null,
  });
  const [baselineCompanyForm, setBaselineCompanyForm] = useState<typeof form | null>(null);
  const [openingDays, setOpeningDays] = useState<string[]>([]);

  const [preferences, setPreferences] = useState({
    reminder24h: true,
    reminder2h: true,
    reminder30m: true,
    followUpMessage: false,
    aiEnabled: true,
    aiInstructions: '',
    bufferMinutes: '10',
    calendarSyncStatus: 'not_connected' as CalendarSyncStatus,
  });
  const [baselinePreferences, setBaselinePreferences] = useState({
    reminder24h: true,
    reminder2h: true,
    reminder30m: true,
    followUpMessage: false,
    aiEnabled: true,
    aiInstructions: '',
    bufferMinutes: '10',
    calendarSyncStatus: 'not_connected' as CalendarSyncStatus,
  });

  const [notifPrefs, setNotifPrefs] = useState<NotificationPreferences>(() =>
    loadNotificationPreferences(),
  );
  const [testAlertStatus, setTestAlertStatus] = useState<string | null>(null);
  const [browserNotifPermission, setBrowserNotifPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => getBrowserNotificationPermission());

  useEffect(() => {
    saveNotificationPreferences(notifPrefs);
  }, [notifPrefs]);

  const [savingCompany, setSavingCompany] = useState(false);
  const [savedCompany, setSavedCompany] = useState(false);
  const [companySaveError, setCompanySaveError] = useState<string | null>(null);

  const [savingPrefs, setSavingPrefs] = useState(false);
  const [savedPrefs, setSavedPrefs] = useState(false);
  const [prefsSaveError, setPrefsSaveError] = useState<string | null>(null);

  const [togglingCalendar, setTogglingCalendar] = useState(false);
  const [quickPrompt, setQuickPrompt] = useState('');

  const [emailTemplates, setEmailTemplates] = useState<EmailTemplate[]>([]);
  const [loadingTemplates, setLoadingTemplates] = useState(false);
  const [templatesError, setTemplatesError] = useState<string | null>(null);

  const ownedCompanies = useMemo(
    () => (user ? companies.filter((c) => c.ownerId === user.uid) : []),
    [companies, user],
  );

  const activeCompany = useMemo(
    () =>
      ownedCompanies.find((c) => c.id === (profile?.activeCompanyId ?? companyId)) ??
      ownedCompanies[0] ??
      null,
    [ownedCompanies, profile?.activeCompanyId, companyId],
  );

  useEffect(() => {
    if (activeCompany && activeCompany.id !== companyId) {
      onSelectCompanyId(activeCompany.id);
    }
  }, [activeCompany, companyId, onSelectCompanyId]);

  useEffect(() => {
    const unsub = subscribeCompanies(
      (list) => {
        setCompanies(list);
        setLoadingCompanies(false);
      },
      (err) => {
        setLoadError(err.message);
        setLoadingCompanies(false);
      },
    );
    return unsub;
  }, []);

  useEffect(() => {
    if (!activeCompany || !user) return;

    const switchedCompany = syncedCompanyIdRef.current !== activeCompany.id;
    const nextSnapshot = {
      name: activeCompany.name,
      sector: activeCompany.sector,
      country: activeCompany.country || countryPreset.name,
      locality: activeCompany.locality || activeCompany.city,
      city: activeCompany.city,
      email: activeCompany.contactEmail,
      phone: activeCompany.publicPhone,
      address: activeCompany.address,
      latitude: Number.isFinite(activeCompany.latitude)
        ? activeCompany.latitude
        : countryPreset.defaultLat,
      longitude: Number.isFinite(activeCompany.longitude)
        ? activeCompany.longitude
        : countryPreset.defaultLng,
      open: activeCompany.openingTime,
      close: activeCompany.closingTime,
      duration: String(activeCompany.averageDuration),
      logoUrl: activeCompany.logoUrl ?? null,
    };

    if (switchedCompany) {
      setSavedCompany(false);
      setSavedPrefs(false);
      setLoadError(null);
      setForm(nextSnapshot);
      setBaselineCompanyForm(nextSnapshot);
      setOpeningDays(activeCompany.openingDays);
      syncedCompanyIdRef.current = activeCompany.id;
      if (activeCompany.country) {
        syncCountryFromName(activeCompany.country);
      }
    } else {
      setBaselineCompanyForm(nextSnapshot);
      setOpeningDays(activeCompany.openingDays);
    }

    if (!switchedCompany) return;

    let cancelled = false;
    setLoadingSettings(true);
    void getCompanySettingsDoc(activeCompany.id)
      .then((settings) => {
        if (cancelled) return;
        if (settings) {
          const loadedPrefs = {
            reminder24h: settings.reminder24h,
            reminder2h: settings.reminder2h,
            reminder30m: settings.reminder30m !== false,
            followUpMessage: settings.followUpMessage,
            aiEnabled: settings.aiEnabled,
            aiInstructions: settings.aiInstructions ?? '',
            bufferMinutes: String(settings.bufferMinutes ?? 10),
            calendarSyncStatus: settings.calendarSyncStatus,
          };
          setPreferences(loadedPrefs);
          setBaselinePreferences(loadedPrefs);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(
            err instanceof Error ? err.message : t('settings.savePrefsError'),
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingSettings(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeCompany, user, countryPreset.defaultLat, countryPreset.defaultLng, countryPreset.name, syncCountryFromName, t]);

  useEffect(() => {
    if (!activeCompany || !user) {
      setEmailTemplates([]);
      return;
    }
    setLoadingTemplates(true);
    setTemplatesError(null);
    const unsub = subscribeCompanyEmailTemplates(
      activeCompany.id,
      user.uid,
      (list) => {
        setEmailTemplates(list);
        setLoadingTemplates(false);
      },
      (err) => {
        setTemplatesError(err.message);
        setLoadingTemplates(false);
      },
    );
    return unsub;
  }, [activeCompany, user]);

  const toggleDay = (day: string, checked: boolean) => {
    setSavedCompany(false);
    setCompanySaveError(null);
    const nextDays = checked
      ? toggleWorkingDayInList(
          openingDays.filter((d) => d !== day),
          day,
        )
      : normalizeOpeningDays(openingDays.filter((d) => d !== day));
    setOpeningDays(nextDays);
    if (activeCompany && user) {
      void updateCompanyScheduleConfig(activeCompany.id, { openingDays: nextDays })
        .then(() => {
          setSavedCompany(true);
        })
        .catch((err) => {
          setCompanySaveError(
            err instanceof Error
              ? err.message
              : t('settings.syncDaysError'),
          );
        });
    }
  };

  const isCompanyDirty = useMemo(() => {
    if (!activeCompany || !baselineCompanyForm) return false;
    return (
      form.name.trim() !== baselineCompanyForm.name.trim() ||
      form.sector.trim() !== baselineCompanyForm.sector.trim() ||
      form.country.trim() !== baselineCompanyForm.country.trim() ||
      form.locality.trim() !== baselineCompanyForm.locality.trim() ||
      form.city.trim() !== baselineCompanyForm.city.trim() ||
      form.email.trim() !== baselineCompanyForm.email.trim() ||
      form.phone.trim() !== baselineCompanyForm.phone.trim() ||
      form.address.trim() !== baselineCompanyForm.address.trim() ||
      Math.abs(form.latitude - baselineCompanyForm.latitude) > 1e-6 ||
      Math.abs(form.longitude - baselineCompanyForm.longitude) > 1e-6 ||
      form.open !== baselineCompanyForm.open ||
      form.close !== baselineCompanyForm.close ||
      form.duration !== baselineCompanyForm.duration ||
      (form.logoUrl ?? null) !== (baselineCompanyForm.logoUrl ?? null)
    );
  }, [activeCompany, baselineCompanyForm, form]);

  const handleSaveCompany = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeCompany || !user) return;
    setSavingCompany(true);
    setSavedCompany(false);
    setCompanySaveError(null);
    const normalizedCity = (form.city || form.locality).trim();
    const normalizedLocality = (form.locality || form.city).trim();
    try {
      await saveCompanyProfile(activeCompany.id, user.uid, {
        name: form.name,
        sector: form.sector,
        city: normalizedCity,
        locality: normalizedLocality,
        country: form.country,
        latitude: form.latitude,
        longitude: form.longitude,
        contactEmail: form.email,
        publicPhone: form.phone,
        address: form.address,
        openingDays: normalizeOpeningDays(openingDays),
        openingTime: form.open,
        closingTime: form.close,
        averageDuration: Number(form.duration),
        logoUrl: form.logoUrl,
      });
      const savedSnapshot = {
        ...form,
        city: normalizedCity,
        locality: normalizedLocality,
      };
      setForm(savedSnapshot);
      setBaselineCompanyForm(savedSnapshot);
      setSavedCompany(true);
    } catch (err) {
      setCompanySaveError(
        err instanceof Error ? err.message : t('settings.saveProfileError'),
      );
    } finally {
      setSavingCompany(false);
    }
  };

  const isNotificationsDirty =
    preferences.reminder30m !== baselinePreferences.reminder30m ||
    preferences.reminder24h !== baselinePreferences.reminder24h ||
    preferences.reminder2h !== baselinePreferences.reminder2h ||
    preferences.followUpMessage !== baselinePreferences.followUpMessage;

  const isAiDirty =
    preferences.aiEnabled !== baselinePreferences.aiEnabled ||
    preferences.bufferMinutes !== baselinePreferences.bufferMinutes ||
    preferences.aiInstructions.trim() !== baselinePreferences.aiInstructions.trim();

  const handleSavePreferences = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!activeCompany || !user) return;
    setSavingPrefs(true);
    setSavedPrefs(false);
    setPrefsSaveError(null);
    const normalizedInstructions = preferences.aiInstructions.trim();
    const normalizedBuffer = String(Number(preferences.bufferMinutes) || 10);
    try {
      await saveCompanySettingsDoc(activeCompany.id, user.uid, {
        reminder24h: preferences.reminder24h,
        reminder2h: preferences.reminder2h,
        reminder30m: preferences.reminder30m,
        followUpMessage: preferences.followUpMessage,
        calendarSyncStatus: preferences.calendarSyncStatus,
        aiEnabled: preferences.aiEnabled,
        aiInstructions: normalizedInstructions || null,
        bufferMinutes: Number(normalizedBuffer),
      });
      const committed = {
        ...preferences,
        aiInstructions: normalizedInstructions,
        bufferMinutes: normalizedBuffer,
      };
      setPreferences(committed);
      setBaselinePreferences(committed);
      setSavedPrefs(true);
    } catch (err) {
      setPrefsSaveError(
        err instanceof Error ? err.message : t('settings.savePrefsError'),
      );
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleToggleCalendarSync = async () => {
    if (!activeCompany || !user) return;
    setTogglingCalendar(true);
    setPrefsSaveError(null);
    const nextStatus: CalendarSyncStatus =
      preferences.calendarSyncStatus === 'connected' ? 'not_connected' : 'connected';
    try {
      await saveCompanySettingsDoc(activeCompany.id, user.uid, {
        reminder24h: preferences.reminder24h,
        reminder2h: preferences.reminder2h,
        reminder30m: preferences.reminder30m,
        followUpMessage: preferences.followUpMessage,
        calendarSyncStatus: nextStatus,
        aiEnabled: preferences.aiEnabled,
        aiInstructions: preferences.aiInstructions.trim() || null,
        bufferMinutes: Number(preferences.bufferMinutes) || 10,
      });
      setPreferences((prev) => ({
        ...prev,
        calendarSyncStatus: nextStatus,
      }));
      setBaselinePreferences((prev) => ({
        ...prev,
        calendarSyncStatus: nextStatus,
      }));
    } catch (err) {
      setPrefsSaveError(
        err instanceof Error ? err.message : t('settings.syncUpdateError'),
      );
    } finally {
      setTogglingCalendar(false);
    }
  };

  const handleQuickInstructionSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!quickPrompt.trim() || !activeCompany || !user) return;
    const nextInstructions = preferences.aiInstructions
      ? `${preferences.aiInstructions}\n${quickPrompt.trim()}`
      : quickPrompt.trim();
    const nextPrefs = { ...preferences, aiInstructions: nextInstructions };
    setPreferences(nextPrefs);
    setQuickPrompt('');
    setOpenSection('ai');
    await saveCompanySettingsDoc(activeCompany.id, user.uid, {
      ...nextPrefs,
      bufferMinutes: Number(nextPrefs.bufferMinutes) || 10,
      aiInstructions: nextInstructions,
    });
    setBaselinePreferences(nextPrefs);
    setSavedPrefs(true);
  };

  const handleToggleSound = () => {
    setNotifPrefs((prev) => {
      const nextEnabled = !prev.soundEnabled;
      const next = { ...prev, soundEnabled: nextEnabled };
      if (nextEnabled) {
        playNotificationSound(prev.soundPreset, prev.volume);
      }
      return next;
    });
  };

  const handleSelectSoundPreset = (preset: NotificationSoundPreset) => {
    setNotifPrefs((prev) => {
      const next = { ...prev, soundEnabled: true, soundPreset: preset };
      playNotificationSound(preset, next.volume);
      return next;
    });
  };

  const handleRequestBrowserNotif = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setBrowserNotifPermission('unsupported');
      setTestAlertStatus(t('settings.pushUnsupportedMsg'));
      return;
    }
    try {
      const result = await Notification.requestPermission();
      setBrowserNotifPermission(result);
      if (result === 'granted') {
        setNotifPrefs((prev) => ({ ...prev, browserPushEnabled: true }));
        sendTestBrowserNotification(activeCompany?.name ?? 'RDV Pro');
        setTestAlertStatus(t('settings.pushEnabledMsg'));
      } else if (result === 'denied') {
        setTestAlertStatus(t('settings.pushDeniedMsg'));
      }
    } catch {
      setBrowserNotifPermission(getBrowserNotificationPermission());
    }
  };

  const handleTestSoundAndPush = async () => {
    setTestAlertStatus(null);
    if (notifPrefs.soundEnabled) {
      const testPreset = resolveSoundPresetForUrgency(notifPrefs, 'high');
      playNotificationSound(testPreset, notifPrefs.volume);
    }

    if (browserNotifPermission === 'default') {
      await handleRequestBrowserNotif();
      return;
    }

    if (browserNotifPermission === 'granted' && notifPrefs.browserPushEnabled) {
      const sent = sendTestBrowserNotification(activeCompany?.name ?? 'RDV Pro');
      setTestAlertStatus(
        sent
          ? t('settings.pushTestSentMsg')
          : t('settings.pushTestBlockedMsg'),
      );
      return;
    }

    setTestAlertStatus(
      notifPrefs.soundEnabled
        ? t('settings.pushTestSoundMsg')
        : t('settings.pushTestMutedMsg'),
    );
  };

  const toggleAccordion = (sec: SettingsSection) => {
    setOpenSection((prev) => (prev === sec ? null : sec));
  };

  return (
    <Layout
      space="company"
      currentPath={currentPath}
      navigate={navigate}
      sectionTitle={t('settings.title')}
      headerBadge={{
        label: preferences.aiEnabled ? t('settings.aiActive') : t('settings.aiPaused'),
        tone: preferences.aiEnabled ? 'green' : 'neutral',
      }}
      activeCompany={activeCompany}
      onBack={() => navigate('/company')}
    >
      {authReady && !user ? (
        <AuthGateBanner
          title={t('settings.authTitle')}
          detail={t('settings.authDetail')}
        />
      ) : loadingCompanies || loadingSettings ? (
        <QueryState loading />
      ) : loadError ? (
        <QueryState error={loadError} />
      ) : !activeCompany ? (
        <QueryState
          empty
          emptyTitle={t('settings.noCompanyTitle')}
          emptyDetail={t('settings.noCompanyDetail')}
        />
      ) : (
        <div className="mx-auto max-w-[900px] space-y-3.5">
          {/* 1. Compte Entreprise */}
          <div className="overflow-hidden rounded-3xl border border-[#e1eae0] bg-card shadow-2xs">
            <button
              type="button"
              onClick={() => toggleAccordion('account')}
              className="flex w-full items-center justify-between px-6 py-4 text-start hover:bg-[#f8faf7]"
            >
              <span className="display text-sm font-bold text-[#181b18] sm:text-base">
                {t('settings.account')}
              </span>
              {openSection === 'account' ? (
                <ChevronDown size={18} className="text-[#5f6c60]" />
              ) : (
                <ChevronRight size={18} className="text-[#5f6c60] rtl:rotate-180" />
              )}
            </button>

            {openSection === 'account' && (
              <div className="border-t border-border px-5 pb-5 pt-4">
                <div className="mb-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setAccountTab('profile')}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                      accountTab === 'profile'
                        ? 'bg-[#1c1f1d] text-white'
                        : 'bg-muted text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {t('settings.editProfileTab')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAccountTab('hours')}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                      accountTab === 'hours'
                        ? 'bg-[#1c1f1d] text-white'
                        : 'bg-muted text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {t('settings.openingHoursTab')}
                  </button>
                </div>

                <form onSubmit={handleSaveCompany} className="space-y-4">
                  {accountTab === 'profile' ? (
                    <div className="space-y-4">
                      <ImagePickerField
                        label={form.name || t('settings.account')}
                        hint={t('gps.pickerSubtitle')}
                        value={form.logoUrl}
                        alt={form.name || t('settings.account')}
                        kind="company"
                        testId="input-company-logo"
                        onChange={(nextLogo) => {
                          setForm((prev) => ({ ...prev, logoUrl: nextLogo }));
                          setSavedCompany(false);
                        }}
                      />

                      <div className="grid gap-3.5 sm:grid-cols-2">
                        <label className="block text-xs font-semibold text-foreground">
                          {t('home.structureName')}
                          <input
                            type="text"
                            required
                            value={form.name}
                            onChange={(e) => {
                              setForm({ ...form, name: e.target.value });
                              setSavedCompany(false);
                            }}
                            data-testid="input-company-name"
                            className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-[#2f6f1d]"
                          />
                        </label>
                        <label className="block text-xs font-semibold text-foreground">
                          {t('home.sector')}
                          <input
                            type="text"
                            required
                            value={form.sector}
                            onChange={(e) => {
                              setForm({ ...form, sector: e.target.value });
                              setSavedCompany(false);
                            }}
                            data-testid="input-company-sector"
                            className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-[#2f6f1d]"
                          />
                        </label>
                        <label className="block text-xs font-semibold text-foreground">
                          {t('home.companyEmail')}
                          <input
                            type="email"
                            required
                            value={form.email}
                            onChange={(e) => {
                              setForm({ ...form, email: e.target.value });
                              setSavedCompany(false);
                            }}
                            data-testid="input-company-email"
                            className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-[#2f6f1d]"
                          />
                        </label>
                        <div className="block text-xs font-semibold text-foreground">
                          <span>{t('home.publicPhone')}</span>
                          <div className="mt-1">
                            <PhoneNumberInput
                              required
                              value={form.phone}
                              countryName={form.country}
                              onCountryPresetSelect={(preset) => {
                                syncCountryFromName(preset.code);
                                setForm((prev) => ({
                                  ...prev,
                                  country: prev.country.trim() || preset.name,
                                }));
                                setSavedCompany(false);
                              }}
                              onChange={(nextPhone) => {
                                setForm((prev) => ({ ...prev, phone: nextPhone }));
                                setSavedCompany(false);
                              }}
                              testId="input-company-phone"
                              heightClass="h-10"
                            />
                          </div>
                        </div>
                      </div>

                      <CompanyGeolocationPicker
                        compact
                        testIdPrefix="settings-company-geo"
                        value={{
                          country: form.country,
                          locality: form.locality,
                          city: form.city,
                          address: form.address,
                          latitude: form.latitude,
                          longitude: form.longitude,
                        }}
                        onChange={(loc) => {
                          setForm((prev) => ({
                            ...prev,
                            country: loc.country,
                            locality: loc.locality,
                            city: loc.city,
                            address: loc.address,
                            latitude: loc.latitude,
                            longitude: loc.longitude,
                          }));
                          setSavedCompany(false);
                        }}
                      />
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="flex flex-wrap gap-2">
                        {ALL_DAYS.map((day) => {
                          const checked = openingDays.includes(day);
                          return (
                            <label key={day} className="cursor-pointer">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => toggleDay(day, e.target.checked)}
                                className="sr-only"
                              />
                                <span
                                  className={`inline-flex rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                                    checked
                                      ? 'border-[#cbe8a6] bg-[#edf9df] text-[#2f6f1d]'
                                      : 'border-border bg-background text-muted-foreground'
                                  }`}
                                >
                                  {translateWeekday(day, language)}
                                </span>
                              </label>
                            );
                          })}
                        </div>

                      <div className="grid gap-3 sm:grid-cols-3">
                        <label className="block text-xs font-semibold text-foreground">
                          {t('settings.openingTime')}
                          <input
                            type="time"
                            value={form.open}
                            onChange={(e) => {
                              setForm({ ...form, open: e.target.value });
                              setSavedCompany(false);
                            }}
                            className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 font-mono text-sm outline-none"
                          />
                        </label>
                        <label className="block text-xs font-semibold text-foreground">
                          {t('settings.closingTime')}
                          <input
                            type="time"
                            value={form.close}
                            onChange={(e) => {
                              setForm({ ...form, close: e.target.value });
                              setSavedCompany(false);
                            }}
                            className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 font-mono text-sm outline-none"
                          />
                        </label>
                        <label className="block text-xs font-semibold text-foreground">
                          {t('settings.avgDuration')}
                          <input
                            type="number"
                            min={15}
                            max={240}
                            step={5}
                            value={form.duration}
                            onChange={(e) => {
                              setForm({ ...form, duration: e.target.value });
                              setSavedCompany(false);
                            }}
                            className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 font-mono text-sm outline-none"
                          />
                        </label>
                      </div>

                      {(() => {
                        const previewStep = clampSlotStepMinutes(Number(form.duration));
                        const previewGrid = buildTimeSlotsGrid(
                          form.open,
                          form.close,
                          previewStep,
                        );
                        return (
                          <div className="rounded-xl border border-[#cbe8a6] bg-[#edf9df]/70 px-3.5 py-2.5 text-xs text-[#181b18]">
                            <p className="font-bold text-[#2f6f1d] font-mono tabular-nums">
                              {previewGrid.length} · {openingDays.length}/7 · {form.open || '08:00'} → {form.close || '18:30'} · {previewStep} min
                            </p>
                          </div>
                        );
                      })()}
                    </div>
                  )}

                  {companySaveError && (
                    <p className="text-xs font-medium text-destructive">{companySaveError}</p>
                  )}

                  {(savedCompany || isCompanyDirty) && (
                    <div className="flex items-center justify-between pt-2">
                      <span className="text-xs font-semibold text-[#2f6f1d]">
                        {savedCompany && !isCompanyDirty ? t('settings.saved') : ''}
                      </span>
                      {isCompanyDirty && (
                        <button
                          type="submit"
                          disabled={savingCompany}
                          data-testid="button-save-company-settings"
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#a3eb58] px-4 py-2 text-xs font-bold text-[#181b18] hover:bg-[#93df46] disabled:opacity-55"
                        >
                          {savingCompany ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <Check size={14} />
                          )}
                          <span>{t('settings.save')}</span>
                        </button>
                      )}
                    </div>
                  )}
                </form>
              </div>
            )}
          </div>

          {/* 1b. Langue, Thème & International (5 langues + thème + GPS) */}
          <div className="overflow-hidden rounded-3xl border border-[#e1eae0] bg-card shadow-2xs">
            <button
              type="button"
              onClick={() => toggleAccordion('preferences')}
              data-testid="button-accordion-preferences"
              className="flex w-full items-center justify-between px-6 py-4 text-start hover:bg-[#f8faf7]"
            >
              <span className="inline-flex items-center gap-2.5 display text-sm font-bold text-[#181b18] sm:text-base">
                <Globe2 size={17} className="text-[#2f6f1d]" />
                <span>{t('settings.preferences')}</span>
              </span>
              {openSection === 'preferences' ? (
                <ChevronDown size={18} className="text-[#5f6c60]" />
              ) : (
                <ChevronRight size={18} className="text-[#5f6c60] rtl:rotate-180" />
              )}
            </button>

            {openSection === 'preferences' && (
              <div className="border-t border-border p-5 sm:p-6">
                <AppPreferencesPanel />
              </div>
            )}
          </div>

          {/* 2. Notifications */}
          <div className="overflow-hidden rounded-3xl border border-[#e1eae0] bg-card shadow-2xs">
            <button
              type="button"
              onClick={() => toggleAccordion('notifications')}
              className="flex w-full items-center justify-between px-6 py-4 text-start hover:bg-[#f8faf7]"
            >
              <span className="inline-flex items-center gap-2.5 display text-sm font-bold text-[#181b18] sm:text-base">
                <Bell size={17} className="text-[#2f6f1d]" />
                <span>{t('settings.notifications')}</span>
              </span>
              {openSection === 'notifications' ? (
                <ChevronDown size={18} className="text-[#5f6c60]" />
              ) : (
                <ChevronRight size={18} className="text-[#5f6c60] rtl:rotate-180" />
              )}
            </button>

            {openSection === 'notifications' && (
              <div className="border-t border-border divide-y divide-border">
                <form onSubmit={handleSavePreferences} className="p-5 space-y-3.5">
                  <div className="rounded-xl border border-[#cbe8a6] bg-[#edf9df]/70 p-3.5">
                    <label className="flex items-start justify-between gap-3 text-sm font-semibold text-foreground">
                      <div>
                        <span className="inline-flex items-center gap-1.5">
                          <Sparkles size={14} className="text-[#2f6f1d]" aria-hidden="true" />
                          <span>{t('settings.autoEmail30mTitle')}</span>
                        </span>
                        <p className="mt-1 text-xs font-normal text-muted-foreground">
                          {t('settings.autoEmail30mDesc')}
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={preferences.reminder30m}
                        onChange={(e) => {
                          setPreferences({ ...preferences, reminder30m: e.target.checked });
                          setSavedPrefs(false);
                        }}
                        data-testid="input-reminder-30m"
                        className="mt-1 size-4 shrink-0 accent-[#2f6f1d]"
                      />
                    </label>
                  </div>

                  <label className="flex items-center justify-between text-sm font-medium text-foreground">
                    <span>{t('settings.reminder24h')}</span>
                    <input
                      type="checkbox"
                      checked={preferences.reminder24h}
                      onChange={(e) => {
                        setPreferences({ ...preferences, reminder24h: e.target.checked });
                        setSavedPrefs(false);
                      }}
                      className="size-4 accent-secondary"
                    />
                  </label>
                  <label className="flex items-center justify-between text-sm font-medium text-foreground">
                    <span>{t('settings.reminder2h')}</span>
                    <input
                      type="checkbox"
                      checked={preferences.reminder2h}
                      onChange={(e) => {
                        setPreferences({ ...preferences, reminder2h: e.target.checked });
                        setSavedPrefs(false);
                      }}
                      className="size-4 accent-secondary"
                    />
                  </label>
                  <label className="flex items-center justify-between text-sm font-medium text-foreground">
                    <span>{t('settings.followUpMsg')}</span>
                    <input
                      type="checkbox"
                      checked={preferences.followUpMessage}
                      onChange={(e) => {
                        setPreferences({ ...preferences, followUpMessage: e.target.checked });
                        setSavedPrefs(false);
                      }}
                      className="size-4 accent-secondary"
                    />
                  </label>

                  {prefsSaveError && (
                    <p className="text-xs font-medium text-destructive">{prefsSaveError}</p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setOpenSection('emailTemplates')}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2f6f1d] hover:underline"
                    >
                      <AppEnvelopeIcon size={13} className="text-[#181b18]" />
                      <span>{formatTpl(t('settings.manageEmailTemplates'), { count: emailTemplates.length })}</span>
                    </button>
                    <div className="flex items-center gap-3">
                      {savedPrefs && !isNotificationsDirty && (
                        <span className="text-xs font-semibold text-[#2f6f1d]">
                          {t('settings.remindersSaved')}
                        </span>
                      )}
                      {isNotificationsDirty && (
                        <button
                          type="submit"
                          disabled={savingPrefs}
                          data-testid="button-save-notifications-reminders"
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#1c1f1d] px-4 py-2 text-xs font-bold text-white hover:bg-[#2c312e] disabled:opacity-55"
                        >
                          {savingPrefs ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <Check size={14} />
                          )}
                          <span>{t('settings.saveReminders')}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </form>

                {/* Sound Ringtone & Push Notification Settings (for messages & new requests) */}
                <div className="bg-muted/20 p-5 space-y-4" data-testid="panel-sound-push-config">
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div>
                      <p className="text-xs font-bold text-foreground">
                        {t('settings.soundPushTitle')}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {t('settings.soundPushDesc')}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleToggleSound}
                        data-testid="button-toggle-alert-sound"
                        className={`inline-flex h-8 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full border px-3 text-[11px] font-semibold transition-colors ${
                          notifPrefs.soundEnabled
                            ? 'border-[#cbe8a6] bg-[#edf9df] text-[#2f6f1d]'
                            : 'border-border bg-card text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {notifPrefs.soundEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
                        <span>{notifPrefs.soundEnabled ? t('settings.soundOn') : t('settings.soundOff')}</span>
                      </button>

                      {browserNotifPermission === 'default' && (
                        <button
                          type="button"
                          onClick={() => void handleRequestBrowserNotif()}
                          data-testid="button-enable-browser-notifs"
                          className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full border border-amber-200 bg-amber-50 px-3 text-[11px] font-semibold text-amber-800 hover:bg-amber-100"
                        >
                          <Bell size={13} />
                          <span>{t('settings.enablePush')}</span>
                        </button>
                      )}

                      {browserNotifPermission === 'granted' && (
                        <button
                          type="button"
                          onClick={() =>
                            setNotifPrefs((prev) => ({
                              ...prev,
                              browserPushEnabled: !prev.browserPushEnabled,
                            }))
                          }
                          data-testid="button-toggle-browser-push"
                          className={`inline-flex h-8 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full border px-3 text-[11px] font-semibold transition-colors ${
                            notifPrefs.browserPushEnabled
                              ? 'border-[#cbe8a6] bg-[#edf9df] text-[#2f6f1d]'
                              : 'border-border bg-card text-muted-foreground'
                          }`}
                        >
                          <BellRing size={12} />
                          <span>
                            {notifPrefs.browserPushEnabled ? t('settings.pushActive') : t('settings.pushPaused')}
                          </span>
                        </button>
                      )}

                      {browserNotifPermission === 'denied' && (
                        <span
                          className="inline-flex h-8 items-center gap-1 rounded-full border border-red-200 bg-red-50 px-3 text-[11px] font-semibold text-destructive"
                          title={t('settings.pushDeniedMsg')}
                        >
                          <Bell size={12} />
                          <span>{t('settings.pushBlocked')}</span>
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => void handleTestSoundAndPush()}
                        data-testid="button-test-alert-sound-push"
                        className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full bg-[#a3eb58] px-3.5 text-[11px] font-bold text-[#181b18] hover:bg-[#93df46]"
                      >
                        <BellRing size={13} aria-hidden="true" />
                        <span>{t('settings.testSoundPush')}</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    {NOTIFICATION_SOUND_PRESETS.map((preset) => {
                      const selected = notifPrefs.soundPreset === preset.id;
                      const localizedPreset = translateSoundPreset(preset.id, language);
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleSelectSoundPreset(preset.id)}
                          data-testid={`button-sound-preset-${preset.id}`}
                          className={`rounded-lg border p-2.5 text-start transition-colors ${
                            selected
                              ? 'border-[#2f6f1d] bg-[#edf9df] ring-1 ring-[#a3eb58]'
                              : 'border-border bg-card hover:bg-muted/50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-foreground">{localizedPreset.label}</span>
                            {selected && <Check size={13} className="text-[#2f6f1d]" />}
                          </div>
                          <p className="mt-1 text-[11px] leading-snug text-muted-foreground">
                            {localizedPreset.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid gap-4 md:grid-cols-3 md:items-center">
                    <label className="block">
                      <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-foreground">
                        <span>{t('settings.volumeLabel')}</span>
                        <span className="font-mono tabular-nums text-muted-foreground">
                          {Math.round(notifPrefs.volume * 100)} %
                        </span>
                      </div>
                      <input
                        type="range"
                        min={20}
                        max={100}
                        step={5}
                        value={Math.round(notifPrefs.volume * 100)}
                        onChange={(e) =>
                          setNotifPrefs((prev) => ({
                            ...prev,
                            volume: Number(e.target.value) / 100,
                          }))
                        }
                        aria-label={t('settings.volumeLabel')}
                        data-testid="input-alert-volume"
                        className="w-full accent-[#2f6f1d]"
                      />
                    </label>

                    <label className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium text-foreground">
                      <input
                        type="checkbox"
                        checked={notifPrefs.escalateUrgentSound}
                        onChange={(e) =>
                          setNotifPrefs((prev) => ({
                            ...prev,
                            escalateUrgentSound: e.target.checked,
                          }))
                        }
                        className="size-4 accent-[#2f6f1d]"
                      />
                      <span>{t('settings.escalateUrgent')}</span>
                    </label>

                    <label className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium text-foreground">
                      <input
                        type="checkbox"
                        checked={notifPrefs.urgentOnlyPush}
                        onChange={(e) =>
                          setNotifPrefs((prev) => ({
                            ...prev,
                            urgentOnlyPush: e.target.checked,
                          }))
                        }
                        className="size-4 accent-[#2f6f1d]"
                      />
                      <span>{t('settings.urgentOnlyPush')}</span>
                    </label>
                  </div>

                  {testAlertStatus && (
                    <p
                      className="text-[11px] font-medium text-[#2f6f1d]"
                      data-testid="status-alert-test-feedback"
                    >
                      {testAlertStatus}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* 2b. Modèles d'e-mails personnalisés */}
          <div className="overflow-hidden rounded-3xl border border-[#e1eae0] bg-card shadow-2xs">
            <button
              type="button"
              onClick={() => toggleAccordion('emailTemplates')}
              data-testid="button-accordion-email-templates"
              className="flex w-full items-center justify-between px-6 py-4 text-start hover:bg-[#f8faf7]"
            >
              <span className="inline-flex items-center gap-2.5 display text-sm font-bold text-foreground sm:text-base">
                <AppEnvelopeIcon size={17} className="text-[#181b18]" />
                <span>{t('settings.emailTemplates')}</span>
                <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-[11px] font-semibold text-muted-foreground">
                  {emailTemplates.length}
                </span>
              </span>
              {openSection === 'emailTemplates' ? (
                <ChevronDown size={18} className="text-muted-foreground" />
              ) : (
                <ChevronRight size={18} className="text-muted-foreground rtl:rotate-180" />
              )}
            </button>

            {openSection === 'emailTemplates' && user && (
              <EmailTemplatesPanel
                company={activeCompany}
                ownerUid={user.uid}
                templates={emailTemplates}
                loading={loadingTemplates}
                error={templatesError}
              />
            )}
          </div>

          {/* 3. Services & Catalogue */}
          <div className="overflow-hidden rounded-3xl border border-[#e1eae0] bg-card shadow-2xs">
            <button
              type="button"
              onClick={() => toggleAccordion('services')}
              className="flex w-full items-center justify-between px-6 py-4 text-start hover:bg-[#f8faf7]"
            >
              <span className="inline-flex items-center gap-2.5 display text-sm font-bold text-[#181b18] sm:text-base">
                <Star size={17} className="text-amber-600" />
                <span>{t('settings.servicesCatalog')}</span>
              </span>
              {openSection === 'services' ? (
                <ChevronDown size={18} className="text-[#5f6c60]" />
              ) : (
                <ChevronRight size={18} className="text-[#5f6c60] rtl:rotate-180" />
              )}
            </button>

            {openSection === 'services' && (
              <div className="border-t border-[#eef3eb] p-6 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[#5f6c60]">
                  {t('catalog.subtitle')}
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/company/catalog')}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#a3eb58] px-4 py-2 text-xs font-bold text-[#181b18] hover:bg-[#93df46]"
                >
                  <Briefcase size={14} />
                  <span>{t('nav.catalog')}</span>
                </button>
              </div>
            )}
          </div>

          {/* 4. Gestion IA */}
          <div className="overflow-hidden rounded-3xl border border-[#e1eae0] bg-card shadow-2xs">
            <button
              type="button"
              onClick={() => toggleAccordion('ai')}
              className="flex w-full items-center justify-between px-6 py-4 text-start hover:bg-[#f8faf7]"
            >
              <span className="inline-flex items-center gap-2.5 display text-sm font-bold text-foreground sm:text-base">
                <Sparkles size={17} className="text-[#2f6f1d]" />
                <span>{t('settings.ai')}</span>
              </span>
              {openSection === 'ai' ? (
                <ChevronDown size={18} className="text-muted-foreground" />
              ) : (
                <ChevronRight size={18} className="text-muted-foreground rtl:rotate-180" />
              )}
            </button>

            {openSection === 'ai' && (
              <form onSubmit={handleSavePreferences} className="border-t border-border p-5 space-y-4">
                <label className="flex items-center justify-between text-sm font-semibold text-foreground">
                  <span>{t('settings.aiActive')}</span>
                  <input
                    type="checkbox"
                    checked={preferences.aiEnabled}
                    onChange={(e) => {
                      setPreferences({ ...preferences, aiEnabled: e.target.checked });
                      setSavedPrefs(false);
                    }}
                    data-testid="input-ai-enabled"
                    className="size-4 accent-[#1c1f1d]"
                  />
                </label>

                <label className="block text-xs font-semibold text-foreground">
                  {t('settings.bufferMinutes')}
                  <input
                    type="number"
                    min={0}
                    max={60}
                    step={5}
                    value={preferences.bufferMinutes}
                    onChange={(e) => {
                      setPreferences({ ...preferences, bufferMinutes: e.target.value });
                      setSavedPrefs(false);
                    }}
                    className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 font-mono text-sm outline-none focus:border-[#2f6f1d]"
                  />
                </label>

                <label className="block text-xs font-semibold text-foreground">
                  {t('settings.customInstructions')}
                  <textarea
                    value={preferences.aiInstructions}
                    onChange={(e) => {
                      setPreferences({ ...preferences, aiInstructions: e.target.value });
                      setSavedPrefs(false);
                    }}
                    maxLength={1200}
                    placeholder={t('settings.instructionsPh')}
                    data-testid="input-ai-instructions"
                    className="mt-1 min-h-24 w-full resize-y rounded-lg border border-border bg-background p-3 text-sm outline-none focus:border-[#2f6f1d]"
                  />
                </label>

                {prefsSaveError && (
                  <p className="text-xs font-medium text-destructive">{prefsSaveError}</p>
                )}

                {(savedPrefs || isAiDirty) && (
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#2f6f1d]">
                      {savedPrefs && !isAiDirty ? t('settings.saved') : ''}
                    </span>
                    {isAiDirty && (
                      <button
                        type="submit"
                        disabled={savingPrefs}
                        data-testid="button-save-preferences"
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#1c1f1d] px-4 py-2 text-xs font-bold text-white hover:bg-[#2c312e] disabled:opacity-55"
                      >
                        {savingPrefs ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                        <span>{t('settings.save')}</span>
                      </button>
                    )}
                  </div>
                )}
              </form>
            )}
          </div>

          {/* 5. Sécurité & Data */}
          <div className="overflow-hidden rounded-3xl border border-[#e1eae0] bg-card shadow-2xs">
            <button
              type="button"
              onClick={() => toggleAccordion('security')}
              className="flex w-full items-center justify-between px-6 py-4 text-start hover:bg-[#f8faf7]"
            >
              <span className="inline-flex items-center gap-2.5 display text-sm font-bold text-[#181b18] sm:text-base">
                <ShieldCheck size={17} className="text-[#2f6f1d]" />
                <span>{t('settings.security')}</span>
              </span>
              {openSection === 'security' ? (
                <ChevronDown size={18} className="text-[#5f6c60]" />
              ) : (
                <ChevronRight size={18} className="text-[#5f6c60] rtl:rotate-180" />
              )}
            </button>

            {openSection === 'security' && (
              <div className="border-t border-[#eef3eb] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-[#181b18]">
                      {t('settings.calendarIcsSync')}
                    </p>
                    <p className="text-xs text-[#5f6c60]">
                      {t('settings.statusPrefix')}{' '}
                      {preferences.calendarSyncStatus === 'connected'
                        ? t('settings.connected')
                        : t('settings.notConnected')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleToggleCalendarSync()}
                    disabled={togglingCalendar}
                    data-testid="button-connect-calendar"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#e1eae0] bg-[#f8faf7] px-4 py-2 text-xs font-bold text-[#181b18] hover:bg-[#edf9df]"
                  >
                    <Link2 size={14} />
                    <span>
                      {preferences.calendarSyncStatus === 'connected'
                        ? t('settings.disable')
                        : t('settings.enable')}
                    </span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eef3eb] pt-3">
                  <p className="text-xs text-[#5f6c60]">
                    {t('analytics.subtitle')}
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('/company/analytics')}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#cbe8a6] bg-[#edf9df]/70 px-4 py-2 text-xs font-bold text-[#2f6f1d] hover:bg-[#edf9df]"
                  >
                    <AppFinancialPlanningIcon size={15} className="text-[#181b18]" />
                    <span>{t('nav.analytics')}</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 6. Session & Compte (2 options : Se déconnecter ou Supprimer définitivement) */}
          <div className="overflow-hidden rounded-3xl border border-[#e1eae0] bg-card p-6 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="display text-sm font-bold text-[#181b18] sm:text-base">
                  {t('settings.logout')}
                </h2>
                <p className="mt-0.5 text-xs text-[#5f6c60]">
                  {t('settings.logoutDesc')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  void logout().then(() => navigate('/'));
                }}
                data-testid="button-settings-logout"
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full border border-red-200 bg-red-50 px-5 py-2 text-xs font-bold text-destructive transition-colors hover:bg-red-100"
              >
                <LogOut size={15} />
                <span>{t('settings.logout')}</span>
              </button>
            </div>

            <div className="border-t border-border pt-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-foreground">
                  {t('settings.deleteAccount')}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {t('settings.deleteAccountDesc')}
                </p>
              </div>
              {!confirmDeleteOwn ? (
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDeleteOwn(true);
                    setAccountActionError(null);
                  }}
                  data-testid="button-delete-own-account"
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-destructive hover:bg-red-50"
                >
                  <Trash2 size={14} />
                  <span>{t('settings.deleteAccount')}</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteOwn(false)}
                    className="min-h-[38px] rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted"
                  >
                    {t('common.cancel')}
                  </button>
                  <button
                    type="button"
                    disabled={deletingAccount}
                    onClick={() => {
                      setDeletingAccount(true);
                      setAccountActionError(null);
                      void deleteMyAccount()
                        .then(() => navigate('/'))
                        .catch((err) =>
                          setAccountActionError(
                            err instanceof Error
                              ? err.message
                              : t('settings.deleteAccountErr'),
                          ),
                        )
                        .finally(() => setDeletingAccount(false));
                    }}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-destructive px-3.5 py-1.5 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-55"
                  >
                    {deletingAccount && <Loader2 size={13} className="animate-spin" />}
                    <span>{t('common.confirm')}</span>
                  </button>
                </div>
              )}
            </div>

            {accountActionError && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-destructive">
                {accountActionError}
              </p>
            )}
          </div>

          {/* Quick AI instruction bar */}
          <div className="mt-2 flex flex-col gap-3 rounded-2xl border border-border bg-card p-3 sm:flex-row sm:items-center">
            <form onSubmit={handleQuickInstructionSubmit} className="flex flex-1 items-center gap-2">
              <input
                type="text"
                value={quickPrompt}
                onChange={(e) => setQuickPrompt(e.target.value)}
                placeholder={t('settings.quickAiPlaceholder')}
                className="h-10 flex-1 rounded-full border border-border bg-background px-4 text-xs outline-none focus:border-[#2f6f1d]"
              />
              <button
                type="submit"
                aria-label={t('messages.send')}
                className="grid size-10 shrink-0 place-items-center rounded-full bg-[#a3eb58] text-[#181b18] hover:bg-[#93df46]"
              >
                <Send size={14} />
              </button>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
