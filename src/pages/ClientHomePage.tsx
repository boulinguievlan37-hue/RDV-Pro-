import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Check,
  Loader2,
  MapPin,
  Search,
  WifiOff,
  X,
} from 'lucide-react';
import type {
  Appointment,
  AppointmentUrgency,
  ClientAssistantBookingDraft,
  Company,
  ServiceItem,
  StaffMember,
  TimeSlot,
} from '../types.ts';
import {
  analyzeAppointmentRequest,
  dateLabel,
  formatMoney,
  timeLabel,
} from '../lib/api.ts';
import { filterAndSortCompanies } from '../lib/companySearch.ts';
import {
  buildDailyTimeSlotsGrid,
  buildTimeSlotsGrid,
  clampSlotStepMinutes,
  getWeekdayNameFromIso,
  isBlockedSlotLabel,
  isHourAvailableForClientBooking,
  isLegacyDefaultSeedSlot,
  isWorkingDay,
} from '../lib/scheduleSlots.ts';
import { useAppPreferences } from '../context/AppPreferencesContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import {
  createAppointmentRecord,
  subscribeClientAppointments,
  subscribeCompanies,
  subscribeCompanyServices,
  subscribeCompanySlots,
  subscribeCompanyStaff,
} from '../lib/firestoreStore.ts';
import { formatTpl, translateUrgency, translateWeekday } from '../lib/i18n.ts';
import { useOnlineStatus } from '../hooks/useOnlineStatus.ts';
import {
  formatCacheSyncLabel,
  loadClientAppointmentsCache,
  loadClientCompanyDetailCache,
  loadClientDirectoryCache,
  saveClientAppointmentsCache,
  saveClientCompanyDetailCache,
  saveClientDirectoryCache,
} from '../lib/planningCache.ts';
import { AuthGateBanner } from '../components/AuthGateBanner.tsx';
import { AvatarMedia } from '../components/AvatarMedia.tsx';
import { CompanyLocationMap } from '../components/CompanyLocationMap.tsx';
import { Layout } from '../components/Layout.tsx';
import { QueryState } from '../components/QueryState.tsx';

