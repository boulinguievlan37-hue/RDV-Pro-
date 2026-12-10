import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Download,
  Loader2,
  Lock,
  Pencil,
  Plus,
  SlidersHorizontal,
  Trash2,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import { AppCalendarIcon } from '../components/AppIcons.tsx';
import type { Appointment, Company, StaffMember, TimeSlot } from '../types.ts';
import { dateLabel, timeLabel } from '../lib/api.ts';
import {
  buildDailyTimeSlotsGrid,
  clampSlotStepMinutes,
  countFreeSlotsForDate,
  doesSlotOverlapTimeRange,
  getAppointmentsForCalendarRow,
  getFreeStaffForCalendarRow,
  getOutOfRangeAppointments,
  getWeekdayNameFromIso,
  isAppointmentSlotId,
  isBlockedSlotLabel,
  isLegacyDefaultSeedSlot,
  isWorkingDay,
  minutesToTimeString,
  normalizeOpeningDays,
  ORDERED_WEEKDAYS,
  timeStringToMinutes,
  toggleWorkingDayInList,
} from '../lib/scheduleSlots.ts';
import {
  buildIcalFilename,
  downloadIcalFile,
  filterAppointmentsForIcal,
  generateIcalCalendar,
  type IcalExportScope,
} from '../lib/icalExport.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useAppPreferences } from '../context/AppPreferencesContext.tsx';
import { formatTpl, translateWeekday } from '../lib/i18n.ts';
import {
  addTimeSlot,
  removeTimeSlot,
  subscribeCompanies,
  subscribeCompanyAppointments,
  subscribeCompanySlots,
  subscribeCompanyStaff,
  syncCompanyAcceptedSlots,
  updateAppointmentDecision,
  updateCompanyScheduleConfig,
} from '../lib/firestoreStore.ts';
import { useOnlineStatus } from '../hooks/useOnlineStatus.ts';
import {
  formatCacheSyncLabel,
  loadCompanyPlanningCache,
  loadOwnedCompaniesCache,
  saveCompanyPlanningCache,
  saveOwnedCompaniesCache,
  shouldShowCachedOfflineBanner,
} from '../lib/planningCache.ts';
import { AuthGateBanner } from '../components/AuthGateBanner.tsx';
import { Layout } from '../components/Layout.tsx';
import { ProposalModal } from '../components/ProposalModal.tsx';
import { QueryState } from '../components/QueryState.tsx';
import { RequestModal } from '../components/RequestModal.tsx';
import { StatusBadge } from '../components/StatusBadge.tsx';

function getWeekMonday(offsetWeeks: number): Date {
  const now = new Date();
  const day = now.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(now);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(now.getDate() + diffToMonday + offsetWeeks * 7);
  return monday;
}

