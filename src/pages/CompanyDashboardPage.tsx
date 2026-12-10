import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Check,
  CheckCheck,
  ChevronRight,
  Loader2,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { AppCompanyBuildingIcon } from '../components/AppIcons.tsx';
import type {
  Appointment,
  AppointmentAnalysis,
  AppointmentStatus,
  Company,
  CompanySettings,
  ServiceItem,
  StaffMember,
  TimeSlot,
} from '../types.ts';
import {
  analyzeAppointmentRequest,
  dateLabel,
  geocodeLocation,
  timeLabel,
} from '../lib/api.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useAppPreferences } from '../context/AppPreferencesContext.tsx';
import { formatTpl, translateUrgency } from '../lib/i18n.ts';
import {
  createCompanyRecord,
  deleteAppointmentWithSlotCleanup,
  ensureCompanyAccountSetup,
  getCompanySettingsDoc,
  recordAiAuditEvent,
  subscribeCompanies,
  subscribeCompanyAppointments,
  subscribeCompanyServices,
  subscribeCompanySlots,
  subscribeCompanyStaff,
  syncCompanyAcceptedSlots,
  updateAppointmentDecision,
} from '../lib/firestoreStore.ts';
import { countFreeSlotsForDate } from '../lib/scheduleSlots.ts';
import {
  detectNewPendingAppointments,
  DISMISSED_NOTIFS_CHANGED_EVENT,
  dismissNotificationKeys,
  getAppointmentNotificationKey,
  loadDismissedNotificationKeys,
  loadNotificationPreferences,
  playNotificationSound,
  resolveSoundPresetForUrgency,
  sendBrowserNotification,
  shouldSendBrowserPushForAppointment,
  type RealtimeAlertItem,
} from '../lib/realtimeAlerts.ts';
import { AnalysisPanel } from '../components/AnalysisPanel.tsx';
import { AuthGateBanner } from '../components/AuthGateBanner.tsx';
import { AvatarMedia } from '../components/AvatarMedia.tsx';
import { CompanyGeolocationPicker } from '../components/CompanyGeolocationPicker.tsx';
import { ImagePickerField } from '../components/ImagePickerField.tsx';
import { Layout } from '../components/Layout.tsx';
import { PhoneNumberInput } from '../components/PhoneNumberInput.tsx';
import { ProposalModal } from '../components/ProposalModal.tsx';
import { QueryState } from '../components/QueryState.tsx';
import { RequestModal } from '../components/RequestModal.tsx';
import { StatusBadge } from '../components/StatusBadge.tsx';

