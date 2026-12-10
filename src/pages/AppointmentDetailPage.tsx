import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  BellRing,
  Briefcase,
  Check,
  CheckCheck,
  Clock3,
  Download,
  FileText,
  History,
  Loader2,
  MapPin,
  Phone,
  Sparkles,
  UserCheck,
  XCircle,
} from 'lucide-react';
import {
  AppCalendarIcon,
  AppEnvelopeIcon,
  AppUserSettingsIcon,
} from '../components/AppIcons.tsx';
import type { Appointment, AppointmentEvent, Company } from '../types.ts';
import { dateLabel, downloadAppointmentIcs, formatMoney, timeLabel } from '../lib/api.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useAppPreferences } from '../context/AppPreferencesContext.tsx';
import { getCurrencyForCountry, translateActorRole, translateUrgency } from '../lib/i18n.ts';
import {
  setClientAppointmentReminder30m,
  subscribeAppointmentById,
  subscribeAppointmentEvents,
  subscribeCompanies,
  updateAppointmentDecision,
} from '../lib/firestoreStore.ts';
import { findCachedAppointmentById } from '../lib/planningCache.ts';
import { AuthGateBanner } from '../components/AuthGateBanner.tsx';
import { AvatarMedia } from '../components/AvatarMedia.tsx';
import { CompanyLocationMap } from '../components/CompanyLocationMap.tsx';
import { Layout } from '../components/Layout.tsx';
import { QueryState } from '../components/QueryState.tsx';
import { StatusBadge } from '../components/StatusBadge.tsx';