export function ClientHomePage({
  currentPath,
  navigate,
  bookingDraft,
  onConsumeBookingDraft,
}: {
  currentPath: string;
  navigate: (path: string) => void;
  bookingDraft?: ClientAssistantBookingDraft | null;
  onConsumeBookingDraft?: () => void;
}) {
  const { user, authReady, profile, signInWithGoogle } = useAuth();
  const { language, locale, countryPreset, t } = useAppPreferences();
  const isOnline = useOnlineStatus();
  const initialDirectoryCache = useMemo(() => loadClientDirectoryCache(), []);

  const [companies, setCompanies] = useState<Company[]>(
    () => initialDirectoryCache?.companies ?? [],
  );
  const [loadingCompanies, setLoadingCompanies] = useState<boolean>(
    () => (initialDirectoryCache?.companies.length ?? 0) === 0,
  );
  const [companiesError, setCompaniesError] = useState<string | null>(null);
  const [planningCacheUpdatedAt, setPlanningCacheUpdatedAt] = useState<string | null>(
    () => initialDirectoryCache?.cachedAtIso ?? null,
  );

  const [appointments, setAppointments] = useState<Appointment[]>([]);

  const [selectedCompanyId, setSelectedCompanyId] = useState<string>(
    () => initialDirectoryCache?.selectedCompanyId ?? '',
  );
  const [companyServices, setCompanyServices] = useState<ServiceItem[]>([]);
  const [companyStaff, setCompanyStaff] = useState<StaffMember[]>([]);
  const [companySlots, setCompanySlots] = useState<TimeSlot[]>([]);

  const [selectedServiceId, setSelectedServiceId] = useState<string>('');
  const [selectedStaffId, setSelectedStaffId] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [requestedDate, setRequestedDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [requestedTime, setRequestedTime] = useState<string>('10:00');
  const [urgency, setUrgency] = useState<AppointmentUrgency>('normal');
  const [bookingBusy, setBookingBusy] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<Appointment | null>(null);

  const [search, setSearch] = useState('');

  useEffect(() => {
    if (companies.length === 0) {
      setLoadingCompanies(true);
    }
    const unsub = subscribeCompanies(
      (list) => {
        setCompanies(list);
        setCompaniesError(null);
        setLoadingCompanies(false);
        const saved = saveClientDirectoryCache(list, selectedCompanyId || list[0]?.id || null);
        if (saved) {
          setPlanningCacheUpdatedAt(saved.cachedAtIso);
        }
      },
      (err) => {
        setLoadingCompanies(false);
        setCompanies((prev) => {
          if (prev.length === 0) {
            setCompaniesError(err.message);
          }
          return prev;
        });
      },
    );
    return unsub;
  }, []);

  useEffect(() => {
    if (!selectedCompanyId && companies.length > 0) {
      setSelectedCompanyId(companies[0].id);
    }
  }, [companies, selectedCompanyId]);

  const selectedCompany = useMemo(
    () => companies.find((c) => c.id === selectedCompanyId) ?? companies[0] ?? null,
    [companies, selectedCompanyId],
  );

  useEffect(() => {
    if (companies.length > 0 && selectedCompany?.id) {
      saveClientDirectoryCache(companies, selectedCompany.id);
    }
  }, [companies, selectedCompany?.id]);

  useEffect(() => {
    if (!bookingDraft) return;
    setSelectedCompanyId(bookingDraft.companyId);
    if (bookingDraft.date) setRequestedDate(bookingDraft.date);
    if (bookingDraft.time) setRequestedTime(bookingDraft.time);
    if (bookingDraft.reason) setReason(bookingDraft.reason);
    if (bookingDraft.urgency) setUrgency(bookingDraft.urgency);
    if (bookingDraft.serviceId) {
      setSelectedServiceId(bookingDraft.serviceId);
    }
    if (bookingDraft.staffId) {
      setSelectedStaffId(bookingDraft.staffId);
    }
    onConsumeBookingDraft?.();
  }, [bookingDraft, onConsumeBookingDraft]);

  const [detailLoaded, setDetailLoaded] = useState({
    services: false,
    staff: false,
    slots: false,
  });

  useEffect(() => {
    setDetailLoaded({ services: false, staff: false, slots: false });
    if (!selectedCompany) {
      setCompanyServices([]);
      setCompanyStaff([]);
      setCompanySlots([]);
      return;
    }

    const cachedDetail = loadClientCompanyDetailCache(selectedCompany.id);
    if (cachedDetail) {
      setCompanyServices(cachedDetail.services);
      setCompanyStaff(cachedDetail.staff);
      setCompanySlots(cachedDetail.slots);
      setPlanningCacheUpdatedAt(cachedDetail.cachedAtIso);
    } else {
      setCompanyServices([]);
      setCompanyStaff([]);
      setCompanySlots([]);
    }

    const unsubSrv = subscribeCompanyServices(
      selectedCompany.id,
      (items) => {
        setCompanyServices(items.filter((s) => s.active));
        setDetailLoaded((prev) => ({ ...prev, services: true }));
      },
      () => undefined,
    );
    const unsubStaff = subscribeCompanyStaff(
      selectedCompany.id,
      (members) => {
        setCompanyStaff(members.filter((m) => m.active));
        setDetailLoaded((prev) => ({ ...prev, staff: true }));
      },
      () => undefined,
    );
    const unsubSlots = subscribeCompanySlots(
      selectedCompany.id,
      (slots) => {
        setCompanySlots(slots.filter((s) => s.active));
        setDetailLoaded((prev) => ({ ...prev, slots: true }));
      },
      () => undefined,
    );
    return () => {
      unsubSrv();
      unsubStaff();
      unsubSlots();
    };
  }, [selectedCompany]);

  useEffect(() => {
    if (
      !selectedCompany ||
      !detailLoaded.services ||
      !detailLoaded.staff ||
      !detailLoaded.slots
    ) {
      return;
    }
    const saved = saveClientCompanyDetailCache({
      companyId: selectedCompany.id,
      services: companyServices,
      staff: companyStaff,
      slots: companySlots,
    });
    if (saved) {
      setPlanningCacheUpdatedAt(saved.cachedAtIso);
    }
  }, [selectedCompany, companyServices, companyStaff, companySlots, detailLoaded]);

  useEffect(() => {
    if (!user) {
      setAppointments([]);
      return;
    }
    const cachedApts = loadClientAppointmentsCache(user.uid);
    if (cachedApts) {
      setAppointments(cachedApts.appointments);
    }
    const unsub = subscribeClientAppointments(
      user.uid,
      (list) => {
        setAppointments(list);
        saveClientAppointmentsCache(user.uid, list);
      },
      () => undefined,
    );
    return unsub;
  }, [user]);

  const slotsForDate = useMemo(
    () => companySlots.filter((s) => s.date === requestedDate && !isLegacyDefaultSeedSlot(s)),
    [companySlots, requestedDate],
  );

  const isSelectedDateWorking = useMemo(
    () =>
      selectedCompany
        ? isWorkingDay(requestedDate, selectedCompany.openingDays)
        : true,
    [selectedCompany, requestedDate],
  );

  const openPublishedSlots = useMemo(
    () =>
      isSelectedDateWorking
        ? slotsForDate.filter((s) => !isBlockedSlotLabel(s.label))
        : [],
    [isSelectedDateWorking, slotsForDate],
  );

  const selectedStaff = useMemo(
    () => companyStaff.find((m) => m.id === selectedStaffId) ?? null,
    [companyStaff, selectedStaffId],
  );

  const slotAvailabilityByHour = useMemo(() => {
    const map = new Map<
      string,
      ReturnType<typeof isHourAvailableForClientBooking>
    >();
    if (!selectedCompany) {
      for (const h of buildTimeSlotsGrid('08:00', '18:30', 30)) {
        map.set(h, {
          available: true,
          remainingCapacity: 1,
          busyStaffNames: [],
          globallyBlocked: false,
        });
      }
      return map;
    }
    const chosenService = companyServices.find((s) => s.id === selectedServiceId) ?? null;
    const step = clampSlotStepMinutes(
      chosenService?.durationMinutes ?? selectedCompany.averageDuration,
    );
    const grid = buildDailyTimeSlotsGrid({
      dateIso: requestedDate,
      openingDays: selectedCompany.openingDays,
      openingTime: selectedCompany.openingTime,
      closingTime: selectedCompany.closingTime,
      durationMinutes: step,
    });
    for (const t of grid) {
      map.set(
        t,
        isHourAvailableForClientBooking({
          slotTime: t,
          stepMinutes: step,
          slotsForDate,
          activeStaff: companyStaff,
          selectedStaffName: selectedStaff?.displayName ?? null,
        }),
      );
    }
    return map;
  }, [
    selectedCompany,
    companyServices,
    selectedServiceId,
    requestedDate,
    slotsForDate,
    companyStaff,
    selectedStaff,
  ]);

  const availableHours = useMemo(() => {
    const result: string[] = [];
    for (const [hour, info] of slotAvailabilityByHour.entries()) {
      if (info.available) result.push(hour);
    }
    return result;
  }, [slotAvailabilityByHour]);

  useEffect(() => {
    if (availableHours.length > 0 && !availableHours.includes(requestedTime)) {
      setRequestedTime(availableHours[0]);
    } else if (availableHours.length === 0 && requestedTime !== '') {
      setRequestedTime('');
    }
  }, [availableHours, requestedTime]);

  const filteredCompanies = useMemo(
    () =>
      filterAndSortCompanies(companies, {
        search,
        sectorFilter: 'Tous',
        near: false,
        userCoords: null,
      }),
    [companies, search],
  );

  useEffect(() => {
    if (
      search.trim().length > 0 &&
      filteredCompanies.length > 0 &&
      !filteredCompanies.some((c) => c.id === selectedCompanyId)
    ) {
      setSelectedCompanyId(filteredCompanies[0].id);
    }
  }, [filteredCompanies, search, selectedCompanyId]);

  const handleConfirmBooking = async (e: FormEvent) => {
    e.preventDefault();
    setBookingError(null);

    if (!isOnline) {
      setBookingError(t('clientHome.offlineNotice'));
      return;
    }
    if (!user) {
      await signInWithGoogle();
      return;
    }
    if (!selectedCompany) {
      setBookingError(t('clientHome.selectCompanyErr'));
      return;
    }
    if (!isSelectedDateWorking) {
      setBookingError(
        formatTpl(t('clientHome.closedDayErr'), {
          day: translateWeekday(getWeekdayNameFromIso(requestedDate) ?? '', language),
          date: dateLabel(requestedDate, locale),
        }),
      );
      return;
    }
    if (availableHours.length === 0 || !requestedTime) {
      setBookingError(t('clientHome.selectValidTimeErr'));
      return;
    }
    if (reason.trim().length < 4) {
      setBookingError(t('clientHome.explainNeedErr'));
      return;
    }

    setBookingBusy(true);
    try {
      const chosenService =
        companyServices.find((s) => s.id === selectedServiceId) ?? null;

      const existingSlots = appointments
        .filter(
          (other) =>
            other.companyId === selectedCompany.id &&
            other.status !== 'cancelled' &&
            (other.proposedDate ?? other.requestedDate) === requestedDate,
        )
        .map((other) => ({
          date: other.proposedDate ?? other.requestedDate,
          time: other.proposedTime ?? other.requestedTime ?? 'libre',
          status: other.status,
        }));

      let aiAnalysis = null;
      try {
        aiAnalysis = await analyzeAppointmentRequest({
          company: {
            id: selectedCompany.id,
            name: selectedCompany.name,
            sector: selectedCompany.sector,
            openingDays: selectedCompany.openingDays,
            openingTime: selectedCompany.openingTime,
            closingTime: selectedCompany.closingTime,
            averageDuration:
              chosenService?.durationMinutes ?? selectedCompany.averageDuration,
          },
          services: companyServices,
          staff: companyStaff,
          existingSlots,
          reason: reason.trim(),
          requestedDate,
          requestedTime,
          clientName: profile?.displayName ?? user.displayName ?? 'Client RDV Pro',
        });
      } catch {
        // AI pre-triage is optional; booking always proceeds cleanly in Firestore
      }

      const slotInfo = slotAvailabilityByHour.get(requestedTime);
      const busyNamesLower = new Set(
        (slotInfo?.busyStaffNames ?? []).map((n) => n.trim().toLowerCase()),
      );
      const chosenStaff =
        selectedStaff ??
        (aiAnalysis?.recommendedStaffName
          ? companyStaff.find(
              (m) =>
                m.displayName.trim().toLowerCase() ===
                  aiAnalysis.recommendedStaffName?.trim().toLowerCase() &&
                !busyNamesLower.has(m.displayName.trim().toLowerCase()),
            )
          : undefined) ??
        companyStaff.find(
          (m) => !busyNamesLower.has(m.displayName.trim().toLowerCase()),
        ) ??
        null;

      const created = await createAppointmentRecord(user.uid, {
        company: selectedCompany,
        clientUid: user.uid,
        clientName: profile?.displayName ?? user.displayName ?? 'Client RDV Pro',
        clientEmail: profile?.email ?? user.email ?? 'client@rdvpro.fr',
        clientPhone: profile?.phone ?? `${countryPreset.phonePrefix} 06 12 34 56`,
        clientProfession: profile?.profession ?? t('clientHome.defaultProfession'),
        clientPhotoUrl: profile?.photoUrl ?? user.photoURL ?? null,
        service: chosenService,
        staff: chosenStaff,
        requestedDate,
        requestedTime,
        reason: reason.trim(),
        urgency,
        analysis: aiAnalysis,
      });

      setSubmitted(created);
      setReason('');
    } catch (err) {
      setBookingError(err instanceof Error ? err.message : t('clientHome.bookingError'));
    } finally {
      setBookingBusy(false);
    }
  };

  return (
    <Layout
      space="client"
      currentPath={currentPath}
      navigate={navigate}
      sectionTitle={t('clientHome.sectionTitle')}
      headerBadge={
        isOnline
          ? { label: t('nav.clientSpace'), tone: 'green' }
          : { label: t('header.offlineCache'), tone: 'amber' }
      }
      activeCompany={selectedCompany}
    >
      {authReady && !user && (
        <div className="mb-5">
          <AuthGateBanner
            title={t('clientHome.authTitle')}
            detail={t('clientHome.authDetail')}
          />
        </div>
      )}

      {submitted && (
        <div
          className="mb-6 flex items-start gap-3.5 rounded-3xl border border-[#cbe8a6] bg-[#edf9df] p-4 shadow-2xs animate-rise"
          data-testid="status-request-created"
        >
          <span className="line-icon-badge size-9 shrink-0 text-[#2f6f1d]">
            <Check size={17} aria-hidden="true" />
          </span>
          <div className="flex-1">
            <p className="text-sm font-bold text-[#181b18]">
              {formatTpl(t('clientHome.bookedToast'), {
                company: submitted.companyName,
                date: dateLabel(submitted.requestedDate, locale),
                time: timeLabel(submitted.requestedTime),
              })}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate(`/appointments/${submitted.id}`)}
            className="rounded-full bg-[#1c1f1d] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2c312e]"
          >
            {t('clientHome.viewTracking')}
          </button>
          <button
            type="button"
            onClick={() => setSubmitted(null)}
            aria-label={t('header.close')}
            data-testid="button-dismiss-success"
            className="rounded-xl p-1 text-[#2f6f1d] hover:bg-[#dff4c4]"
          >
            <X size={16} />
          </button>
        </div>
      )}

      <div className="mx-auto max-w-[820px]">
        {/* Main Booking Composer */}
        <section className="rounded-3xl border border-[#e1eae0] bg-card p-6 shadow-2xs md:p-8">
          <div className="border-b border-[#eef3eb] pb-5">
            <h1 className="display text-xl font-extrabold tracking-tight text-[#181b18] md:text-2xl">
              {t('clientHome.heading')}
            </h1>
          </div>

          {!isOnline && (
            <div
              role="status"
              data-testid="client-offline-cache-banner"
              className="mt-4 flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-950"
            >
              <WifiOff size={14} className="shrink-0 text-amber-700" aria-hidden="true" />
              <span>
                {t('clientHome.offlineNotice')}
                {planningCacheUpdatedAt
                  ? ` (${formatCacheSyncLabel(planningCacheUpdatedAt, locale)})`
                  : ''}.
              </span>
            </div>
          )}

          {loadingCompanies ? (
            <div className="py-10">
              <QueryState loading />
            </div>
          ) : companiesError ? (
            <div className="py-6">
              <QueryState error={companiesError} />
            </div>
          ) : (
            <form onSubmit={handleConfirmBooking} className="mt-6 space-y-6">
              {/* 01. Structure */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#2f6f1d]">
                    {t('clientHome.step1')}
                  </span>
                  <span className="font-mono text-[11px] font-semibold text-[#5f6c60] tabular-nums">
                    {filteredCompanies.length} / {companies.length}
                  </span>
                </div>

                <div className="relative">
                  <Search
                    size={15}
                    className="pointer-events-none absolute start-3.5 top-3 text-[#5f6c60]"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={t('clientHome.searchPlaceholder')}
                    data-testid="input-booking-company-search"
                    className="h-10.5 w-full rounded-2xl border border-[#e1eae0] bg-[#f8faf7] ps-10 pe-9 text-xs text-[#181b18] outline-none transition-colors focus:border-[#2f6f1d] focus:bg-white"
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch('')}
                      aria-label={t('header.close')}
                      className="absolute end-2.5 top-2.5 rounded-lg p-1 text-[#5f6c60] hover:bg-muted hover:text-foreground"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>

                <select
                  aria-label={t('clientHome.step1')}
                  value={
                    filteredCompanies.some((c) => c.id === selectedCompany?.id)
                      ? selectedCompany?.id ?? ''
                      : filteredCompanies[0]?.id ?? ''
                  }
                  onChange={(e) => {
                    setSelectedCompanyId(e.target.value);
                    setSelectedServiceId('');
                    setSelectedStaffId('');
                  }}
                  data-testid="select-company"
                  className="h-11.5 w-full rounded-2xl border border-[#e1eae0] bg-white px-4 text-sm font-semibold text-[#181b18] outline-none focus:border-[#2f6f1d] focus:ring-3 focus:ring-[#a3eb58]/25"
                >
                  {filteredCompanies.length === 0 ? (
                    <option value="" disabled>
                      {formatTpl(t('clientHome.noMatchingCompany'), { query: search })}
                    </option>
                  ) : (
                    filteredCompanies.map((c) => {
                      const locText = `${c.locality || c.city}${c.country ? `, ${c.country}` : ''}`;
                      const distText =
                        c.distanceKm !== null && c.distanceKm !== undefined
                          ? ` · ${c.distanceKm} km`
                          : '';
                      return (
                        <option key={c.id} value={c.id}>
                          {c.name} · {c.sector} ({locText}){distText}
                        </option>
                      );
                    })
                  )}
                </select>

                {selectedCompany && (
                  <div className="flex items-center gap-3.5 rounded-2xl border border-[#e1eae0] bg-[#f8faf7] px-3.5 py-2.5">
                    <AvatarMedia
                      src={selectedCompany.logoUrl}
                      alt={selectedCompany.name}
                      kind="company"
                      sizeClass="size-10"
                      roundedClass="rounded-xl"
                      iconSize={18}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-[#181b18]">
                        {selectedCompany.name}
                      </p>
                      <p className="truncate text-[11px] text-[#5f6c60]">
                        {selectedCompany.sector} · {selectedCompany.locality || selectedCompany.city}
                        {selectedCompany.country ? `, ${selectedCompany.country}` : ''} ·{' '}
                        <span className="font-mono tabular-nums">
                          {selectedCompany.openingTime}–{selectedCompany.closingTime}
                        </span>
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* 02. Détails */}
              <div className="space-y-3 border-t border-[#eef3eb] pt-5">
                <p className="text-xs font-bold text-[#2f6f1d]">{t('clientHome.step2')}</p>

                <div className="grid gap-3 sm:grid-cols-2">
                  {companyServices.length > 0 && (
                    <label className="block text-xs font-semibold text-[#181b18]">
                      {t('clientHome.serviceLabel')}
                      <select
                        value={selectedServiceId}
                        onChange={(e) => setSelectedServiceId(e.target.value)}
                        className="mt-1.5 h-10.5 w-full rounded-2xl border border-[#e1eae0] bg-white px-3.5 text-xs font-medium outline-none focus:border-[#2f6f1d]"
                      >
                        <option value="">{t('clientHome.aiAutoOption')}</option>
                        {companyServices.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.title} · {s.durationMinutes} {t('modals.minutesUnit')} ({formatMoney(s.priceAmount, s.currency, locale)})
                          </option>
                        ))}
                      </select>
                    </label>
                  )}

                  {companyStaff.length > 0 && (
                    <label className="block text-xs font-semibold text-[#181b18]">
                      {t('clientHome.staffLabel')}
                      <select
                        value={selectedStaffId}
                        onChange={(e) => setSelectedStaffId(e.target.value)}
                        data-testid="select-booking-staff"
                        className="mt-1.5 h-10.5 w-full rounded-2xl border border-[#e1eae0] bg-white px-3.5 text-xs font-medium outline-none focus:border-[#2f6f1d]"
                      >
                        <option value="">—</option>
                        {companyStaff.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.displayName} — {m.roleTitle}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}

                  <label className="block text-xs font-semibold text-[#181b18]">
                    {t('clientHome.priorityLabel')}
                    <select
                      value={urgency}
                      onChange={(e) => setUrgency(e.target.value as AppointmentUrgency)}
                      className="mt-1.5 h-10.5 w-full rounded-2xl border border-[#e1eae0] bg-white px-3.5 text-xs font-medium outline-none focus:border-[#2f6f1d]"
                    >
                      <option value="low">{translateUrgency('low', language)}</option>
                      <option value="normal">{translateUrgency('normal', language)}</option>
                      <option value="high">{translateUrgency('high', language)}</option>
                      <option value="emergency">{translateUrgency('emergency', language)}</option>
                    </select>
                  </label>
                </div>

                <label className="block text-xs font-bold text-[#181b18] sm:text-sm">
                  {t('clientHome.reasonLabel')}
                  <textarea
                    required
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder={t('clientHome.reasonPlaceholder')}
                    data-testid="input-booking-reason"
                    className="mt-1.5 min-h-24 w-full resize-y rounded-2xl border border-[#e1eae0] bg-[#f8faf7] px-4 py-3 text-sm font-normal outline-none transition-colors focus:border-[#2f6f1d] focus:bg-white focus:ring-3 focus:ring-[#a3eb58]/25"
                  />
                </label>
              </div>

              {/* 03. Date & Créneau */}
              <div className="space-y-3 border-t border-[#eef3eb] pt-5">
                <p className="text-xs font-bold text-[#2f6f1d]">{t('clientHome.step3')}</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-xs font-bold text-[#181b18] sm:text-sm">
                    {t('clientHome.dateLabel')}
                    <input
                      type="date"
                      required
                      value={requestedDate}
                      onChange={(e) => setRequestedDate(e.target.value)}
                      data-testid="input-booking-date"
                      className="mt-1.5 h-11.5 w-full rounded-2xl border border-[#e1eae0] bg-[#f8faf7] px-4 font-mono text-sm font-normal tabular-nums outline-none focus:border-[#2f6f1d] focus:bg-white focus:ring-3 focus:ring-[#a3eb58]/25"
                    />
                  </label>

                  <label className="block text-xs font-bold text-[#181b18] sm:text-sm">
                    {t('clientHome.timeLabel')}
                    <select
                      value={requestedTime}
                      disabled={availableHours.length === 0}
                      onChange={(e) => setRequestedTime(e.target.value)}
                      data-testid="select-booking-time"
                      className="mt-1.5 h-11.5 w-full rounded-2xl border border-[#e1eae0] bg-[#f8faf7] px-4 font-mono text-sm font-normal tabular-nums outline-none focus:border-[#2f6f1d] focus:bg-white focus:ring-3 focus:ring-[#a3eb58]/25 disabled:opacity-60"
                    >
                      {availableHours.length === 0 ? (
                        <option value="">
                          {isSelectedDateWorking
                            ? t('clientHome.noSlotDay')
                            : t('clientHome.closedDay')}
                        </option>
                      ) : (
                        availableHours.map((h) => {
                          const slotInfo = slotAvailabilityByHour.get(h);
                          const showPartialCount =
                            !selectedStaff &&
                            companyStaff.length > 1 &&
                            slotInfo &&
                            slotInfo.remainingCapacity < companyStaff.length;
                          return (
                            <option key={h} value={h}>
                              {showPartialCount
                                ? `${h} (${formatTpl(t('clientHome.availCount'), { count: slotInfo.remainingCapacity })})`
                                : h}
                            </option>
                          );
                        })
                      )}
                    </select>
                  </label>
                </div>

                {availableHours.length === 0 && (
                  <p
                    data-testid="booking-no-slots-notice"
                    className="rounded-2xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs font-semibold text-amber-800"
                  >
                    {!isSelectedDateWorking && selectedCompany
                      ? `${selectedCompany.name} — ${translateWeekday(getWeekdayNameFromIso(requestedDate) ?? '', language)} (${selectedCompany.openingDays.map((d) => translateWeekday(d, language)).join(', ')})`
                      : `${dateLabel(requestedDate, locale)}`}
                  </p>
                )}

                {openPublishedSlots.length > 0 && (
                  <div className="rounded-2xl border border-[#cbe8a6] bg-[#edf9df]/70 p-3.5">
                    <p className="text-[11px] font-bold text-[#2f6f1d]">
                      {dateLabel(requestedDate, locale)} :
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {openPublishedSlots.map((slot) => (
                        <button
                          key={slot.id}
                          type="button"
                          onClick={() => setRequestedTime(slot.startTime)}
                          className={`rounded-full px-3 py-1 font-mono text-[11px] font-semibold transition-colors ${
                            requestedTime === slot.startTime
                              ? 'bg-[#1c1f1d] text-white'
                              : 'border border-[#cbe8a6] bg-white text-[#2f6f1d] hover:bg-[#dff4c4]'
                          }`}
                        >
                          {slot.startTime} – {slot.endTime}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* 04. Localisation & Géolocalisation */}
              <div className="space-y-2.5 border-t border-[#eef3eb] pt-5">
                <div className="flex items-center justify-between text-xs text-[#5f6c60]">
                  <span className="inline-flex items-center gap-1.5 font-bold text-[#2f6f1d]">
                    <MapPin size={14} aria-hidden="true" />
                    <span>
                      {selectedCompany
                        ? `${t('clientHome.step4')} — ${selectedCompany.name}`
                        : t('clientHome.step4')}
                    </span>
                  </span>
                </div>
                <CompanyLocationMap
                  company={selectedCompany}
                  showGrounding
                  heightClass="h-56"
                />
              </div>

              {bookingError && (
                <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-destructive">
                  {bookingError}
                </p>
              )}

              <div className="pt-1 text-center">
                <button
                  type="submit"
                  disabled={bookingBusy || !selectedCompany || (Boolean(user) && availableHours.length === 0)}
                  data-testid="button-confirm-booking"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#a3eb58] px-6 py-3.5 text-sm font-bold text-[#181b18] shadow-xs transition-colors hover:bg-[#93df46] disabled:opacity-55"
                >
                  {bookingBusy && <Loader2 size={16} className="animate-spin" />}
                  <span>
                    {user
                      ? t('clientHome.confirmBtn')
                      : t('clientHome.googleAndBookBtn')}
                  </span>
                </button>
              </div>
            </form>
          )}
        </section>
      </div>
    </Layout>
  );
}