function getIsoWeekNumber(d: Date): number {
  const temp = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = temp.getUTCDay() || 7;
  temp.setUTCDate(temp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(temp.getUTCFullYear(), 0, 1));
  return Math.ceil(((temp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

export function CompanyCalendarPage({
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
  const { user, authReady, profile } = useAuth();
  const { t, locale, language } = useAppPreferences();
  const isOnline = useOnlineStatus();
  const [companies, setCompanies] = useState<Company[]>(() =>
    user?.uid ? loadOwnedCompaniesCache(user.uid) : [],
  );
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [loading, setLoading] = useState<boolean>(() =>
    user?.uid ? loadOwnedCompaniesCache(user.uid).length === 0 : true,
  );
  const [cacheUpdatedAt, setCacheUpdatedAt] = useState<string | null>(null);
  const [usingCachedData, setUsingCachedData] = useState(false);

  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedDayIso, setSelectedDayIso] = useState<string>(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [selectedStaffFilter, setSelectedStaffFilter] = useState<string>('all');

  const [showAddSlot, setShowAddSlot] = useState(false);
  const [slotMode, setSlotMode] = useState<'block' | 'note'>('block');
  const [slotForm, setSlotForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    startTime: '12:00',
    endTime: '12:30',
    label: 'Indisponible · Pause',
  });
  const [savingSlot, setSavingSlot] = useState(false);
  const [removingSlotId, setRemovingSlotId] = useState<string | null>(null);

  const [bookingPreset, setBookingPreset] = useState<{
    date: string;
    time: string;
    staffId: string;
  } | null>(null);
  const [proposalTarget, setProposalTarget] = useState<Appointment | null>(null);

  const [showExportIcal, setShowExportIcal] = useState(false);
  const [exportScope, setExportScope] = useState<IcalExportScope>('week');
  const [exportConfirmedOnly, setExportConfirmedOnly] = useState(false);
  const [exportFeedback, setExportFeedback] = useState<string | null>(null);

  const [showWorkdaysEditor, setShowWorkdaysEditor] = useState(false);
  const [optimisticOpeningDays, setOptimisticOpeningDays] = useState<string[] | null>(null);
  const [savingWorkdays, setSavingWorkdays] = useState(false);
  const [workdaysError, setWorkdaysError] = useState<string | null>(null);
  const [acceptingAptId, setAcceptingAptId] = useState<string | null>(null);
  const [calendarActionError, setCalendarActionError] = useState<string | null>(null);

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
    if (!user?.uid) return;
    const cachedOwned = loadOwnedCompaniesCache(user.uid);
    if (cachedOwned.length > 0) {
      setCompanies((prev) => (prev.length > 0 ? prev : cachedOwned));
      setLoading(false);
    }
  }, [user?.uid]);

  useEffect(() => {
    const unsub = subscribeCompanies(
      (list) => {
        setCompanies(list);
        setLoading(false);
        if (user?.uid) {
          saveOwnedCompaniesCache(
            user.uid,
            list.filter((c) => c.ownerId === user.uid),
          );
        }
      },
      () => {
        setLoading(false);
      },
    );
    return unsub;
  }, [user?.uid]);

  const [appointmentsLoaded, setAppointmentsLoaded] = useState(false);
  const [staffLoaded, setStaffLoaded] = useState(false);
  const [slotsLoaded, setSlotsLoaded] = useState(false);
  const syncedSlotsSignatureRef = useRef<string>('');

  useEffect(() => {
    setAppointmentsLoaded(false);
    setStaffLoaded(false);
    setSlotsLoaded(false);
    setSelectedStaffFilter('all');
    syncedSlotsSignatureRef.current = '';
    if (!user || !activeCompany) {
      setAppointments([]);
      setStaff([]);
      setSlots([]);
      setUsingCachedData(false);
      return;
    }

    const cached = loadCompanyPlanningCache(activeCompany.id);
    if (cached) {
      setAppointments(cached.appointments);
      setStaff(cached.staff);
      setSlots(cached.slots);
      setCacheUpdatedAt(cached.cachedAtIso);
      setUsingCachedData(true);
      setLoading(false);
    } else {
      setAppointments([]);
      setStaff([]);
      setSlots([]);
      setUsingCachedData(false);
    }

    const unsubApts = subscribeCompanyAppointments(
      user.uid,
      activeCompany.id,
      (rows) => {
        setAppointments(rows);
        setAppointmentsLoaded(true);
        setUsingCachedData(false);
      },
      () => {
        setLoading(false);
      },
    );
    const unsubStaff = subscribeCompanyStaff(
      activeCompany.id,
      (members) => {
        setStaff(members);
        setStaffLoaded(true);
      },
      () => undefined,
    );
    const unsubSlots = subscribeCompanySlots(
      activeCompany.id,
      (rows) => {
        setSlots(rows);
        setSlotsLoaded(true);
      },
      () => undefined,
    );
    return () => {
      unsubApts();
      unsubStaff();
      unsubSlots();
    };
  }, [user, activeCompany]);

  useEffect(() => {
    if (!activeCompany || !appointmentsLoaded || !slotsLoaded || !staffLoaded) return;
    const saved = saveCompanyPlanningCache({
      company: activeCompany,
      appointments,
      staff,
      slots,
    });
    if (saved) {
      setCacheUpdatedAt(saved.cachedAtIso);
    }
  }, [activeCompany, appointments, staff, slots, appointmentsLoaded, slotsLoaded, staffLoaded]);

  useEffect(() => {
    if (!isOnline || !user || !activeCompany || !appointmentsLoaded || !slotsLoaded) return;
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
  }, [isOnline, user, activeCompany, appointments, slots, appointmentsLoaded, slotsLoaded]);

  const weekDays = useMemo(() => {
    const monday = getWeekMonday(weekOffset);
    const dayFmt = new Intl.DateTimeFormat(locale, { weekday: 'short' });
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return {
        iso: d.toISOString().slice(0, 10),
        shortDay: dayFmt.format(d).replace('.', ''),
        dayNum: String(d.getDate()).padStart(2, '0'),
        dateObj: d,
      };
    });
  }, [weekOffset, locale]);

  useEffect(() => {
    if (!weekDays.some((d) => d.iso === selectedDayIso) && weekDays[0]) {
      setSelectedDayIso(weekDays[0].iso);
    }
  }, [weekDays, selectedDayIso]);

  const weekLabel = useMemo(() => {
    const monday = weekDays[0]?.dateObj;
    const sunday = weekDays[6]?.dateObj;
    if (!monday || !sunday) return '';
    const monthFmt = new Intl.DateTimeFormat(locale, { month: 'short' });
    const weekNum = getIsoWeekNumber(monday);
    return `${t('calendar.weekPrefix')}${weekNum} · ${monday.getDate()} – ${sunday.getDate()} ${monthFmt.format(sunday)}`;
  }, [weekDays, locale, t]);

  const activeStaff = useMemo(() => staff.filter((m) => m.active), [staff]);

  const selectedStaffMember = useMemo(
    () => activeStaff.find((m) => m.id === selectedStaffFilter) ?? null,
    [activeStaff, selectedStaffFilter],
  );

  const dayAppointments = useMemo(() => {
    return appointments.filter(
      (a) => a.status !== 'cancelled' && (a.proposedDate ?? a.requestedDate) === selectedDayIso,
    );
  }, [appointments, selectedDayIso]);

  const displayedDayAppointments = useMemo(() => {
    if (!selectedStaffMember) return dayAppointments;
    const targetName = selectedStaffMember.displayName.trim().toLowerCase();
    return dayAppointments.filter(
      (a) =>
        a.staffId === selectedStaffMember.id ||
        (a.staffName ?? '').trim().toLowerCase() === targetName,
    );
  }, [dayAppointments, selectedStaffMember]);

  const daySlots = useMemo(() => {
    return slots.filter(
      (s) => s.active && s.date === selectedDayIso && !isLegacyDefaultSeedSlot(s),
    );
  }, [slots, selectedDayIso]);

  useEffect(() => {
    setOptimisticOpeningDays(null);
  }, [activeCompany?.id, activeCompany?.openingDays]);

  const effectiveOpeningDays = useMemo(
    () => optimisticOpeningDays ?? activeCompany?.openingDays ?? [],
    [optimisticOpeningDays, activeCompany?.openingDays],
  );

  const isSelectedDayWorking = useMemo(
    () =>
      activeCompany
        ? isWorkingDay(selectedDayIso, effectiveOpeningDays)
        : true,
    [activeCompany, selectedDayIso, effectiveOpeningDays],
  );

  const selectedDayWeekday = useMemo(
    () => getWeekdayNameFromIso(selectedDayIso),
    [selectedDayIso],
  );

  const slotStepMinutes = useMemo(
    () => clampSlotStepMinutes(activeCompany?.averageDuration),
    [activeCompany?.averageDuration],
  );

  const calendarSlotTimes = useMemo(
    () =>
      activeCompany
        ? buildDailyTimeSlotsGrid({
            dateIso: selectedDayIso,
            openingDays: effectiveOpeningDays,
            openingTime: activeCompany.openingTime,
            closingTime: activeCompany.closingTime,
            durationMinutes: slotStepMinutes,
          })
        : [],
    [
      activeCompany,
      selectedDayIso,
      effectiveOpeningDays,
      slotStepMinutes,
    ],
  );

  const relevantStaffForFilter = useMemo(
    () => (selectedStaffMember ? [selectedStaffMember] : activeStaff),
    [selectedStaffMember, activeStaff],
  );

  const freeSlotsCount = useMemo(() => {
    if (!activeCompany || !isSelectedDayWorking) return 0;
    return countFreeSlotsForDate({
      dateIso: selectedDayIso,
      openingDays: effectiveOpeningDays,
      openingTime: activeCompany.openingTime,
      closingTime: activeCompany.closingTime,
      averageDuration: slotStepMinutes,
      dayAppointments: displayedDayAppointments,
      daySlots,
      activeStaff: relevantStaffForFilter,
    });
  }, [
    activeCompany,
    isSelectedDayWorking,
    selectedDayIso,
    effectiveOpeningDays,
    slotStepMinutes,
    displayedDayAppointments,
    daySlots,
    relevantStaffForFilter,
  ]);

  const outOfRangeAppointments = useMemo(
    () =>
      isSelectedDayWorking
        ? getOutOfRangeAppointments(
            calendarSlotTimes,
            slotStepMinutes,
            displayedDayAppointments,
          )
        : displayedDayAppointments,
    [isSelectedDayWorking, calendarSlotTimes, slotStepMinutes, displayedDayAppointments],
  );

  const exportCandidates = useMemo(() => {
    return filterAppointmentsForIcal(appointments, {
      scope: exportScope,
      selectedDayIso,
      weekDayIsos: weekDays.map((d) => d.iso),
      confirmedOnly: exportConfirmedOnly,
    });
  }, [appointments, exportScope, selectedDayIso, weekDays, exportConfirmedOnly]);

  const handleExportIcal = () => {
    if (!activeCompany || exportCandidates.length === 0) return;
    const contextLabel =
      exportScope === 'day'
        ? selectedDayIso
        : exportScope === 'week'
          ? `semaine-${getIsoWeekNumber(weekDays[0]?.dateObj ?? new Date())}`
          : 'agenda-complet';
    const ics = generateIcalCalendar({
      company: activeCompany,
      appointments: exportCandidates,
    });
    const filename = buildIcalFilename(activeCompany.name, exportScope, contextLabel);
    downloadIcalFile(ics, filename);
    setShowExportIcal(false);
    setExportFeedback(
      `Export .ics téléchargé (${exportCandidates.length} rendez-vous) — prêt pour Outlook, Google Calendar ou Apple Calendar.`,
    );
  };

  const handleQuickExportAppointment = (apt: Appointment) => {
    if (!activeCompany) return;
    const ics = generateIcalCalendar({
      company: activeCompany,
      appointments: [apt],
      calendarName: `${activeCompany.name} — ${apt.clientName}`,
    });
    const aptDate = apt.proposedDate ?? apt.requestedDate;
    const filename = buildIcalFilename(activeCompany.name, 'day', `${aptDate}-${apt.clientName}`);
    downloadIcalFile(ics, filename);
    setExportFeedback(
      `${t('calendar.exportIcal')} · ${apt.clientName} (.ics)`,
    );
  };

  const openSlotOrganizer = (startTime: string) => {
    const endTime = minutesToTimeString(timeStringToMinutes(startTime) + slotStepMinutes);
    setSlotMode('block');
    setSlotForm({
      date: selectedDayIso,
      startTime,
      endTime,
      label: 'Indisponible · Pause',
    });
    setShowAddSlot(true);
  };

  const handleCreateSlot = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeCompany || !user) return;
    if (!isOnline) {
      setCalendarActionError(t('calendar.offlineNotice'));
      return;
    }
    setSavingSlot(true);
    setCalendarActionError(null);
    try {
      await addTimeSlot(activeCompany.id, user.uid, slotForm);
      setSelectedDayIso(slotForm.date);
      setShowAddSlot(false);
    } finally {
      setSavingSlot(false);
    }
  };

  const handleRemoveSlot = async (slotId: string) => {
    if (!activeCompany) return;
    if (!isOnline) {
      setCalendarActionError(t('calendar.offlineNotice'));
      return;
    }
    setRemovingSlotId(slotId);
    setCalendarActionError(null);
    try {
      await removeTimeSlot(activeCompany.id, slotId);
    } finally {
      setRemovingSlotId(null);
    }
  };

  const applyOpeningDays = async (rawDays: string[]) => {
    if (!activeCompany || !user) return;
    if (!isOnline) {
      setWorkdaysError(t('calendar.offlineNotice'));
      return;
    }
    const nextDays = normalizeOpeningDays(rawDays);
    setOptimisticOpeningDays(nextDays);
    setSavingWorkdays(true);
    setWorkdaysError(null);
    try {
      await updateCompanyScheduleConfig(activeCompany.id, { openingDays: nextDays });
    } catch (err) {
      setOptimisticOpeningDays(null);
      setWorkdaysError(
        err instanceof Error ? err.message : t('calendar.slotSaveError'),
      );
    } finally {
      setSavingWorkdays(false);
    }
  };

  const handleToggleWorkday = (day: string) => {
    void applyOpeningDays(toggleWorkingDayInList(effectiveOpeningDays, day));
  };

  const handleAcceptAppointment = async (apt: Appointment) => {
    if (!user) return;
    if (!isOnline) {
      setCalendarActionError(
        'Connexion internet requise pour confirmer ce rendez-vous. Le planning reste consultable hors ligne.',
      );
      return;
    }
    setAcceptingAptId(apt.id);
    setCalendarActionError(null);
    try {
      await updateAppointmentDecision(apt, user.uid, 'company', { status: 'confirmed' });
    } catch (err) {
      setCalendarActionError(
        err instanceof Error ? err.message : t('calendar.acceptError'),
      );
    } finally {
      setAcceptingAptId(null);
    }
  };

  const showOfflineBanner = shouldShowCachedOfflineBanner({
    isOnline,
    hasCachedData: Boolean(activeCompany) && (usingCachedData || appointments.length > 0 || slots.length > 0 || Boolean(cacheUpdatedAt)),
  });

  return (
    <Layout
      space="company"
      currentPath={currentPath}
      navigate={navigate}
      sectionTitle={`${t('calendar.title')} :`}
      headerBadge={
        isOnline
          ? { label: t('header.onlineActive'), tone: 'green' }
          : { label: t('header.offlineCache'), tone: 'amber' }
      }
      activeCompany={activeCompany}
      onBack={() => navigate('/company')}
    >
      {authReady && !user ? (
        <AuthGateBanner
          title={t('calendar.authTitle')}
          detail={t('calendar.authDetail')}
        />
      ) : loading ? (
        <QueryState loading />
      ) : !activeCompany ? (
        <QueryState
          empty
          emptyTitle={t('calendar.noCompanyTitle')}
          emptyDetail={t('calendar.noCompanyDetail')}
        />
      ) : (
        <div className="mx-auto max-w-[980px] overflow-hidden rounded-3xl border border-[#e1eae0] bg-card shadow-2xs">
          {/* Week Navigation Bar */}
          <div className="flex items-center justify-between border-b border-[#eef3eb] bg-card px-5 py-4">
            <button
              type="button"
              onClick={() => setWeekOffset((w) => w - 1)}
              aria-label="Semaine précédente"
              className="grid size-9 place-items-center rounded-full border border-[#e1eae0] bg-[#f8faf7] text-[#181b18] transition-colors hover:bg-[#edf9df]"
            >
              <ChevronLeft size={16} className="rtl:rotate-180" />
            </button>
            <p className="display text-sm font-extrabold text-[#181b18] sm:text-base">{weekLabel}</p>
            <button
              type="button"
              onClick={() => setWeekOffset((w) => w + 1)}
              aria-label="Semaine suivante"
              className="grid size-9 place-items-center rounded-full border border-[#e1eae0] bg-[#f8faf7] text-[#181b18] transition-colors hover:bg-[#edf9df]"
            >
              <ChevronRight size={16} className="rtl:rotate-180" />
            </button>
          </div>

          {/* 7-Day Selector */}
          <div className="grid grid-cols-7 border-b border-[#eef3eb] bg-[#f8faf7]">
            {weekDays.map((d) => {
              const isSelected = d.iso === selectedDayIso;
              const isDayWorking = isWorkingDay(d.iso, effectiveOpeningDays);
              const aptCount = appointments.filter(
                (a) => a.status !== 'cancelled' && (a.proposedDate ?? a.requestedDate) === d.iso,
              ).length;
              return (
                <button
                  key={d.iso}
                  type="button"
                  onClick={() => setSelectedDayIso(d.iso)}
                  className={`flex flex-col items-center border-b-2 py-3 text-center transition-colors ${
                    isSelected
                      ? 'border-[#1c1f1d] bg-white text-[#181b18]'
                      : isDayWorking
                        ? 'border-transparent text-[#5f6c60] hover:text-[#181b18]'
                        : 'border-transparent bg-[#f3f7f2]/70 text-[#8b968b] hover:text-[#5f6c60]'
                  }`}
                >
                  <span className="text-[10px] font-semibold uppercase">{d.shortDay}</span>
                  <span className="mt-0.5 font-mono text-sm font-bold tabular-nums">{d.dayNum}</span>
                  {!isDayWorking ? (
                    <span className="mt-1 text-[9px] font-semibold text-[#8b968b]">{t('calendar.closed')}</span>
                  ) : aptCount > 0 ? (
                    <span className="mt-1 size-1.5 rounded-full bg-[#2f6f1d]" />
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* Day Banner */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eef3eb] bg-white px-5 py-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-[#181b18] capitalize">
                {dateLabel(selectedDayIso, locale)} — {displayedDayAppointments.length} {t('calendar.aptShort')}
              </span>
              {isSelectedDayWorking ? (
                <span className="rounded-full bg-[#edf9df] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#2f6f1d] tabular-nums">
                  {freeSlotsCount} {t('calendar.freePlural')}
                </span>
              ) : (
                <span
                  data-testid="calendar-closed-day-badge"
                  className="rounded-full border border-border bg-muted px-2.5 py-0.5 text-[11px] font-bold text-[#5f6c60]"
                >
                  {t('calendar.nonWorkingDay')}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#5f6c60] tabular-nums">
                <Clock3 size={12} className="text-[#2f6f1d]" />
                {isSelectedDayWorking
                  ? `${activeCompany.openingTime || '08:00'}–${activeCompany.closingTime || '18:30'} · ${slotStepMinutes} ${t('modals.minutesUnit')}`
                  : t('calendar.closedNoSlot')}
              </span>
              <button
                type="button"
                onClick={() => setShowWorkdaysEditor((v) => !v)}
                data-testid="button-toggle-workdays-editor"
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold transition-colors ${
                  showWorkdaysEditor
                    ? 'border-[#1c1f1d] bg-[#1c1f1d] text-white'
                    : 'border-[#e1eae0] bg-[#f8faf7] text-[#181b18] hover:bg-[#edf9df]'
                }`}
              >
                <SlidersHorizontal size={12} />
                <span>{t('calendar.workdaysBtn')} ({effectiveOpeningDays.length}/7)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setExportFeedback(null);
                  setShowExportIcal(true);
                }}
                data-testid="button-open-ical-export"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#cbe8a6] bg-[#edf9df] px-3.5 py-1.5 text-[11px] font-bold text-[#2f6f1d] transition-colors hover:bg-[#dff4c4]"
              >
                <Download size={13} />
                <span>{t('calendar.exportIcal')}</span>
              </button>
            </div>
          </div>

          {activeStaff.length > 0 && (
            <div
              data-testid="calendar-staff-filter-bar"
              className="flex flex-wrap items-center gap-1.5 border-b border-[#eef3eb] bg-[#f8faf7] px-5 py-2.5 text-[11px]"
            >
              <span className="inline-flex items-center gap-1 pr-1 font-bold text-[#5f6c60]">
                <Users size={12} className="text-[#2f6f1d]" />
                <span>{t('calendar.consultantsLabel')}</span>
              </span>
              <button
                type="button"
                onClick={() => setSelectedStaffFilter('all')}
                data-testid="calendar-staff-filter-all"
                className={`rounded-full border px-3 py-1 font-bold transition-colors ${
                  selectedStaffFilter === 'all'
                    ? 'border-[#1c1f1d] bg-[#1c1f1d] text-white'
                    : 'border-[#e1eae0] bg-white text-[#181b18] hover:bg-[#edf9df]'
                }`}
              >
                {t('dashboard.filterAll')} ({activeStaff.length})
              </button>
              {activeStaff.map((member) => {
                const isActiveFilter = selectedStaffFilter === member.id;
                const memberCount = dayAppointments.filter(
                  (a) =>
                    a.staffId === member.id ||
                    (a.staffName ?? '').trim().toLowerCase() ===
                      member.displayName.trim().toLowerCase(),
                ).length;
                return (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => setSelectedStaffFilter(member.id)}
                    data-testid={`calendar-staff-filter-${member.id}`}
                    className={`rounded-full border px-3 py-1 font-semibold transition-colors ${
                      isActiveFilter
                        ? 'border-[#2f6f1d] bg-[#a3eb58] text-[#181b18] font-bold'
                        : 'border-[#e1eae0] bg-white text-[#5f6c60] hover:bg-[#edf9df] hover:text-[#181b18]'
                    }`}
                  >
                    {member.displayName}
                    {memberCount > 0 ? ` (${memberCount})` : ''}
                  </button>
                );
              })}
            </div>
          )}

          {showWorkdaysEditor && (
            <div
              data-testid="calendar-workdays-editor"
              className="border-b border-[#e1eae0] bg-[#f8faf7] px-5 py-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-[#181b18]">
                    {t('calendar.workdaysSubtitle')}
                  </p>
                  <p className="text-[11px] text-[#5f6c60]">
                    {t('calendar.workdaysRealtime')}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      void applyOpeningDays(['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'])
                    }
                    className="rounded-full border border-[#e1eae0] bg-white px-2.5 py-1 text-[10px] font-bold text-[#181b18] hover:bg-[#edf9df]"
                  >
                    {t('calendar.presetMonFri')}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void applyOpeningDays([
                        'Lundi',
                        'Mardi',
                        'Mercredi',
                        'Jeudi',
                        'Vendredi',
                        'Samedi',
                      ])
                    }
                    className="rounded-full border border-[#e1eae0] bg-white px-2.5 py-1 text-[10px] font-bold text-[#181b18] hover:bg-[#edf9df]"
                  >
                    {t('calendar.presetMonSat')}
                  </button>
                  <button
                    type="button"
                    onClick={() => void applyOpeningDays([...ORDERED_WEEKDAYS])}
                    className="rounded-full border border-[#e1eae0] bg-white px-2.5 py-1 text-[10px] font-bold text-[#181b18] hover:bg-[#edf9df]"
                  >
                    {t('calendar.preset7d')}
                  </button>
                  <span className="inline-flex items-center gap-1 pl-1 text-[11px] font-semibold text-[#2f6f1d]">
                    {savingWorkdays ? (
                      <>
                        <Loader2 size={12} className="animate-spin" />
                        <span>{t('calendar.syncing')}</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 size={12} />
                        <span>{t('calendar.realtimeActive')}</span>
                      </>
                    )}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {ORDERED_WEEKDAYS.map((day) => {
                  const active = effectiveOpeningDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => handleToggleWorkday(day)}
                      data-testid={`workday-chip-${day}`}
                      aria-pressed={active}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-colors ${
                        active
                          ? 'border-[#2f6f1d] bg-[#a3eb58] text-[#181b18] shadow-2xs'
                          : 'border-border bg-white text-[#5f6c60] hover:bg-muted'
                      }`}
                    >
                      {active && <Check size={12} />}
                      <span>{translateWeekday(day, language)}</span>
                    </button>
                  );
                })}
              </div>

              {workdaysError && (
                <p className="text-xs font-medium text-destructive">{workdaysError}</p>
              )}
            </div>
          )}

          {(!isOnline || showOfflineBanner) && (
            <div
              role="status"
              data-testid="calendar-offline-cache-banner"
              className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-amber-50 px-5 py-2.5 text-xs text-amber-950"
            >
              <span className="inline-flex items-center gap-2 font-medium">
                <WifiOff size={14} className="shrink-0 text-amber-700" aria-hidden="true" />
                <span>
                  {t('calendar.offlineNotice')}
                  {cacheUpdatedAt
                    ? ` (${formatCacheSyncLabel(cacheUpdatedAt, locale)})`
                    : ''}.
                </span>
              </span>
            </div>
          )}

          {calendarActionError && (
            <div className="border-b border-red-200 bg-red-50 px-5 py-2.5 text-xs font-medium text-destructive">
              {calendarActionError}
            </div>
          )}

          {exportFeedback && (
            <div
              role="status"
              data-testid="ical-export-feedback"
              className="flex items-center justify-between gap-3 border-b border-[#cbe8a6] bg-[#edf9df] px-5 py-2.5 text-xs text-[#181b18]"
            >
              <span className="inline-flex items-center gap-1.5 font-medium">
                <CheckCircle2 size={14} className="shrink-0 text-[#2f6f1d]" />
                {exportFeedback}
              </span>
              <button
                type="button"
                onClick={() => setExportFeedback(null)}
                aria-label={t('header.close')}
                className="rounded p-0.5 text-[#2f6f1d] hover:bg-[#dff4c4]"
              >
                <X size={13} />
              </button>
            </div>
          )}

          {/* Dynamic Slot Timeline (spaced by company averageDuration, free by default on working days) */}
          <div className="divide-y divide-[#eef3eb] px-4 py-2 sm:px-6" data-testid="calendar-slot-timeline">
            {!isSelectedDayWorking && (
              <div
                data-testid="calendar-non-working-day"
                className="my-4 rounded-2xl border border-[#e1eae0] bg-[#f8faf7] p-6 text-center"
              >
                <div className="mx-auto grid size-11 place-items-center rounded-full border border-[#e1eae0] bg-white text-[#5f6c60]">
                  <Lock size={18} />
                </div>
                <h3 className="mt-3 display text-base font-bold text-[#181b18]">
                  {selectedDayWeekday
                    ? `${translateWeekday(selectedDayWeekday, language)} : ${t('calendar.nonWorkingDay')}`
                    : t('calendar.nonWorkingDay')}
                </h3>
                <p className="mt-1 text-xs text-[#5f6c60]">
                  {effectiveOpeningDays.length > 0
                    ? `${t('calendar.closedNoSlot')} (${effectiveOpeningDays.map((d) => translateWeekday(d, language)).join(', ')})`
                    : t('calendar.closedNoSlot')}
                </p>
                <button
                  type="button"
                  onClick={() => setShowWorkdaysEditor(true)}
                  data-testid="button-open-workdays-from-closed"
                  className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#cbe8a6] bg-[#edf9df] px-4 py-2 text-xs font-bold text-[#2f6f1d] transition-colors hover:bg-[#dff4c4]"
                >
                  <span>{t('calendar.editWorkdays')}</span>
                </button>
              </div>
            )}
            {outOfRangeAppointments.length > 0 && (
              <div className="space-y-1.5 py-2.5">
                <p className="text-[11px] font-bold text-[#2f6f1d]">
                  {formatTpl(t('calendar.outOfRangeNotice'), {
                    open: activeCompany.openingTime || '08:00',
                    close: activeCompany.closingTime || '18:30',
                  })}
                </p>
                {outOfRangeAppointments.map((apt) => {
                  const isAccepted = apt.status === 'confirmed' || apt.status === 'completed';
                  const duration = apt.estimatedDurationMinutes ?? activeCompany.averageDuration;
                  return (
                    <div
                      key={apt.id}
                      data-testid={`calendar-apt-card-${apt.id}`}
                      className={`flex min-w-0 w-full items-center gap-2 overflow-hidden rounded-2xl pe-2.5 text-[#181b18] shadow-2xs transition-colors ${
                        isAccepted
                          ? 'bg-[#a3eb58] hover:bg-[#93df46]'
                          : 'border border-amber-300 bg-amber-50/90 hover:bg-amber-100/80'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => navigate(`/appointments/${apt.id}`)}
                        className="flex min-w-0 flex-1 flex-col justify-center px-3.5 py-2.5 text-start"
                      >
                        <p className="truncate text-xs font-bold sm:text-sm">
                          {timeLabel(apt.proposedTime ?? apt.requestedTime)} –{' '}
                          {apt.serviceName ?? apt.reason}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-[#181b18]/80">
                          {apt.staffName
                            ? `${t('calendar.staffLabel')} ${apt.staffName}`
                            : t('calendar.toAssign')}{' '}
                          · {duration} {t('modals.minutesUnit')} · {apt.clientName}
                        </p>
                      </button>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {!isAccepted && <StatusBadge status={apt.status} />}
                        {!isAccepted && (
                          <button
                            type="button"
                            onClick={() => void handleAcceptAppointment(apt)}
                            disabled={acceptingAptId === apt.id}
                            data-testid={`button-calendar-accept-${apt.id}`}
                            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#a3eb58] px-2.5 py-1 text-[11px] font-bold text-[#181b18] hover:bg-[#93df46] disabled:opacity-55"
                          >
                            {acceptingAptId === apt.id ? (
                              <Loader2 size={11} className="animate-spin" />
                            ) : (
                              <Check size={11} />
                            )}
                            <span>{t('dashboard.accept')}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setProposalTarget(apt)}
                          title={t('dashboard.edit')}
                          aria-label={`${t('dashboard.edit')} · ${apt.clientName}`}
                          className="grid size-8 shrink-0 place-items-center rounded-xl bg-[#181b18]/10 text-[#181b18] transition-colors hover:bg-[#181b18]/20"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleQuickExportAppointment(apt)}
                          title={`${t('calendar.exportIcal')} (.ics)`}
                          aria-label={`${t('calendar.exportIcal')} · ${apt.clientName}`}
                          className="grid size-8 shrink-0 place-items-center rounded-xl bg-[#181b18]/10 text-[#181b18] transition-colors hover:bg-[#181b18]/20"
                        >
                          <AppCalendarIcon size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            {calendarSlotTimes.map((slotTime) => {
              const rowStart = timeStringToMinutes(slotTime);
              const rowEnd = rowStart + Math.max(15, slotStepMinutes);
              const slotEndTime = minutesToTimeString(rowEnd);

              const { startingHere, continuingHere } = getAppointmentsForCalendarRow(
                slotTime,
                slotStepMinutes,
                displayedDayAppointments,
                activeCompany.averageDuration,
              );

              const capacity = getFreeStaffForCalendarRow({
                activeStaff: relevantStaffForFilter,
                slotTime,
                stepMinutes: slotStepMinutes,
                dayAppointments: displayedDayAppointments,
                fallbackDurationMinutes: activeCompany.averageDuration,
              });

              const manualCustomSlot = daySlots.find(
                (s) =>
                  !isAppointmentSlotId(s.id) &&
                  doesSlotOverlapTimeRange(s.startTime, s.endTime, rowStart, rowEnd),
              );
              const isManuallyBlocked = manualCustomSlot
                ? isBlockedSlotLabel(manualCustomSlot.label)
                : false;

              const hasDisplayedEvents =
                startingHere.length > 0 || continuingHere.length > 0;
              const showFreeRow = !isManuallyBlocked && capacity.remainingCapacity > 0;

              return (
                <div
                  key={slotTime}
                  data-testid={`calendar-row-${slotTime}`}
                  className="grid min-h-13 grid-cols-[56px_minmax(0,1fr)] sm:grid-cols-[62px_minmax(0,1fr)] items-stretch gap-2.5 sm:gap-3 py-1.5"
                >
                  <span className="pt-2 font-mono text-xs font-semibold text-[#5f6c60] tabular-nums">
                    {slotTime}
                  </span>

                  <div className="flex min-w-0 flex-col justify-center gap-1.5">
                    {startingHere.map((apt) => {
                      const isAccepted =
                        apt.status === 'confirmed' || apt.status === 'completed';
                      const duration =
                        apt.estimatedDurationMinutes ?? activeCompany.averageDuration;
                      return (
                        <div
                          key={apt.id}
                          data-testid={`calendar-apt-card-${apt.id}`}
                          className={`flex min-w-0 w-full items-center gap-2 overflow-hidden rounded-2xl pe-2.5 text-[#181b18] shadow-2xs transition-colors ${
                            isAccepted
                              ? 'bg-[#a3eb58] hover:bg-[#93df46]'
                              : 'border border-amber-300 bg-amber-50/90 hover:bg-amber-100/80'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => navigate(`/appointments/${apt.id}`)}
                            className="flex min-w-0 flex-1 flex-col justify-center px-3.5 py-2.5 text-start"
                          >
                            <p className="truncate text-xs font-bold sm:text-sm">
                              {timeLabel(apt.proposedTime ?? apt.requestedTime)} –{' '}
                              {apt.serviceName ?? apt.reason}
                            </p>
                            <p className="mt-0.5 truncate text-[11px] text-[#181b18]/80">
                              {apt.staffName
                                ? `${t('calendar.staffLabel')} ${apt.staffName}`
                                : t('calendar.toAssign')}{' '}
                              · {duration} {t('modals.minutesUnit')} · {apt.clientName}
                            </p>
                          </button>
                          <div className="flex shrink-0 items-center gap-1.5">
                            {!isAccepted && <StatusBadge status={apt.status} />}
                            {!isAccepted && (
                              <button
                                type="button"
                                onClick={() => void handleAcceptAppointment(apt)}
                                disabled={acceptingAptId === apt.id}
                                data-testid={`button-calendar-accept-${apt.id}`}
                                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#a3eb58] px-2.5 py-1 text-[11px] font-bold text-[#181b18] hover:bg-[#93df46] disabled:opacity-55"
                              >
                                {acceptingAptId === apt.id ? (
                                  <Loader2 size={11} className="animate-spin" />
                                ) : (
                                  <Check size={11} />
                                )}
                                <span>{t('dashboard.accept')}</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setProposalTarget(apt)}
                              title={t('dashboard.edit')}
                              aria-label={`${t('dashboard.edit')} · ${apt.clientName}`}
                              data-testid={`button-calendar-edit-apt-${apt.id}`}
                              className="grid size-8 shrink-0 place-items-center rounded-xl bg-[#181b18]/10 text-[#181b18] transition-colors hover:bg-[#181b18]/20"
                            >
                              <Pencil size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleQuickExportAppointment(apt)}
                              title={`${t('calendar.exportIcal')} (.ics)`}
                              aria-label={`${t('calendar.exportIcal')} · ${apt.clientName}`}
                              data-testid={`button-export-apt-ics-${apt.id}`}
                              className="grid size-8 shrink-0 place-items-center rounded-xl bg-[#181b18]/10 text-[#181b18] transition-colors hover:bg-[#181b18]/20"
                            >
                              <AppCalendarIcon size={14} />
                            </button>
                          </div>
                        </div>
                      );
                    })}

                    {continuingHere.map((cont) => (
                      <div
                        key={`cont-${cont.appointment.id}`}
                        className="flex min-w-0 items-center justify-between gap-2 rounded-xl border border-[#cbe8a6] bg-[#edf9df]/70 px-3.5 py-2 text-[11px] font-semibold text-[#2f6f1d]"
                      >
                        <span className="truncate">
                          {t('calendar.inProgress')} {cont.appointment.clientName}
                          {cont.appointment.staffName
                            ? ` · ${cont.appointment.staffName}`
                            : ''}{' '}
                          ({t('calendar.until')} {cont.endTime})
                        </span>
                      </div>
                    ))}

                    {manualCustomSlot && (
                      <div
                        className={`flex min-w-0 items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-[11px] font-medium ${
                          isManuallyBlocked
                            ? 'border-border bg-muted/70 text-[#181b18]'
                            : 'border-dashed border-[#b6df85] bg-[#edf9df]/60 text-[#2f6f1d]'
                        }`}
                      >
                        <span className="inline-flex min-w-0 items-center gap-1.5 truncate">
                          {isManuallyBlocked && (
                            <Lock size={12} className="shrink-0 text-[#5f6c60]" />
                          )}
                          <span className="truncate">
                            {`${isManuallyBlocked ? t('calendar.unavailable') : t('calendar.organized')} (${manualCustomSlot.startTime}–${manualCustomSlot.endTime}) · ${manualCustomSlot.label}`}
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleRemoveSlot(manualCustomSlot.id)}
                          disabled={removingSlotId === manualCustomSlot.id}
                          title={t('calendar.releaseBtn')}
                          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/80 px-2.5 py-1 text-[10px] font-bold text-[#181b18] transition-colors hover:bg-white disabled:opacity-50"
                        >
                          {removingSlotId === manualCustomSlot.id ? (
                            <Loader2 size={11} className="animate-spin" />
                          ) : (
                            <Trash2 size={11} />
                          )}
                          <span>{t('calendar.releaseBtn')}</span>
                        </button>
                      </div>
                    )}

                    {showFreeRow && !manualCustomSlot && (
                      <div className="flex min-w-0 w-full items-center justify-between gap-2 rounded-xl border border-dashed border-[#cbe8a6] bg-[#f8fbf6] px-3 py-1.5 text-[11px]">
                        <span className="inline-flex min-w-0 items-center gap-2 font-semibold text-[#2f6f1d]">
                          <span className="size-1.5 shrink-0 rounded-full bg-[#a3eb58] ring-1 ring-[#2f6f1d]/40" />
                          <span className="shrink-0">{t('calendar.free')}</span>
                          {hasDisplayedEvents && capacity.freeStaff.length > 0 ? (
                            <span className="truncate font-normal text-[#2f6f1d]">
                              · {capacity.freeStaff.map((s) => s.displayName).join(', ')} {t('calendar.availShort')}
                            </span>
                          ) : (
                            <span className="font-mono text-[10px] font-normal text-[#5f6c60] tabular-nums">
                              {slotTime}–{slotEndTime}
                            </span>
                          )}
                        </span>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setBookingPreset({
                                date: selectedDayIso,
                                time: slotTime,
                                staffId: capacity.freeStaff[0]?.id ?? '',
                              })
                            }
                            data-testid={`calendar-book-slot-${slotTime}`}
                            className="inline-flex items-center gap-1 rounded-full border border-[#cbe8a6] bg-[#edf9df] px-2.5 py-1 text-[10px] font-bold text-[#2f6f1d] transition-colors hover:bg-[#dff4c4]"
                          >
                            <Plus size={10} />
                            <span>{t('calendar.aptShort')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openSlotOrganizer(slotTime)}
                            data-testid={`calendar-free-slot-${slotTime}`}
                            className="rounded-full px-2 py-1 text-[10px] font-semibold text-[#5f6c60] transition-colors hover:bg-white hover:text-[#181b18]"
                          >
                            {t('calendar.organizeOrBlock')}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bottom + Organiser un créneau Button (uniquement les jours de travail) */}
          {isSelectedDayWorking && (
            <div className="border-t border-[#eef3eb] bg-card p-5">
              <button
                type="button"
                onClick={() => openSlotOrganizer(calendarSlotTimes[0] ?? '08:00')}
                data-testid="button-calendar-add-slot"
                className="flex w-full items-center justify-center gap-2 rounded-full border border-[#cbe8a6] bg-[#edf9df] py-3 text-sm font-bold text-[#2f6f1d] transition-colors hover:bg-[#dff4c4]"
              >
                <Plus size={16} />
                <span>{t('calendar.addBlock')}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {showAddSlot && activeCompany && user && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-5 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl animate-rise">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#2f6f1d]">{t('calendar.addModalBadge')}</p>
                <h2 className="mt-1 display text-lg font-bold text-foreground">
                  {t('calendar.addModalTitle')}
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {t('calendar.addModalSub')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddSlot(false)}
                className="rounded-lg p-1 text-muted-foreground hover:bg-muted"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setSlotMode('block');
                  setSlotForm((prev) => ({ ...prev, label: t('calendar.unavailable') }));
                }}
                className={`rounded-full border px-3 py-1.5 text-xs font-bold transition-colors ${
                  slotMode === 'block'
                    ? 'border-[#1c1f1d] bg-[#1c1f1d] text-white'
                    : 'border-border bg-background text-foreground hover:bg-muted'
                }`}
              >
                {t('calendar.unavailable')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSlotMode('note');
                  setSlotForm((prev) => ({ ...prev, label: t('calendar.organized') }));
                }}
                className={`rounded-full border px-3 py-1.5 text-xs font-bold transition-colors ${
                  slotMode === 'note'
                    ? 'border-[#1c1f1d] bg-[#1c1f1d] text-white'
                    : 'border-border bg-background text-foreground hover:bg-muted'
                }`}
              >
                {t('calendar.organized')}
              </button>
            </div>

            <form onSubmit={handleCreateSlot} className="mt-4 space-y-4">
              <label className="block text-xs font-bold text-foreground">
                {t('calendar.targetDateLabel')}
                <input
                  type="date"
                  required
                  value={slotForm.date}
                  onChange={(e) => setSlotForm({ ...slotForm, date: e.target.value })}
                  className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 font-mono text-sm outline-none focus:border-[#2f6f1d]"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs font-bold text-foreground">
                  {t('calendar.startLabel')}
                  <input
                    type="time"
                    required
                    value={slotForm.startTime}
                    onChange={(e) => setSlotForm({ ...slotForm, startTime: e.target.value })}
                    className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 font-mono text-sm outline-none focus:border-[#2f6f1d]"
                  />
                </label>
                <label className="block text-xs font-bold text-foreground">
                  {t('calendar.endLabel')}
                  <input
                    type="time"
                    required
                    value={slotForm.endTime}
                    onChange={(e) => setSlotForm({ ...slotForm, endTime: e.target.value })}
                    className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 font-mono text-sm outline-none focus:border-[#2f6f1d]"
                  />
                </label>
              </div>
              <label className="block text-xs font-bold text-foreground">
                {t('calendar.labelField')}
                <input
                  type="text"
                  required
                  value={slotForm.label}
                  placeholder={t('calendar.labelPlaceholder')}
                  onChange={(e) => setSlotForm({ ...slotForm, label: e.target.value })}
                  className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-[#2f6f1d]"
                />
              </label>
              <button
                type="submit"
                disabled={savingSlot}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#a3eb58] px-4 py-2.5 text-sm font-bold text-[#181b18] hover:bg-[#93df46] disabled:opacity-55"
              >
                {savingSlot && <Loader2 size={15} className="animate-spin" />}
                <span>{t('calendar.saveSlotBtn')}</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {showExportIcal && activeCompany && user && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-5 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ical-export-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl animate-rise">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#2f6f1d]">{t('calendar.exportIcal')}</p>
                <h2 id="ical-export-title" className="mt-1 display text-lg font-bold text-foreground">
                  {t('calendar.exportTitle')}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowExportIcal(false)}
                aria-label={t('header.close')}
                className="rounded-lg p-1 text-muted-foreground hover:bg-muted"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <p className="text-xs font-bold text-foreground">{t('calendar.exportSub')}</p>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'day', label: dateLabel(selectedDayIso, locale) },
                      { id: 'week', label: `${t('calendar.weekPrefix')}${getIsoWeekNumber(weekDays[0]?.dateObj ?? new Date())}` },
                      { id: 'all', label: t('dashboard.filterAll') },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setExportScope(opt.id)}
                      data-testid={`button-ical-scope-${opt.id}`}
                      className={`truncate rounded-full border px-2.5 py-2 text-xs font-bold transition-colors ${
                        exportScope === opt.id
                          ? 'border-[#1c1f1d] bg-[#1c1f1d] text-white'
                          : 'border-border bg-background text-foreground hover:bg-muted'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background px-3.5 py-2.5 text-xs font-medium text-foreground">
                <span>{t('dashboard.filterConfirmed')}</span>
                <input
                  type="checkbox"
                  checked={exportConfirmedOnly}
                  onChange={(e) => setExportConfirmedOnly(e.target.checked)}
                  data-testid="checkbox-ical-confirmed-only"
                  className="size-4 accent-[#1c1f1d]"
                />
              </label>

              <div className="rounded-xl border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
                <p className="font-mono font-bold text-foreground">
                  {exportCandidates.length === 0
                    ? t('calendar.exportNoData')
                    : formatTpl(t('calendar.exportCountNote'), { count: exportCandidates.length })}
                </p>
                <p className="mt-1 leading-relaxed">
                  {t('calendar.openIcal')}
                </p>
              </div>

              <button
                type="button"
                onClick={handleExportIcal}
                disabled={exportCandidates.length === 0}
                data-testid="button-confirm-ical-export"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#a3eb58] px-4 py-2.5 text-sm font-bold text-[#181b18] transition-colors hover:bg-[#93df46] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Download size={15} />
                <span>{t('calendar.downloadIcs')}</span>
              </button>
            </div>
          </div>
        </div>
      )}
      {bookingPreset && activeCompany && user && (
        <RequestModal
          company={activeCompany}
          actorUid={user.uid}
          defaultProfile={profile}
          initialDate={bookingPreset.date}
          initialTime={bookingPreset.time}
          initialStaffId={bookingPreset.staffId}
          onClose={() => setBookingPreset(null)}
          onCreated={() => setBookingPreset(null)}
        />
      )}

      {proposalTarget && user && (
        <ProposalModal
          appointment={proposalTarget}
          actorUid={user.uid}
          staffList={activeStaff}
          onClose={() => setProposalTarget(null)}
          onDone={() => setProposalTarget(null)}
        />
      )}
    </Layout>
  );
}