export function AppointmentDetailPage({
  appointmentId,
  currentPath,
  navigate,
}: {
  appointmentId: string;
  currentPath: string;
  navigate: (path: string) => void;
}) {
  const { user, authReady } = useAuth();
  const { locale, defaultCurrency, language, t } = useAppPreferences();
  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [events, setEvents] = useState<AppointmentEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    const unsub = subscribeCompanies(setCompanies);
    return unsub;
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setLoading(false);
      return;
    }

    const cachedMatch = findCachedAppointmentById(appointmentId, user.uid);
    if (cachedMatch) {
      setAppointment(cachedMatch.appointment);
      setLoading(false);
    } else {
      setLoading(true);
    }
    setError(null);
    const unsubApt = subscribeAppointmentById(
      appointmentId,
      (data) => {
        if (data || !cachedMatch) {
          setAppointment(data);
        }
        setLoading(false);
      },
      (err) => {
        if (!cachedMatch) {
          setError(err.message);
        }
        setLoading(false);
      },
    );
    const unsubEvents = subscribeAppointmentEvents(
      appointmentId,
      (list) => setEvents(list),
      () => setEvents([]),
    );

    return () => {
      unsubApt();
      unsubEvents();
    };
  }, [appointmentId, authReady, user]);

  const isOwner = Boolean(user && appointment && appointment.companyOwnerId === user.uid);
  const isClient = Boolean(user && appointment && appointment.clientUid === user.uid);
  const space = isOwner && !isClient ? 'company' : 'client';
  const appointmentCompany = appointment
    ? companies.find((c) => c.id === appointment.companyId) ?? null
    : null;
  const companyCurrency = getCurrencyForCountry(
    appointmentCompany?.country,
    defaultCurrency || 'EUR',
  );

  const handleAcceptProposal = async () => {
    if (!appointment || !user) return;
    setUpdating(true);
    setActionError(null);
    try {
      await updateAppointmentDecision(appointment, user.uid, 'client', {
        status: 'confirmed',
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : t('aptDetail.decisionError'));
    } finally {
      setUpdating(false);
    }
  };

  const handleCompanyDecision = async (status: 'confirmed' | 'completed') => {
    if (!appointment || !user) return;
    setUpdating(true);
    setActionError(null);
    try {
      await updateAppointmentDecision(appointment, user.uid, 'company', { status });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : t('aptDetail.decisionError'));
    } finally {
      setUpdating(false);
    }
  };

  const handleCancel = async () => {
    if (!appointment || !user) return;
    setUpdating(true);
    setActionError(null);
    try {
      await updateAppointmentDecision(
        appointment,
        user.uid,
        isOwner ? 'company' : 'client',
        { status: 'cancelled' },
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : t('aptDetail.decisionError'));
    } finally {
      setUpdating(false);
    }
  };

  const getRoleLabel = (role: AppointmentEvent['actorRole']): string =>
    role === 'system' ? 'RDV Pro' : translateActorRole(role, language);

  return (
    <Layout space={space} currentPath={currentPath} navigate={navigate}>
      <button
        type="button"
        onClick={() => navigate(space === 'company' ? '/company' : '/client')}
        data-testid="button-back"
        className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft size={16} className="rtl:rotate-180" aria-hidden="true" />
        <span>{t('header.back')}</span>
      </button>

      {authReady && !user ? (
        <AuthGateBanner
          title={t('aptDetail.authTitle')}
          detail={t('aptDetail.authDetail')}
        />
      ) : loading ? (
        <QueryState loading />
      ) : error || !appointment ? (
        <QueryState error={error ?? t('aptDetail.notFound')} />
      ) : (
        <div className="mx-auto max-w-4xl space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 rounded-3xl border border-[#e1eae0] bg-card p-6 shadow-2xs">
            <div className="flex items-start gap-3.5 min-w-0">
              <AvatarMedia
                src={appointmentCompany?.logoUrl}
                alt={appointment.companyName}
                kind="company"
                sizeClass="size-14"
                roundedClass="rounded-2xl"
                iconSize={24}
              />
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#2f6f1d]">
                  {t('aptDetail.casePrefix')} <span className="font-mono">{appointment.id}</span>
                </p>
                <h1 className="mt-0.5 display text-2xl font-extrabold text-[#181b18] sm:text-3xl">
                  {appointment.companyName}
                </h1>
                <p className="mt-1 text-sm text-[#5f6c60]">
                  {t('clientHome.priorityLabel')} : {translateUrgency(appointment.urgency, language)}
                  {appointment.estimatedDurationMinutes
                    ? ` · ${appointment.estimatedDurationMinutes} min`
                    : ''}
                </p>
              </div>
            </div>
            <StatusBadge status={appointment.status} />
          </div>

          <div className="grid gap-6 md:grid-cols-[1fr_330px]">
            <div className="space-y-6">
              <div className="rounded-3xl border border-[#e1eae0] bg-card p-6 shadow-2xs">
                <div className="grid gap-6 sm:grid-cols-2">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#5f6c60]">
                      <AppUserSettingsIcon size={14} className="text-[#181b18]" aria-hidden={true} />
                      <span>{translateActorRole('client', language)}</span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2.5">
                      <AvatarMedia
                        src={appointment.clientPhotoUrl}
                        alt={appointment.clientName}
                        kind="user"
                        sizeClass="size-9"
                        roundedClass="rounded-full"
                        iconSize={15}
                      />
                      <p className="text-sm font-semibold text-[#181b18]">
                        {appointment.clientName} · {appointment.clientProfession}
                      </p>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#5f6c60]">
                      <Briefcase size={14} aria-hidden="true" />
                      <span>{t('aptDetail.serviceAndPrice')}</span>
                    </div>
                    <p className="mt-1.5 text-sm font-semibold text-[#181b18]">
                      {appointment.serviceName || t('aptDetail.generalService')}
                      {appointment.priceAmount !== null && appointment.priceAmount !== undefined
                        ? ` · ${formatMoney(appointment.priceAmount, companyCurrency, locale)}`
                        : ''}
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#5f6c60]">
                      <AppCalendarIcon size={14} className="text-[#181b18]" aria-hidden={true} />
                      <span>{t('aptDetail.requestedDate')}</span>
                    </div>
                    <p className="mt-1.5 font-mono text-sm font-semibold text-[#181b18] tabular-nums">
                      {dateLabel(appointment.requestedDate, locale)}
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#5f6c60]">
                      <Clock3 size={14} aria-hidden="true" />
                      <span>{t('aptDetail.requestedTime')}</span>
                    </div>
                    <p className="mt-1.5 font-mono text-sm font-semibold text-[#181b18] tabular-nums">
                      {timeLabel(appointment.requestedTime)}
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#5f6c60]">
                      <AppEnvelopeIcon size={14} className="text-[#181b18]" aria-hidden={true} />
                      <span>Email</span>
                    </div>
                    <p className="mt-1.5 text-sm font-semibold text-[#181b18]">
                      {appointment.clientEmail}
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#5f6c60]">
                      <Phone size={14} aria-hidden="true" />
                      <span>{t('aptDetail.phone')}</span>
                    </div>
                    <p className="mt-1.5 font-mono text-sm font-semibold text-[#181b18] tabular-nums">
                      {appointment.clientPhone}
                    </p>
                  </div>

                  {appointment.staffName && (
                    <div className="sm:col-span-2">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#5f6c60]">
                        <UserCheck size={14} aria-hidden="true" />
                        <span>{t('aptDetail.assignedStaff')}</span>
                      </div>
                      <p className="mt-1.5 text-sm font-semibold text-[#181b18]">
                        {appointment.staffName}
                      </p>
                    </div>
                  )}

                  <div className="sm:col-span-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#5f6c60]">
                      <FileText size={14} aria-hidden="true" />
                      <span>{t('aptDetail.detailedReason')}</span>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#181b18]">
                      {appointment.reason}
                    </p>
                  </div>
                </div>

                {appointment.proposedDate && (
                  <div className="mt-6 rounded-2xl border border-[#cbe8a6] bg-[#edf9df] p-4">
                    <p className="text-xs font-bold text-[#2f6f1d]">
                      {t('aptDetail.proposedSlotBanner')}
                    </p>
                    <p className="mt-1.5 font-mono text-lg font-bold text-[#181b18] tabular-nums">
                      {dateLabel(appointment.proposedDate, locale)} · {timeLabel(appointment.proposedTime)}
                    </p>
                  </div>
                )}
              </div>

              {/* Company Geolocation & Directions Card */}
              <div
                className="rounded-3xl border border-[#e1eae0] bg-card p-6 shadow-2xs"
                data-testid="appointment-company-geolocation"
              >
                <div className="mb-3 flex items-center gap-2.5 border-b border-[#eef3eb] pb-3.5">
                  <span className="grid size-8 place-items-center rounded-full bg-[#edf9df] text-[#2f6f1d]">
                    <MapPin size={16} aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="display text-base font-bold text-[#181b18]">
                      {t('gps.companyLocationSection')}
                    </h2>
                    <p className="text-xs text-[#5f6c60]">
                      {t('aptDetail.locationDesc')}
                    </p>
                  </div>
                </div>
                <CompanyLocationMap
                  company={appointmentCompany}
                  showGrounding
                  heightClass="h-52"
                />
              </div>

              {/* Immutable Audit Trail */}
              <div className="rounded-3xl border border-[#e1eae0] bg-card p-6 shadow-2xs">
                <div className="flex items-center gap-2.5 border-b border-[#eef3eb] pb-4">
                  <History size={17} className="text-[#2f6f1d]" aria-hidden="true" />
                  <div>
                    <h2 className="display text-base font-bold text-[#181b18]">
                      {t('aptDetail.historyTitle')}
                    </h2>
                    <p className="text-xs text-[#5f6c60]">
                      {t('aptDetail.historySubtitle')}
                    </p>
                  </div>
                </div>

                {events.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#5f6c60]">
                    {t('aptDetail.historyEmpty')}
                  </p>
                ) : (
                  <ol className="mt-4 divide-y divide-[#eef3eb]">
                    {events.map((evt) => (
                      <li key={evt.id} className="py-3 first:pt-0 last:pb-0">
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-sm font-semibold text-[#181b18]">
                            {evt.action}
                          </span>
                          <span className="font-mono text-[11px] font-medium text-[#5f6c60]">
                            {getRoleLabel(evt.actorRole)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#5f6c60]">
                          {evt.detail}
                        </p>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>

            <div className="space-y-5">
              <div className="rounded-3xl border border-[#e1eae0] bg-card p-5 shadow-2xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[#181b18]">
                    <span className="grid size-7 place-items-center rounded-full bg-[#a3eb58] text-[#181b18]">
                      <Sparkles size={14} aria-hidden="true" />
                    </span>
                    <h2 className="display text-base font-bold text-[#181b18]">
                      {translateActorRole('ai', language)}
                    </h2>
                  </div>
                  {appointment.aiConfidence !== null && appointment.aiConfidence !== undefined && (
                    <span className="rounded-full bg-[#edf9df] px-2 py-0.5 font-mono text-xs font-bold text-[#2f6f1d] tabular-nums">
                      {Math.round(appointment.aiConfidence * 100)} %
                    </span>
                  )}
                </div>

                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  {appointment.aiSummary
                    ? appointment.aiSummary
                    : appointment.status === 'pending'
                      ? t('aptDetail.statusPending')
                      : appointment.status === 'confirmed'
                        ? t('aptDetail.statusConfirmed')
                        : appointment.status === 'proposed'
                          ? t('aptDetail.statusProposed')
                          : appointment.status === 'completed'
                            ? t('aptDetail.statusCompleted')
                            : t('aptDetail.statusCancelled')}
                </p>

                {appointment.aiReason && (
                  <div className="mt-4 rounded-lg border border-border bg-background p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      {t('aptDetail.aiRationale')}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-foreground">
                      {appointment.aiReason}
                    </p>
                  </div>
                )}

                {appointment.suggestedReply && (
                  <div className="mt-3 rounded-lg border border-[#cbe8a6] bg-[#edf9df] p-3">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-[#2f6f1d]">
                      {t('aptDetail.recommendedReply')}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-foreground">
                      {appointment.suggestedReply}
                    </p>
                  </div>
                )}

                {actionError && (
                  <p className="mt-3 text-xs font-medium text-destructive">{actionError}</p>
                )}

                <div className="mt-5 space-y-2.5">
                  {isClient && appointment.status === 'proposed' && (
                    <button
                      type="button"
                      onClick={() => void handleAcceptProposal()}
                      disabled={updating}
                      data-testid="button-accept-proposal"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#a3eb58] px-4 py-2.5 text-sm font-bold text-[#181b18] transition-colors hover:bg-[#93df46] disabled:opacity-55"
                    >
                      {updating ? (
                        <Loader2 size={15} className="animate-spin" />
                      ) : (
                        <Check size={15} />
                      )}
                      <span>{t('aptDetail.acceptSlot')}</span>
                    </button>
                  )}

                  {isOwner &&
                    (appointment.status === 'pending' || appointment.status === 'proposed') && (
                      <button
                        type="button"
                        onClick={() => void handleCompanyDecision('confirmed')}
                        disabled={updating}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1c1f1d] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2c312e] disabled:opacity-55"
                      >
                        {updating ? (
                          <Loader2 size={15} className="animate-spin" />
                        ) : (
                          <Check size={15} />
                        )}
                        <span>{t('aptDetail.confirmApt')}</span>
                      </button>
                    )}

                  {isOwner && appointment.status === 'confirmed' && (
                    <button
                      type="button"
                      onClick={() => void handleCompanyDecision('completed')}
                      disabled={updating}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#a3eb58] px-4 py-2.5 text-sm font-bold text-[#181b18] transition-colors hover:bg-[#93df46] disabled:opacity-55"
                    >
                      <CheckCheck size={15} aria-hidden="true" />
                      <span>{t('aptDetail.markCompleted')}</span>
                    </button>
                  )}

                  {isClient &&
                    user &&
                    appointment.status !== 'cancelled' &&
                    appointment.status !== 'completed' && (
                      <button
                        type="button"
                        disabled={updating || Boolean(appointment.clientReminder30mSentAt)}
                        onClick={async () => {
                          setUpdating(true);
                          setActionError(null);
                          try {
                            await setClientAppointmentReminder30m(
                              appointment,
                              user.uid,
                              !appointment.clientReminder30mEnabled,
                            );
                          } catch (err) {
                            setActionError(
                              err instanceof Error ? err.message : t('aptDetail.decisionError'),
                            );
                          } finally {
                            setUpdating(false);
                          }
                        }}
                        data-testid="button-detail-client-reminder-30m"
                        className={`inline-flex w-full items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-xs font-semibold transition-colors ${
                          appointment.clientReminder30mEnabled || appointment.clientReminder30mSentAt
                            ? 'border-[#cbe8a6] bg-[#edf9df] text-[#2f6f1d] hover:bg-[#e1f5c9]'
                            : 'border-border bg-card text-foreground hover:bg-muted/60'
                        }`}
                      >
                        {appointment.clientReminder30mEnabled || appointment.clientReminder30mSentAt ? (
                          <BellRing size={14} aria-hidden="true" />
                        ) : (
                          <Bell size={14} aria-hidden="true" />
                        )}
                        <span>
                          {appointment.clientReminder30mSentAt
                            ? t('assistant.reminderNotified')
                            : appointment.clientReminder30mEnabled
                              ? t('aptDetail.reminder30mActive')
                              : t('aptDetail.reminder30mEnable')}
                        </span>
                      </button>
                    )}

                  {appointment.status !== 'cancelled' && (
                    <button
                      type="button"
                      onClick={() => downloadAppointmentIcs(appointment)}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-border bg-card px-4 py-2.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted/60"
                    >
                      <Download size={14} aria-hidden="true" />
                      <span>{t('aptDetail.addToCalendar')}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => navigate(space === 'company' ? '/company/messages' : '/client/messages')}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-border bg-card px-4 py-2.5 text-xs font-semibold text-[#181b18] transition-colors hover:bg-[#edf9df]"
                  >
                    <span>{t('aptDetail.openMessaging')}</span>
                  </button>

                  {(isClient || isOwner) &&
                    appointment.status !== 'cancelled' &&
                    appointment.status !== 'completed' && (
                      <button
                        type="button"
                        onClick={() => void handleCancel()}
                        disabled={updating}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-red-200 bg-card px-4 py-2 text-xs font-semibold text-destructive transition-colors hover:bg-red-50 disabled:opacity-55"
                      >
                        <XCircle size={14} aria-hidden="true" />
                        <span>{t('aptDetail.cancelApt')}</span>
                      </button>
                    )}
                </div>

                <div className="mt-5 space-y-2 border-t border-border pt-4 text-xs text-muted-foreground">
                  <p className="flex items-center gap-2">
                    <Bell size={13} aria-hidden="true" />
                    <span>{t('aptDetail.reminder30mEmailTitle')}</span>
                  </p>
                  {appointment.reminder30mEmailSentAt && (
                    <p className="font-medium text-[#2f6f1d]">
                      {t('aptDetail.reminder30mEmailSentAt')}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