export function CompanyDashboardPage({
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
  const { user, authReady, profile, updateProfile } = useAuth();
  const { locale, countryPreset, language, t, syncCountryFromName } = useAppPreferences();

  const [companies, setCompanies] = useState<Company[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [settings, setSettings] = useState<CompanySettings | null>(null);
  const [loading, setLoading] = useState(true);

  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<AppointmentAnalysis | null>(null);
  const [analysisAppointment, setAnalysisAppointment] = useState<Appointment | null>(null);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);

  const [decidingId, setDecidingId] = useState<string | null>(null);
  const [decideError, setDecideError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | AppointmentStatus>('all');

  const [proposalTarget, setProposalTarget] = useState<Appointment | null>(null);
  const [showNewRequest, setShowNewRequest] = useState(false);

  const [showCreateCompany, setShowCreateCompany] = useState(false);
  const [newCompanyForm, setNewCompanyForm] = useState({
    name: '',
    sector: 'Santé · Cabinet',
    country: countryPreset.name,
    locality: countryPreset.defaultCity,
    city: countryPreset.defaultCity,
    address: '',
    latitude: countryPreset.defaultLat,
    longitude: countryPreset.defaultLng,
    publicPhone: `${countryPreset.phonePrefix} 01 00 00 00`,
    contactEmail: profile?.companyEmail || profile?.email || user?.email || '',
    logoUrl: null as string | null,
  });
  const [creatingCompany, setCreatingCompany] = useState(false);
  const [createCompanyError, setCreateCompanyError] = useState<string | null>(null);

  // Real-time incoming appointment alerts state (sound/push configured in Paramètres)
  const initializedCompanyIdRef = useRef<string | null>(null);
  const seenAppointmentIdsRef = useRef<Set<string>>(new Set());
  const syncedSlotsSignatureRef = useRef<string>('');
  const [appointmentsLoaded, setAppointmentsLoaded] = useState(false);
  const [slotsLoaded, setSlotsLoaded] = useState(false);
  const [alerts, setAlerts] = useState<RealtimeAlertItem[]>([]);
  const [dismissedNotifKeys, setDismissedNotifKeys] = useState<Set<string>>(() => new Set());
  const [confirmDeleteAptId, setConfirmDeleteAptId] = useState<string | null>(null);
  const [deletingAptId, setDeletingAptId] = useState<string | null>(null);
  const [confirmCleanCompleted, setConfirmCleanCompleted] = useState(false);
  const [cleaningCompleted, setCleaningCompleted] = useState(false);

  useEffect(() => {
    setDismissedNotifKeys(loadDismissedNotificationKeys(user?.uid));
    if (!user?.uid || typeof window === 'undefined') return;
    const sync = () => setDismissedNotifKeys(loadDismissedNotificationKeys(user.uid));
    window.addEventListener(DISMISSED_NOTIFS_CHANGED_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(DISMISSED_NOTIFS_CHANGED_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [user?.uid]);

  const ownedCompanies = useMemo(() => {
    if (!user) return [];
    return companies.filter((c) => c.ownerId === user.uid);
  }, [companies, user]);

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
    const unsub = subscribeCompanies((list) => {
      setCompanies(list);
      setLoading(false);
    });
    return unsub;
  }, []);

  useEffect(() => {
    initializedCompanyIdRef.current = null;
    seenAppointmentIdsRef.current = new Set();
    syncedSlotsSignatureRef.current = '';
    setAppointmentsLoaded(false);
    setSlotsLoaded(false);
    setAlerts([]);

    if (!user || !activeCompany) {
      setAppointments([]);
      setServices([]);
      setStaff([]);
      setSlots([]);
      setSettings(null);
      return;
    }

    const activeCompanyId = activeCompany.id;
    const unsubApts = subscribeCompanyAppointments(user.uid, activeCompanyId, (rows) => {
      setAppointments(rows);
      setAppointmentsLoaded(true);

      const diff = detectNewPendingAppointments({
        companyId: activeCompanyId,
        rows,
        initializedCompanyId: initializedCompanyIdRef.current,
        seenIds: seenAppointmentIdsRef.current,
      });
      initializedCompanyIdRef.current = diff.nextInitializedCompanyId;
      seenAppointmentIdsRef.current = diff.nextSeenIds;

      if (diff.newlyArrived.length > 0) {
        const prefs = loadNotificationPreferences();
        if (prefs.soundEnabled) {
          const topUrgency = diff.newlyArrived.some((a) => a.urgency === 'emergency')
            ? 'emergency'
            : diff.newlyArrived.some((a) => a.urgency === 'high')
              ? 'high'
              : diff.newlyArrived[0].urgency;
          const presetToPlay = resolveSoundPresetForUrgency(prefs, topUrgency);
          playNotificationSound(presetToPlay, prefs.volume);
        }
        for (const apt of diff.newlyArrived) {
          if (shouldSendBrowserPushForAppointment(prefs, apt)) {
            sendBrowserNotification(apt, () => navigate(`/appointments/${apt.id}`));
          }
        }
      }

      setAlerts((prev) => {
        const syncedPrev = prev
          .map((item) => {
            const latest = rows.find((r) => r.id === item.appointment.id);
            return latest ? { ...item, appointment: latest } : item;
          })
          .filter((item) => item.appointment.status === 'pending');

        if (diff.newlyArrived.length === 0) {
          return syncedPrev;
        }

        const existingIds = new Set(syncedPrev.map((i) => i.appointment.id));
        const additions: RealtimeAlertItem[] = diff.newlyArrived
          .filter((apt) => !existingIds.has(apt.id))
          .map((appointment) => ({
            appointment,
            receivedAtIso: new Date().toISOString(),
            read: false,
          }));

        return [...additions, ...syncedPrev].slice(0, 10);
      });
    });

    const unsubSrv = subscribeCompanyServices(activeCompanyId, setServices);
    const unsubStf = subscribeCompanyStaff(activeCompanyId, setStaff);
    const unsubSlots = subscribeCompanySlots(activeCompanyId, (rows) => {
      setSlots(rows);
      setSlotsLoaded(true);
    });
    void ensureCompanyAccountSetup(
      activeCompany,
      user.uid,
      profile?.displayName ?? user.displayName ?? undefined,
    )
      .then(() => getCompanySettingsDoc(activeCompanyId))
      .then(setSettings)
      .catch(() => setSettings(null));

    return () => {
      unsubApts();
      unsubSrv();
      unsubStf();
      unsubSlots();
    };
  }, [user, activeCompany, profile?.displayName, navigate]);

  useEffect(() => {
    if (!user || !activeCompany || !appointmentsLoaded || !slotsLoaded) return;
    if (user.uid !== activeCompany.ownerId) return;
    const sig = [
      activeCompany.id,
      activeCompany.averageDuration,
      appointments
        .map((a) => `${a.id}:${a.status}:${a.proposedDate ?? a.requestedDate}:${a.proposedTime ?? a.requestedTime ?? ''}:${a.estimatedDurationMinutes ?? ''}:${a.staffName ?? ''}`)
        .join('|'),
      slots
        .map((s) => `${s.id}:${s.active}:${s.date}:${s.startTime}:${s.endTime}:${s.label}`)
        .join('|'),
    ].join('::');
    if (syncedSlotsSignatureRef.current === sig) return;
    syncedSlotsSignatureRef.current = sig;
    void syncCompanyAcceptedSlots(
      activeCompany.id,
      user.uid,
      appointments,
      slots,
      activeCompany.averageDuration,
    ).catch(() => undefined);
  }, [user, activeCompany, appointments, slots, appointmentsLoaded, slotsLoaded]);

  const todayIso = new Date().toISOString().slice(0, 10);
  const todayAppointments = useMemo(
    () =>
      appointments.filter(
        (a) => (a.proposedDate ?? a.requestedDate) === todayIso && a.status !== 'cancelled',
      ),
    [appointments, todayIso],
  );
  const todayAppointmentsCount = todayAppointments.length;
  const pendingRequests = appointments.filter((a) => a.status === 'pending');
  const activeStaffList = useMemo(() => staff.filter((s) => s.active), [staff]);
  const todayFreeSlotsCount = useMemo(
    () =>
      activeCompany
        ? countFreeSlotsForDate({
            dateIso: todayIso,
            openingDays: activeCompany.openingDays,
            openingTime: activeCompany.openingTime,
            closingTime: activeCompany.closingTime,
            averageDuration: activeCompany.averageDuration,
            dayAppointments: todayAppointments,
            daySlots: slots.filter((s) => s.active && s.date === todayIso),
            activeStaff: activeStaffList,
          })
        : 0,
    [activeCompany, todayAppointments, slots, todayIso, activeStaffList],
  );
  const filteredAppointments = useMemo(() => {
    const base =
      statusFilter === 'all'
        ? appointments
        : appointments.filter((a) => a.status === statusFilter);
    return base.slice(0, 12);
  }, [appointments, statusFilter]);

  const unreadAlerts = useMemo(
    () =>
      alerts.filter(
        (a) =>
          !a.read &&
          !dismissedNotifKeys.has(getAppointmentNotificationKey(a.appointment)),
      ),
    [alerts, dismissedNotifKeys],
  );
  const unreadAlertIds = useMemo(
    () => new Set(unreadAlerts.map((a) => a.appointment.id)),
    [unreadAlerts],
  );
  const finishedAppointments = useMemo(
    () => appointments.filter((a) => a.status === 'completed' || a.status === 'cancelled'),
    [appointments],
  );

  useEffect(() => {
    const defaultTitle = t('dashboard.pageTitle');
    if (unreadAlerts.length > 0) {
      document.title = formatTpl(t('dashboard.pageTitleAlert'), { count: unreadAlerts.length });
    } else {
      document.title = defaultTitle;
    }
    return () => {
      document.title = defaultTitle;
    };
  }, [unreadAlerts.length, t]);

  const dismissAlert = (aptId: string) => {
    const targetApt =
      alerts.find((item) => item.appointment.id === aptId)?.appointment ??
      appointments.find((a) => a.id === aptId);
    if (user?.uid && targetApt) {
      setDismissedNotifKeys(
        dismissNotificationKeys(user.uid, [getAppointmentNotificationKey(targetApt)]),
      );
    }
    setAlerts((prev) =>
      prev.map((item) =>
        item.appointment.id === aptId ? { ...item, read: true } : item,
      ),
    );
  };

  const markAllAlertsRead = () => {
    if (user?.uid && unreadAlerts.length > 0) {
      setDismissedNotifKeys(
        dismissNotificationKeys(
          user.uid,
          unreadAlerts.map((item) => getAppointmentNotificationKey(item.appointment)),
        ),
      );
    }
    setAlerts((prev) => prev.map((item) => ({ ...item, read: true })));
  };

  const handleDeleteAppointment = async (apt: Appointment) => {
    if (!user) return;
    setDeletingAptId(apt.id);
    setDecideError(null);
    try {
      await deleteAppointmentWithSlotCleanup(apt);
      setDismissedNotifKeys(
        dismissNotificationKeys(user.uid, [getAppointmentNotificationKey(apt)]),
      );
      setAlerts((prev) => prev.filter((item) => item.appointment.id !== apt.id));
      if (analysisAppointment?.id === apt.id) {
        setAnalysis(null);
        setAnalysisAppointment(null);
      }
      setConfirmDeleteAptId(null);
    } catch (err) {
      setDecideError(err instanceof Error ? err.message : t('dashboard.deleteError'));
    } finally {
      setDeletingAptId(null);
    }
  };

  const handleCleanFinishedAppointments = async () => {
    if (!user || finishedAppointments.length === 0) return;
    setCleaningCompleted(true);
    setDecideError(null);
    try {
      const keysToDismiss = finishedAppointments.map((apt) =>
        getAppointmentNotificationKey(apt),
      );
      for (const apt of finishedAppointments) {
        await deleteAppointmentWithSlotCleanup(apt);
      }
      setDismissedNotifKeys(dismissNotificationKeys(user.uid, keysToDismiss));
      setConfirmCleanCompleted(false);
    } catch (err) {
      setDecideError(
        err instanceof Error ? err.message : t('dashboard.cleanError'),
      );
    } finally {
      setCleaningCompleted(false);
    }
  };

  const handleAnalyze = async (apt: Appointment) => {
    if (!activeCompany || !user) return;
    dismissAlert(apt.id);
    setAnalyzingId(apt.id);
    setAnalyzeError(null);
    setAnalysis(null);
    setAnalysisAppointment(apt);

    const existingSlots = appointments
      .filter(
        (other) =>
          other.id !== apt.id &&
          other.status !== 'cancelled' &&
          (other.proposedDate ?? other.requestedDate) === apt.requestedDate,
      )
      .map((other) => ({
        date: other.proposedDate ?? other.requestedDate,
        time: other.proposedTime ?? other.requestedTime ?? 'libre',
        status: other.status,
      }));

    try {
      const res = await analyzeAppointmentRequest({
        company: {
          id: activeCompany.id,
          name: activeCompany.name,
          sector: activeCompany.sector,
          openingDays: activeCompany.openingDays,
          openingTime: activeCompany.openingTime,
          closingTime: activeCompany.closingTime,
          averageDuration: activeCompany.averageDuration,
        },
        services: services.filter((s) => s.active),
        staff: staff.filter((m) => m.active),
        existingSlots,
        aiInstructions: settings?.aiInstructions ?? null,
        aiEnabled: settings?.aiEnabled ?? true,
        requestedDate: apt.requestedDate,
        requestedTime: apt.requestedTime ?? null,
        reason: apt.reason,
        clientName: apt.clientName,
      });
      setAnalysis(res);
      await recordAiAuditEvent(apt, user.uid, res);
    } catch (err) {
      setAnalyzeError(
        err instanceof Error
          ? err.message
          : t('dashboard.analyzeError'),
      );
    } finally {
      setAnalyzingId(null);
    }
  };

  const handleDecision = async (apt: Appointment, status: AppointmentStatus) => {
    if (!user) return;
    dismissAlert(apt.id);
    setDecidingId(apt.id);
    setDecideError(null);
    try {
      await updateAppointmentDecision(apt, user.uid, 'company', { status });
    } catch (err) {
      setDecideError(err instanceof Error ? err.message : t('dashboard.decisionError'));
    } finally {
      setDecidingId(null);
    }
  };

  const handleSaveRecommendation = async () => {
    if (!analysis || !analysisAppointment || !user) return;
    setDecidingId(analysisAppointment.id);
    setDecideError(null);
    try {
      await updateAppointmentDecision(analysisAppointment, user.uid, 'company', {
        status: 'proposed',
        proposedDate: analysis.recommendation.date,
        proposedTime: analysis.recommendation.time,
        analysis,
      });
      setAnalysis(null);
      setAnalysisAppointment(null);
    } catch (err) {
      setDecideError(err instanceof Error ? err.message : t('dashboard.decisionError'));
    } finally {
      setDecidingId(null);
    }
  };

  const handleCreateCompany = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setCreatingCompany(true);
    setCreateCompanyError(null);
    try {
      const usedContactEmail =
        newCompanyForm.contactEmail || profile?.companyEmail || user.email || 'contact@rdvpro.fr';
      let latitude = Number(newCompanyForm.latitude);
      let longitude = Number(newCompanyForm.longitude);
      const isDefaultCoords =
        (Math.abs(latitude - countryPreset.defaultLat) < 0.0001 &&
          Math.abs(longitude - countryPreset.defaultLng) < 0.0001) ||
        (Math.abs(latitude - 0.4162) < 0.0001 && Math.abs(longitude - 9.4673) < 0.0001);
      if (isDefaultCoords && newCompanyForm.address.trim().length >= 3) {
        try {
          const geocoded = await geocodeLocation({
            mode: 'forward',
            address: newCompanyForm.address.trim(),
            locality: newCompanyForm.locality.trim(),
            city: newCompanyForm.city.trim(),
            country: newCompanyForm.country.trim(),
          });
          if (Number.isFinite(geocoded.latitude) && Number.isFinite(geocoded.longitude)) {
            latitude = Number(geocoded.latitude.toFixed(6));
            longitude = Number(geocoded.longitude.toFixed(6));
          }
        } catch {
          // Keep finite fallback coordinates
        }
      }

      const id = await createCompanyRecord(user.uid, {
        ...newCompanyForm,
        city: (newCompanyForm.city || newCompanyForm.locality).trim(),
        locality: (newCompanyForm.locality || newCompanyForm.city).trim(),
        country: newCompanyForm.country.trim(),
        latitude,
        longitude,
        contactEmail: usedContactEmail,
        openingDays: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'],
        openingTime: '08:00',
        closingTime: '18:30',
        averageDuration: 30,
        ownerDisplayName: profile?.displayName ?? user.displayName ?? undefined,
      });
      if (profile) {
        await updateProfile({
          ...profile,
          uid: user.uid,
          companyEmail: usedContactEmail,
          country: newCompanyForm.country.trim(),
          city: (newCompanyForm.city || newCompanyForm.locality).trim(),
          accountType: 'company',
          onboardingCompleted: true,
          activeCompanyId: id,
        });
      }
      onSelectCompanyId(id);
      setNewCompanyForm({
        name: '',
        sector: 'Santé · Cabinet',
        country: countryPreset.name,
        locality: countryPreset.defaultCity,
        city: countryPreset.defaultCity,
        address: '',
        latitude: countryPreset.defaultLat,
        longitude: countryPreset.defaultLng,
        publicPhone: `${countryPreset.phonePrefix} 01 00 00 00`,
        contactEmail: usedContactEmail,
        logoUrl: null,
      });
      setShowCreateCompany(false);
    } catch (err) {
      let friendly = t('dashboard.createCompanyError');
      if (err instanceof Error) {
        try {
          const parsed = JSON.parse(err.message) as { error?: string };
          friendly = parsed.error ? `Firestore : ${parsed.error}` : err.message;
        } catch {
          friendly = err.message;
        }
      }
      setCreateCompanyError(friendly);
    } finally {
      setCreatingCompany(false);
    }
  };

  return (
    <Layout
      space="company"
      currentPath={currentPath}
      navigate={navigate}
      sectionTitle={t('dashboard.sectionTitle')}
      headerBadge={{ label: t('header.onlineActive'), tone: 'green' }}
      activeCompany={activeCompany}
    >
      {/* Top Header Strip */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#e1eae0] bg-card px-5 py-4 shadow-2xs">
        <div className="flex items-center gap-3.5 min-w-0">
          {activeCompany && (
            <AvatarMedia
              src={activeCompany.logoUrl}
              alt={activeCompany.name}
              kind="company"
              sizeClass="size-12"
              roundedClass="rounded-2xl"
              iconSize={22}
            />
          )}
          <div className="min-w-0">
            <h1 className="truncate display text-xl font-extrabold text-[#181b18] md:text-2xl">
              {activeCompany ? activeCompany.name : t('dashboard.sectionTitle')}
            </h1>
            <p className="truncate text-xs text-[#5f6c60]">
              {activeCompany
                ? `${activeCompany.sector} · ${activeCompany.locality || activeCompany.city}${
                    activeCompany.country ? `, ${activeCompany.country}` : ''
                  }`
                : t('nav.companySpace')}
            </p>
          </div>
        </div>

        {user && activeCompany && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowNewRequest(true)}
              data-testid="button-new-request"
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#a3eb58] px-5 text-xs font-bold text-[#181b18] shadow-2xs transition-colors hover:bg-[#93df46]"
            >
              <Plus size={14} />
              <span>{t('dashboard.newRequest')}</span>
            </button>
          </div>
        )}
      </div>

      {authReady && !user ? (
        <AuthGateBanner
          title={t('dashboard.authTitle')}
          detail={t('dashboard.authDetail')}
        />
      ) : loading ? (
        <QueryState loading />
      ) : !activeCompany ? (
        <div className="rounded-2xl border border-border bg-card p-8 text-center">
          <h2 className="display text-lg font-bold text-foreground">
            {t('dashboard.createFirstTitle')}
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {t('dashboard.createFirstDesc')}
          </p>
          <button
            type="button"
            onClick={() => setShowCreateCompany(true)}
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#a3eb58] px-4 py-2 text-xs font-bold text-[#181b18] hover:bg-[#93df46]"
          >
            <AppCompanyBuildingIcon size={15} />
            <span>{t('dashboard.createMyCompany')}</span>
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Live Incoming Appointment Request Alert Stack */}
          {unreadAlerts.length > 0 && (
            <div
              role="status"
              aria-live="assertive"
              data-testid="realtime-alert-banner"
              className="space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50/70 px-4 py-2">
                <span className="text-xs font-bold text-[#2f6f1d]">
                  {formatTpl(t('dashboard.realtimeAlertsCount'), { count: unreadAlerts.length })}
                </span>
                <button
                  type="button"
                  onClick={markAllAlertsRead}
                  data-testid="button-clear-dashboard-alerts"
                  className="inline-flex h-7 items-center gap-1 rounded-md border border-amber-300 bg-white px-2.5 text-[11px] font-semibold text-destructive hover:bg-red-50"
                >
                  <Trash2 size={12} />
                  <span>{t('header.clearAll')}</span>
                </button>
              </div>
              {unreadAlerts.slice(0, 3).map(({ appointment: apt }) => (
                <div
                  key={`alert-${apt.id}`}
                  className="flex flex-col gap-3 rounded-2xl border-2 border-amber-400 bg-amber-50/90 p-4 shadow-sm animate-rise sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <AvatarMedia
                      src={apt.clientPhotoUrl}
                      alt={apt.clientName}
                      kind="user"
                      sizeClass="size-10"
                      roundedClass="rounded-full"
                      iconSize={17}
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-extrabold uppercase tracking-wide text-[#2f6f1d]">
                          {t('dashboard.newRequestReceived')}
                        </span>
                        <span className="rounded-md bg-amber-200/80 px-2 py-0.5 text-[10px] font-bold text-amber-950">
                          {translateUrgency(apt.urgency, language)}
                        </span>
                        <span className="font-mono text-[11px] font-semibold text-[#2f6f1d] tabular-nums">
                          {dateLabel(apt.requestedDate, locale)} · {timeLabel(apt.requestedTime)}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-sm font-bold text-foreground">
                        {apt.clientName}{' '}
                        <span className="text-xs font-normal text-muted-foreground">
                          — {apt.reason}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleAnalyze(apt)}
                      disabled={analyzingId === apt.id}
                      className="inline-flex items-center gap-1 rounded-full border border-[#cbe8a6] bg-[#edf9df] px-2.5 py-1.5 text-[11px] font-bold text-[#2f6f1d] hover:bg-[#dff4c4] disabled:opacity-55"
                    >
                      <Sparkles size={12} />
                      <span>{t('nav.assistantShort')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDecision(apt, 'confirmed')}
                      disabled={decidingId === apt.id}
                      className="inline-flex items-center gap-1 rounded-full bg-[#a3eb58] px-3 py-1.5 text-[11px] font-bold text-[#181b18] hover:bg-[#93df46] disabled:opacity-55"
                    >
                      <Check size={12} />
                      <span>{t('dashboard.accept')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        dismissAlert(apt.id);
                        setProposalTarget(apt);
                      }}
                      className="inline-flex items-center gap-1 rounded-full border border-border bg-white px-3 py-1.5 text-[11px] font-semibold text-foreground hover:bg-muted"
                    >
                      <span>{t('dashboard.proposeSlot')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        dismissAlert(apt.id);
                        navigate(`/appointments/${apt.id}`);
                      }}
                      className="inline-flex items-center gap-1 rounded-full border border-border bg-white px-3 py-1.5 text-[11px] font-semibold text-[#2f6f1d] hover:bg-muted"
                    >
                      <span>{t('dashboard.open')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => dismissAlert(apt.id)}
                      data-testid={`button-delete-dashboard-alert-${apt.id}`}
                      aria-label={t('header.deleteNotification')}
                      title={t('header.deleteNotification')}
                      className="rounded-lg p-1.5 text-amber-900 hover:bg-red-100 hover:text-destructive"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Compact 3-Column Horizontal KPI Row */}
          <section>
            <div className="grid grid-cols-3 gap-2 sm:gap-3.5">
              <div className="rounded-2xl sm:rounded-3xl border border-[#e1eae0] bg-card px-3 py-3 sm:p-5 shadow-2xs">
                <p className="text-[11px] font-semibold leading-snug text-[#5f6c60] sm:text-xs">
                  {t('dashboard.todayApts')}
                </p>
                <p className="mt-1 font-mono text-2xl font-extrabold text-[#181b18] tabular-nums sm:mt-1.5 sm:text-3xl">
                  {todayAppointmentsCount}
                </p>
              </div>
              <div className="rounded-2xl sm:rounded-3xl border border-amber-200/80 bg-amber-50/45 px-3 py-3 sm:p-5 shadow-2xs">
                <p className="text-[11px] font-semibold leading-snug text-amber-800 sm:text-xs">
                  {t('dashboard.pendingApts')}
                </p>
                <p className="mt-1 font-mono text-2xl font-extrabold text-amber-700 tabular-nums sm:mt-1.5 sm:text-3xl">
                  {pendingRequests.length}
                </p>
              </div>
              <div className="rounded-2xl sm:rounded-3xl border border-[#cbe8a6] bg-[#edf9df]/70 px-3 py-3 sm:p-5 shadow-2xs">
                <p className="text-[11px] font-semibold leading-snug text-[#2f6f1d] sm:text-xs">
                  {t('dashboard.freeSlots')}
                </p>
                <p className="mt-1 font-mono text-2xl font-extrabold text-[#2f6f1d] tabular-nums sm:mt-1.5 sm:text-3xl">
                  {todayFreeSlotsCount}
                </p>
              </div>
            </div>
          </section>

          <div className="grid gap-6 lg:grid-cols-[1.25fr_.75fr] lg:items-start">
          {/* Left Main Column */}
          <div className="space-y-5">

            {/* 2. Rendez-vous enregistrés */}
            <section className="rounded-3xl border border-[#e1eae0] bg-card p-6 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <h2 className="display text-base font-bold text-[#181b18]">
                    {t('dashboard.registeredApts')}
                  </h2>
                  <span className="font-mono text-xs font-bold text-[#2f6f1d] tabular-nums">
                    ({appointments.length})
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {finishedAppointments.length > 0 && (
                    confirmCleanCompleted ? (
                      <div className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2 py-1">
                        <button
                          type="button"
                          disabled={cleaningCompleted}
                          onClick={() => void handleCleanFinishedAppointments()}
                          data-testid="button-confirm-clean-completed"
                          className="rounded-full bg-destructive px-2.5 py-0.5 text-[11px] font-bold text-white hover:opacity-90 disabled:opacity-55"
                        >
                          {cleaningCompleted
                            ? t('dashboard.deleting')
                            : formatTpl(t('dashboard.deleteCount'), { count: finishedAppointments.length })}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmCleanCompleted(false)}
                          className="rounded-full px-2 py-0.5 text-[11px] font-semibold text-foreground hover:bg-white"
                        >
                          {t('common.cancel')}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmCleanCompleted(true)}
                        data-testid="button-clean-completed-appointments"
                        className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50/70 px-3 py-1.5 text-[11px] font-semibold text-destructive hover:bg-red-100"
                      >
                        <Trash2 size={12} aria-hidden="true" />
                        <span>{t('dashboard.cleanFinished')}</span>
                      </button>
                    )
                  )}
                  <button
                    type="button"
                    onClick={() => navigate('/company/calendar')}
                    data-testid="button-calendar-view"
                    className="inline-flex items-center gap-1 rounded-full border border-[#e1eae0] bg-[#f8faf7] px-3 py-1.5 text-xs font-semibold text-[#2f6f1d] hover:bg-[#edf9df]"
                  >
                    <span>{t('calendar.title')}</span>
                    <ChevronRight size={14} className="rtl:rotate-180" />
                  </button>
                </div>
              </div>

              <div className="mt-4 inline-flex flex-wrap gap-1 rounded-2xl bg-[#f3f7f2] p-1">
                {(
                  [
                    { id: 'all', label: t('dashboard.filterAll') },
                    { id: 'pending', label: t('dashboard.filterPending') },
                    { id: 'proposed', label: t('dashboard.filterProposed') },
                    { id: 'confirmed', label: t('dashboard.filterConfirmed') },
                    { id: 'completed', label: t('dashboard.filterCompleted') },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      statusFilter === tab.id
                        ? 'bg-[#1c1f1d] text-white shadow-2xs'
                        : 'text-[#5f6c60] hover:text-[#181b18]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {filteredAppointments.length === 0 ? (
                <div className="mt-4">
                  <QueryState
                    empty
                    emptyTitle={t('dashboard.noAptsTitle')}
                    emptyDetail={t('dashboard.noAptsDetail')}
                  />
                </div>
              ) : (
                <div className="mt-3 divide-y divide-border">
                  {filteredAppointments.map((apt) => {
                    const displayDate = apt.proposedDate ?? apt.requestedDate;
                    const displayTime = timeLabel(apt.proposedTime ?? apt.requestedTime);
                    const isToday = displayDate === todayIso;
                    const isNewAlert = unreadAlertIds.has(apt.id);
                    return (
                      <div
                        key={apt.id}
                        data-testid={`row-pending-${apt.id}`}
                        className={`flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between ${
                          isNewAlert ? '-mx-2 rounded-xl bg-amber-50/70 px-2 ring-1 ring-amber-300' : ''
                        }`}
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <AvatarMedia
                            src={apt.clientPhotoUrl}
                            alt={apt.clientName}
                            kind="user"
                            sizeClass="size-9"
                            roundedClass="rounded-full"
                            iconSize={16}
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              {isNewAlert && (
                                <span className="rounded-full bg-[#a3eb58] px-2 py-0.5 text-[10px] font-bold uppercase text-[#181b18]">
                                  {t('dashboard.newBadge')}
                                </span>
                              )}
                              <p className="font-mono text-xs font-bold text-[#2f6f1d] tabular-nums">
                                {isToday
                                  ? `${t('dashboard.todayPrefix')} · ${displayTime}`
                                  : `${dateLabel(displayDate, locale)} · ${displayTime}`}
                              </p>
                              <StatusBadge status={apt.status} />
                            </div>
                            <a
                              href={`/appointments/${apt.id}`}
                              onClick={(e) => {
                                e.preventDefault();
                                navigate(`/appointments/${apt.id}`);
                              }}
                              className="mt-0.5 block truncate text-sm font-semibold text-foreground hover:text-[#2f6f1d] hover:underline"
                            >
                              {apt.clientName}{' '}
                              <span className="text-xs font-normal text-muted-foreground">
                                ({translateUrgency(apt.urgency, language)})
                              </span>
                            </a>
                            <p className="truncate text-xs text-muted-foreground">
                              {apt.serviceName ? `${apt.serviceName} · ` : ''}
                              {apt.reason}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          {apt.status !== 'cancelled' && apt.status !== 'completed' && (
                            <button
                              type="button"
                              onClick={() => void handleAnalyze(apt)}
                              disabled={analyzingId === apt.id}
                              data-testid={`button-analyze-${apt.id}`}
                              title={t('dashboard.analyzeAiTitle')}
                              className="inline-flex items-center gap-1 rounded-full border border-[#cbe8a6] bg-[#edf9df] px-2.5 py-1.5 text-[11px] font-semibold text-[#2f6f1d] hover:bg-[#dff4c4] disabled:opacity-55"
                            >
                              {analyzingId === apt.id ? (
                                <Loader2 size={12} className="animate-spin" />
                              ) : (
                                <Sparkles size={12} />
                              )}
                              <span>{t('nav.assistantShort')}</span>
                            </button>
                          )}

                          {apt.status === 'confirmed' ? (
                            <>
                              <button
                                type="button"
                                onClick={() => void handleDecision(apt, 'completed')}
                                disabled={decidingId === apt.id}
                                className="inline-flex items-center gap-1 rounded-full bg-[#1c1f1d] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#2c312e] disabled:opacity-55"
                              >
                                <CheckCheck size={12} />
                                <span>{t('dashboard.complete')}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setProposalTarget(apt)}
                                data-testid={`button-propose-${apt.id}`}
                                className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-3 py-1.5 text-[11px] font-semibold text-foreground hover:bg-muted"
                              >
                                <Pencil size={11} />
                                <span>{t('dashboard.edit')}</span>
                              </button>
                            </>
                          ) : apt.status === 'pending' || apt.status === 'proposed' ? (
                            <>
                              <button
                                type="button"
                                onClick={() => void handleDecision(apt, 'confirmed')}
                                disabled={decidingId === apt.id}
                                data-testid={`button-confirm-${apt.id}`}
                                className="inline-flex items-center gap-1 rounded-full bg-[#a3eb58] px-3 py-1.5 text-[11px] font-bold text-[#181b18] hover:bg-[#93df46] disabled:opacity-55"
                              >
                                <Check size={12} />
                                <span>{t('dashboard.accept')}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDecision(apt, 'cancelled')}
                                disabled={decidingId === apt.id}
                                className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-3 py-1.5 text-[11px] font-semibold text-muted-foreground hover:border-red-200 hover:bg-red-50 hover:text-destructive disabled:opacity-55"
                              >
                                <span>{t('dashboard.decline')}</span>
                              </button>
                            </>
                          ) : null}

                          {confirmDeleteAptId === apt.id ? (
                            <div className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2 py-1">
                              <button
                                type="button"
                                disabled={deletingAptId === apt.id}
                                onClick={() => void handleDeleteAppointment(apt)}
                                data-testid={`button-confirm-delete-appointment-${apt.id}`}
                                className="rounded-full bg-destructive px-2.5 py-0.5 text-[11px] font-bold text-white hover:opacity-90 disabled:opacity-55"
                              >
                                {deletingAptId === apt.id ? '…' : t('common.confirm')}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteAptId(null)}
                                className="rounded-full px-1.5 py-0.5 text-[11px] font-semibold text-foreground hover:bg-white"
                              >
                                {t('common.cancel')}
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteAptId(apt.id)}
                              data-testid={`button-delete-appointment-${apt.id}`}
                              aria-label={t('dashboard.deleteAptAria')}
                              title={t('dashboard.deleteAptAria')}
                              className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1.5 text-[11px] font-semibold text-muted-foreground transition-colors hover:border-red-200 hover:bg-red-50 hover:text-destructive"
                            >
                              <Trash2 size={12} aria-hidden="true" />
                              <span>{t('dashboard.delete')}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          {/* Right Column */}
          <div className="space-y-5">
            {analysis && (
              <AnalysisPanel
                analysis={analysis}
                onSave={analysisAppointment ? () => void handleSaveRecommendation() : undefined}
                actionPending={decidingId === analysisAppointment?.id}
              />
            )}

            {analyzeError && (
              <p className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-destructive">
                {analyzeError}
              </p>
            )}
            {decideError && (
              <p className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-destructive">
                {decideError}
              </p>
            )}

            {/* Demandes de RDV */}
            <section className="rounded-3xl border border-[#e1eae0] bg-card p-6 shadow-2xs">
              <div className="flex items-center justify-between gap-2">
                <h2 className="display text-base font-bold text-[#181b18]">
                  {t('dashboard.incomingRequests')}
                </h2>
                <span className="rounded-full bg-amber-50 px-3 py-1 font-mono text-xs font-bold text-amber-800 tabular-nums">
                  {pendingRequests.length} {t('dashboard.pendingApts').toLowerCase()}
                </span>
              </div>

              {pendingRequests.length === 0 ? (
                <p className="mt-3 text-xs text-muted-foreground">
                  {t('dashboard.allHandled')}
                </p>
              ) : (
                <div className="mt-3 divide-y divide-border">
                  {pendingRequests.map((apt) => {
                    const isNewAlert = unreadAlertIds.has(apt.id);
                    return (
                      <div
                        key={apt.id}
                        className={`flex flex-wrap items-center justify-between gap-3 py-3 ${
                          isNewAlert ? '-mx-2 rounded-xl bg-amber-50/70 px-2' : ''
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <AvatarMedia
                            src={apt.clientPhotoUrl}
                            alt={apt.clientName}
                            kind="user"
                            sizeClass="size-9"
                            roundedClass="rounded-full"
                            iconSize={15}
                          />
                          <div className="min-w-0">
                            <a
                              href={`/appointments/${apt.id}`}
                              onClick={(e) => {
                                e.preventDefault();
                                dismissAlert(apt.id);
                                navigate(`/appointments/${apt.id}`);
                              }}
                              className="block truncate text-xs font-bold text-foreground hover:text-[#2f6f1d] hover:underline"
                            >
                              {isNewAlert ? `${t('dashboard.newBadge')} · ` : ''}
                              {apt.clientName} — {dateLabel(apt.requestedDate, locale)} ·{' '}
                              {timeLabel(apt.requestedTime)}
                            </a>
                            <p className="truncate text-[11px] text-muted-foreground">{apt.reason}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              dismissAlert(apt.id);
                              setProposalTarget(apt);
                            }}
                            className="rounded-lg border border-border px-2.5 py-1 text-[11px] font-semibold text-foreground hover:bg-muted"
                          >
                            {t('dashboard.proposeBtn')}
                          </button>
                          {!dismissedNotifKeys.has(getAppointmentNotificationKey(apt)) && (
                            <button
                              type="button"
                              onClick={() => dismissAlert(apt.id)}
                              data-testid={`button-dismiss-pending-${apt.id}`}
                              aria-label={t('dashboard.dismissNotifAria')}
                              title={t('dashboard.dismissNotifAria')}
                              className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-red-50 hover:text-destructive"
                            >
                              <Trash2 size={13} aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </div>
        </div>
      )}

      {proposalTarget && user && (
        <ProposalModal
          appointment={proposalTarget}
          actorUid={user.uid}
          staffList={activeStaffList}
          onClose={() => setProposalTarget(null)}
          onDone={() => setProposalTarget(null)}
        />
      )}

      {showNewRequest && activeCompany && user && (
        <RequestModal
          company={activeCompany}
          actorUid={user.uid}
          defaultProfile={profile}
          onClose={() => setShowNewRequest(false)}
          onCreated={() => setShowNewRequest(false)}
        />
      )}

      {showCreateCompany && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-5 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-xl animate-rise">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#2f6f1d]">{t('home.companyBadge')}</p>
                <h2 className="mt-1 display text-xl font-bold text-foreground">
                  {t('home.createCompanyBtn')}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateCompany(false)}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateCompany} className="mt-5 space-y-4">
              <ImagePickerField
                label={t('dashboard.companyLogoLabel')}
                hint={t('dashboard.companyLogoHint')}
                value={newCompanyForm.logoUrl}
                alt={newCompanyForm.name || t('dashboard.companyLogoLabel')}
                kind="company"
                onChange={(nextLogo) =>
                  setNewCompanyForm((prev) => ({ ...prev, logoUrl: nextLogo }))
                }
              />

              <label className="block text-sm font-semibold text-foreground">
                {t('home.structureName')}
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={newCompanyForm.name}
                  onChange={(e) => setNewCompanyForm({ ...newCompanyForm, name: e.target.value })}
                  placeholder="Ex. : Clinique Pasteur"
                  className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm font-normal outline-none focus:border-[#2f6f1d]"
                />
              </label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block text-sm font-semibold text-foreground">
                  {t('home.sector')}
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={newCompanyForm.sector}
                    onChange={(e) =>
                      setNewCompanyForm({ ...newCompanyForm, sector: e.target.value })
                    }
                    className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm font-normal outline-none focus:border-[#2f6f1d]"
                  />
                </label>
                <div className="block text-sm font-semibold text-foreground">
                  <span>{t('home.publicPhone')}</span>
                  <div className="mt-1.5">
                    <PhoneNumberInput
                      value={newCompanyForm.publicPhone}
                      onChange={(nextPhone) =>
                        setNewCompanyForm((prev) => ({ ...prev, publicPhone: nextPhone }))
                      }
                      countryName={newCompanyForm.country}
                      onCountryPresetSelect={(preset) => {
                        syncCountryFromName(preset.code);
                        setNewCompanyForm((prev) => ({
                          ...prev,
                          country: prev.country.trim() ? prev.country : preset.name,
                        }));
                      }}
                      required
                      testId="input-dashboard-company-phone"
                    />
                  </div>
                </div>
              </div>
              <CompanyGeolocationPicker
                compact
                testIdPrefix="dashboard-create-company-geo"
                value={{
                  country: newCompanyForm.country,
                  locality: newCompanyForm.locality,
                  city: newCompanyForm.city,
                  address: newCompanyForm.address,
                  latitude: newCompanyForm.latitude,
                  longitude: newCompanyForm.longitude,
                }}
                onChange={(loc) =>
                  setNewCompanyForm((prev) => ({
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
              <label className="block text-sm font-semibold text-foreground">
                {t('home.companyEmail')}
                <input
                  type="email"
                  required
                  value={newCompanyForm.contactEmail}
                  onChange={(e) =>
                    setNewCompanyForm({ ...newCompanyForm, contactEmail: e.target.value })
                  }
                  placeholder="contact@entreprise.com"
                  className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm font-normal outline-none focus:border-[#2f6f1d]"
                />
              </label>
              {createCompanyError && (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-destructive">
                  {createCompanyError}
                </p>
              )}
              <button
                type="submit"
                disabled={creatingCompany}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#a3eb58] px-4 py-2.5 text-sm font-bold text-[#181b18] hover:bg-[#93df46] disabled:opacity-55"
              >
                {creatingCompany && <Loader2 size={15} className="animate-spin" />}
                <span>{t('dashboard.createCompanySubmit')}</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
