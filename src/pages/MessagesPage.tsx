import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Bell,
  BellRing,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Loader2,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { AppEnvelopeIcon } from '../components/AppIcons.tsx';
import type {
  Appointment,
  AppointmentMessage,
  Company,
  CompanyReplySuggestion,
  CompanySettings,
} from '../types.ts';
import { dateLabel, suggestCompanyRepliesAi, timeLabel } from '../lib/api.ts';
import { formatTpl, translateActorRole } from '../lib/i18n.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useAppPreferences } from '../context/AppPreferencesContext.tsx';
import {
  clearAppointmentMessages,
  deleteAppointmentMessage,
  getCompanySettingsDoc,
  markAppointmentMessagesRead,
  sendAppointmentMessage,
  setClientAppointmentReminder30m,
  subscribeAppointmentMessages,
  subscribeClientAppointments,
  subscribeCompanies,
  subscribeCompanyAppointments,
} from '../lib/firestoreStore.ts';
import {
  DISMISSED_NOTIFS_CHANGED_EVENT,
  dismissMessageThreads,
  dismissNotificationKeys,
  getAppointmentNotificationKey,
  getMessageThreadDismissKey,
  loadDismissedMessageThreads,
  loadNotificationPreferences,
  playNotificationSound,
  sendIncomingMessageBrowserNotification,
} from '../lib/realtimeAlerts.ts';
import { AuthGateBanner } from '../components/AuthGateBanner.tsx';
import { AvatarMedia } from '../components/AvatarMedia.tsx';
import { Layout } from '../components/Layout.tsx';
import { QueryState } from '../components/QueryState.tsx';
import { StatusBadge } from '../components/StatusBadge.tsx';

export function MessagesPage({
  space,
  currentPath,
  navigate,
  companyId,
}: {
  space: 'client' | 'company';
  currentPath: string;
  navigate: (path: string) => void;
  companyId?: string;
}) {
  const { user, authReady, profile } = useAuth();
  const { locale, language, t } = useAppPreferences();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedAptId, setSelectedAptId] = useState<string | null>(null);
  const [threadSearch, setThreadSearch] = useState('');
  const [messagesByApt, setMessagesByApt] = useState<Record<string, AppointmentMessage[]>>({});
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  const [companySettings, setCompanySettings] = useState<CompanySettings | null>(null);
  const [aiReplies, setAiReplies] = useState<CompanyReplySuggestion[]>([]);
  const [detectedClientIntent, setDetectedClientIntent] = useState<string | null>(null);
  const [loadingAiReplies, setLoadingAiReplies] = useState(false);
  const [aiReplyError, setAiReplyError] = useState<string | null>(null);
  const [togglingReminderId, setTogglingReminderId] = useState<string | null>(null);
  const [dismissedThreads, setDismissedThreads] = useState<Set<string>>(() => new Set());
  const [confirmDeleteThreadId, setConfirmDeleteThreadId] = useState<string | null>(null);
  const [deletingThreadId, setDeletingThreadId] = useState<string | null>(null);
  const [confirmClearAllThreads, setConfirmClearAllThreads] = useState(false);
  const [clearingAllThreads, setClearingAllThreads] = useState(false);
  const [deletingMessageId, setDeletingMessageId] = useState<string | null>(null);

  const initializedThreadsRef = useRef<Set<string>>(new Set());
  const seenMessageIdsRef = useRef<Set<string>>(new Set());
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setDismissedThreads(loadDismissedMessageThreads(user?.uid));
    if (!user?.uid || typeof window === 'undefined') return;
    const sync = () => setDismissedThreads(loadDismissedMessageThreads(user.uid));
    window.addEventListener(DISMISSED_NOTIFS_CHANGED_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(DISMISSED_NOTIFS_CHANGED_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [user?.uid]);

  const companiesById = useMemo(
    () => new Map(companies.map((c) => [c.id, c])),
    [companies],
  );

  const activeCompany = useMemo(() => {
    if (space !== 'company' || !user) return null;
    const owned = companies.filter((c) => c.ownerId === user.uid);
    return owned.find((c) => c.id === companyId) ?? owned[0] ?? null;
  }, [companies, companyId, space, user]);

  useEffect(() => {
    const unsub = subscribeCompanies(setCompanies);
    return unsub;
  }, []);

  useEffect(() => {
    if (space !== 'company' || !activeCompany) {
      setCompanySettings(null);
      return;
    }
    void getCompanySettingsDoc(activeCompany.id)
      .then(setCompanySettings)
      .catch(() => setCompanySettings(null));
  }, [activeCompany, space]);

  useEffect(() => {
    setAiReplies([]);
    setDetectedClientIntent(null);
    setAiReplyError(null);
  }, [selectedAptId]);

  useEffect(() => {
    if (!user) {
      setAppointments([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    if (space === 'company') {
      if (!activeCompany) {
        setAppointments([]);
        setLoading(false);
        return;
      }
      const unsub = subscribeCompanyAppointments(user.uid, activeCompany.id, (list) => {
        setAppointments(list);
        setLoading(false);
      });
      return unsub;
    }

    const unsub = subscribeClientAppointments(user.uid, (list) => {
      setAppointments(list);
      setLoading(false);
    });
    return unsub;
  }, [user, space, activeCompany]);

  const visibleAppointments = useMemo(() => {
    return appointments.filter((apt) => {
      const msgs = messagesByApt[apt.id] ?? [];
      const latestId = msgs[msgs.length - 1]?.id ?? null;
      return !dismissedThreads.has(getMessageThreadDismissKey(apt.id, latestId));
    });
  }, [appointments, messagesByApt, dismissedThreads]);

  // Auto-open the first conversation on desktop so the enlarged messaging pane is immediately ready
  useEffect(() => {
    if (
      !selectedAptId &&
      visibleAppointments.length > 0 &&
      typeof window !== 'undefined' &&
      window.innerWidth >= 1024
    ) {
      setSelectedAptId(visibleAppointments[0].id);
    }
  }, [visibleAppointments, selectedAptId]);

  // Subscribe to message streams for active appointments (up to 15 threads)
  useEffect(() => {
    const topApts = appointments.slice(0, 15);
    if (topApts.length === 0) return;

    const unsubs = topApts.map((apt) =>
      subscribeAppointmentMessages(apt.id, (msgs) => {
        if (!initializedThreadsRef.current.has(apt.id)) {
          initializedThreadsRef.current.add(apt.id);
          for (const m of msgs) seenMessageIdsRef.current.add(m.id);
        } else {
          const freshIncoming = msgs.filter((m) => {
            if (seenMessageIdsRef.current.has(m.id)) return false;
            seenMessageIdsRef.current.add(m.id);
            const isUnreadForSpace = space === 'client' ? !m.readByClient : !m.readByCompany;
            return m.senderRole !== space && isUnreadForSpace;
          });
          if (freshIncoming.length > 0) {
            const prefs = loadNotificationPreferences();
            if (prefs.soundEnabled) {
              playNotificationSound(prefs.soundPreset, prefs.volume);
            }
            if (prefs.browserPushEnabled) {
              const latest = freshIncoming[freshIncoming.length - 1];
              sendIncomingMessageBrowserNotification(
                latest.senderName,
                latest.body,
                apt.id,
                () => setSelectedAptId(apt.id),
              );
            }
          }
        }
        setMessagesByApt((prev) => ({ ...prev, [apt.id]: msgs }));
      }),
    );

    return () => {
      for (const unsub of unsubs) unsub();
    };
  }, [appointments, space]);

  const filteredAppointments = useMemo(() => {
    const q = threadSearch.trim().toLowerCase();
    if (!q) return visibleAppointments;
    return visibleAppointments.filter((apt) => {
      const targetName = space === 'company' ? apt.clientName : apt.companyName;
      return (
        targetName.toLowerCase().includes(q) ||
        apt.reason.toLowerCase().includes(q) ||
        (apt.serviceName ?? '').toLowerCase().includes(q)
      );
    });
  }, [visibleAppointments, space, threadSearch]);

  const selectedApt = useMemo(
    () => visibleAppointments.find((a) => a.id === selectedAptId) ?? null,
    [visibleAppointments, selectedAptId],
  );

  const activeThreadMessages = useMemo(
    () => (selectedApt ? messagesByApt[selectedApt.id] ?? [] : []),
    [selectedApt, messagesByApt],
  );

  // Mark messages as read when opening thread
  useEffect(() => {
    if (!selectedApt || activeThreadMessages.length === 0) return;
    void markAppointmentMessagesRead(selectedApt.id, space, activeThreadMessages);
  }, [selectedApt, activeThreadMessages, space]);

  // Smooth auto-scroll to newest message
  useEffect(() => {
    if (!selectedApt) return;
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [selectedApt, activeThreadMessages.length]);

  const unreadTotal = useMemo(() => {
    let count = 0;
    for (const apt of visibleAppointments) {
      const msgs = messagesByApt[apt.id] ?? [];
      count += msgs.filter((m) => (space === 'client' ? !m.readByClient : !m.readByCompany)).length;
    }
    return count;
  }, [visibleAppointments, messagesByApt, space]);

  const handleMarkAllMessagesRead = async () => {
    for (const apt of visibleAppointments) {
      const msgs = messagesByApt[apt.id] ?? [];
      if (msgs.length > 0) {
        await markAppointmentMessagesRead(apt.id, space, msgs).catch(() => undefined);
      }
    }
    if (user?.uid) {
      dismissNotificationKeys(
        user.uid,
        visibleAppointments.map((apt) => getAppointmentNotificationKey(apt)),
      );
    }
  };

  const handleDeleteThread = async (apt: Appointment) => {
    if (!user) return;
    setDeletingThreadId(apt.id);
    try {
      const msgs = messagesByApt[apt.id] ?? [];
      const latestId = msgs[msgs.length - 1]?.id ?? null;
      if (msgs.length > 0) {
        await clearAppointmentMessages(apt.id);
      }
      const nextDismissed = dismissMessageThreads(user.uid, [
        getMessageThreadDismissKey(apt.id, latestId),
        getMessageThreadDismissKey(apt.id, null),
      ]);
      setDismissedThreads(nextDismissed);
      dismissNotificationKeys(user.uid, [getAppointmentNotificationKey(apt)]);
      if (selectedAptId === apt.id) {
        setSelectedAptId(null);
      }
      setConfirmDeleteThreadId(null);
    } finally {
      setDeletingThreadId(null);
    }
  };

  const handleClearAllThreads = async () => {
    if (!user || visibleAppointments.length === 0) return;
    setClearingAllThreads(true);
    try {
      const threadKeys: string[] = [];
      const notifKeys: string[] = [];
      for (const apt of visibleAppointments) {
        const msgs = messagesByApt[apt.id] ?? [];
        const latestId = msgs[msgs.length - 1]?.id ?? null;
        if (msgs.length > 0) {
          await clearAppointmentMessages(apt.id);
        }
        threadKeys.push(
          getMessageThreadDismissKey(apt.id, latestId),
          getMessageThreadDismissKey(apt.id, null),
        );
        notifKeys.push(getAppointmentNotificationKey(apt));
      }
      setDismissedThreads(dismissMessageThreads(user.uid, threadKeys));
      dismissNotificationKeys(user.uid, notifKeys);
      setSelectedAptId(null);
      setConfirmClearAllThreads(false);
    } finally {
      setClearingAllThreads(false);
    }
  };

  const handleDeleteSingleMessage = async (appointmentId: string, messageId: string) => {
    setDeletingMessageId(messageId);
    try {
      await deleteAppointmentMessage(appointmentId, messageId);
    } finally {
      setDeletingMessageId(null);
    }
  };

  const sendMessageText = async (bodyText: string) => {
    const trimmed = bodyText.trim();
    if (!user || !selectedApt || !trimmed) return;
    setSending(true);
    try {
      const senderName =
        space === 'company'
          ? activeCompany?.name ?? translateActorRole('company', language)
          : profile?.displayName ?? user.displayName ?? translateActorRole('client', language);
      const senderPhotoUrl =
        space === 'company'
          ? activeCompany?.logoUrl ?? companiesById.get(selectedApt.companyId)?.logoUrl ?? null
          : profile?.photoUrl ?? user.photoURL ?? null;
      await sendAppointmentMessage(
        selectedApt.id,
        user.uid,
        senderName,
        space,
        trimmed,
        senderPhotoUrl,
      );
      setDraft('');
    } finally {
      setSending(false);
    }
  };

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    await sendMessageText(draft);
  };

  const handleGenerateAiReplies = async () => {
    if (space !== 'company' || !activeCompany || !selectedApt || loadingAiReplies) return;
    setLoadingAiReplies(true);
    setAiReplyError(null);
    try {
      const latestClientMsg =
        [...activeThreadMessages].reverse().find((m) => m.senderRole === 'client')?.body ??
        selectedApt.reason;

      const res = await suggestCompanyRepliesAi({
        company: {
          id: activeCompany.id,
          name: activeCompany.name,
          sector: activeCompany.sector,
          openingTime: activeCompany.openingTime,
          closingTime: activeCompany.closingTime,
          averageDuration: activeCompany.averageDuration,
        },
        appointment: {
          id: selectedApt.id,
          clientName: selectedApt.clientName,
          reason: selectedApt.reason,
          status: selectedApt.status,
          urgency: selectedApt.urgency,
          requestedDate: selectedApt.requestedDate,
          requestedTime: selectedApt.requestedTime,
          proposedDate: selectedApt.proposedDate,
          proposedTime: selectedApt.proposedTime,
          serviceName: selectedApt.serviceName,
        },
        messages: activeThreadMessages.map((m) => ({
          senderRole: m.senderRole,
          senderName: m.senderName,
          body: m.body,
        })),
        latestClientQuestion: latestClientMsg,
        aiInstructions: companySettings?.aiInstructions ?? null,
        aiEnabled: companySettings?.aiEnabled ?? true,
      });

      setAiReplies(res.suggestions);
      setDetectedClientIntent(res.detectedClientIntent);
    } catch (err) {
      setAiReplyError(err instanceof Error ? err.message : t('messages.aiSuggestError'));
    } finally {
      setLoadingAiReplies(false);
    }
  };

  return (
    <Layout
      space={space}
      currentPath={currentPath}
      navigate={navigate}
      sectionTitle={t('messages.title')}
      headerBadge={{
        label:
          unreadTotal > 0
            ? formatTpl(t('messages.unreadCount'), { count: unreadTotal })
            : t('messages.upToDate'),
        tone: unreadTotal > 0 ? 'amber' : 'green',
      }}
      activeCompany={activeCompany}
      onBack={() =>
        selectedApt ? setSelectedAptId(null) : navigate(space === 'company' ? '/company' : '/client')
      }
    >
      {authReady && !user ? (
        <AuthGateBanner
          title={t('messages.authTitle')}
          detail={t('messages.authDetail')}
        />
      ) : loading ? (
        <QueryState loading />
      ) : visibleAppointments.length === 0 ? (
        <QueryState
          empty
          emptyTitle={t('messages.emptyTitle')}
          emptyDetail={t('messages.emptyDetail')}
        />
      ) : (
        <div
          className="mx-auto grid max-w-[1380px] gap-4 lg:h-[calc(100dvh-148px)] lg:min-h-[620px] lg:grid-cols-[380px_1fr]"
          data-testid="messages-workspace"
        >
          {/* Enlarged Thread List */}
          <div
            className={`flex flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-xs min-h-[calc(100dvh-180px)] lg:min-h-0 ${
              selectedApt ? 'hidden lg:flex' : 'flex'
            }`}
          >
            <div className="border-b border-border/80 bg-gradient-to-b from-[#f8fbf7] to-card p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <p className="display text-base font-extrabold text-[#181b18]">
                    {t('messages.conversations')}
                  </p>
                  <span className="rounded-full bg-[#edf9df] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#2f6f1d] tabular-nums">
                    {visibleAppointments.length}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {unreadTotal > 0 && (
                    <button
                      type="button"
                      onClick={() => void handleMarkAllMessagesRead()}
                      data-testid="button-mark-all-messages-read"
                      className="inline-flex items-center gap-1 rounded-full border border-[#cbe8a6] bg-[#edf9df] px-2.5 py-1 text-[11px] font-bold text-[#2f6f1d] hover:bg-[#dff4c4]"
                    >
                      <CheckCheck size={12} aria-hidden="true" />
                      <span>{t('messages.markAllRead')}</span>
                    </button>
                  )}
                  {confirmClearAllThreads ? (
                    <div className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2 py-0.5">
                      <button
                        type="button"
                        disabled={clearingAllThreads}
                        onClick={() => void handleClearAllThreads()}
                        data-testid="button-confirm-clear-all-threads"
                        className="rounded-full bg-destructive px-2 py-0.5 text-[11px] font-bold text-white hover:opacity-90 disabled:opacity-55"
                      >
                        {clearingAllThreads ? '…' : t('common.confirm')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClearAllThreads(false)}
                        className="rounded-full px-1.5 py-0.5 text-[11px] font-semibold text-foreground hover:bg-white"
                      >
                        {t('common.cancel')}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmClearAllThreads(true)}
                      data-testid="button-clear-all-threads"
                      className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50/70 px-2.5 py-1 text-[11px] font-semibold text-destructive hover:bg-red-100"
                    >
                      <Trash2 size={12} aria-hidden="true" />
                      <span>{t('header.clearAll')}</span>
                    </button>
                  )}
                </div>
              </div>
              <div className="relative">
                <Search
                  size={14}
                  className="pointer-events-none absolute start-3.5 top-3 text-muted-foreground"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={threadSearch}
                  onChange={(e) => setThreadSearch(e.target.value)}
                  placeholder={t('messages.searchPlaceholder')}
                  className="h-10 w-full rounded-2xl border border-border bg-background ps-9 pe-8 text-xs outline-none focus:border-[#2f6f1d]"
                />
                {threadSearch && (
                  <button
                    type="button"
                    onClick={() => setThreadSearch('')}
                    aria-label={t('header.close')}
                    className="absolute end-2.5 top-2.5 rounded p-0.5 text-muted-foreground hover:text-foreground"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 divide-y divide-border/70 overflow-y-auto">
              {filteredAppointments.length === 0 ? (
                <p className="p-6 text-center text-xs text-muted-foreground">
                  {t('messages.emptyTitle')}
                </p>
              ) : (
                filteredAppointments.map((apt) => {
                  const msgs = messagesByApt[apt.id] ?? [];
                  const lastMsg = msgs[msgs.length - 1];
                  const unreadCount = msgs.filter((m) =>
                    space === 'client' ? !m.readByClient : !m.readByCompany,
                  ).length;
                  const title = space === 'company' ? apt.clientName : apt.companyName;
                  const threadCompany = companiesById.get(apt.companyId);
                  const threadAvatarSrc =
                    space === 'company' ? apt.clientPhotoUrl : threadCompany?.logoUrl;
                  const isSelected = selectedApt?.id === apt.id;
                  const isConfirmingDelete = confirmDeleteThreadId === apt.id;

                  return (
                    <div
                      key={apt.id}
                      className={`relative flex w-full items-center justify-between gap-2 px-4 py-3.5 transition-colors ${
                        isSelected ? 'bg-[#edf9df]' : 'hover:bg-muted/40'
                      }`}
                    >
                      {isSelected && (
                        <span className="absolute inset-y-2 start-1 w-1 rounded-full bg-[#a3eb58]" />
                      )}
                      <button
                        type="button"
                        onClick={() => setSelectedAptId(apt.id)}
                        className="flex min-w-0 flex-1 items-center gap-3 text-start"
                      >
                        <span className="relative shrink-0">
                          <AvatarMedia
                            src={threadAvatarSrc}
                            alt={title}
                            kind={space === 'company' ? 'user' : 'company'}
                            sizeClass="size-11"
                            roundedClass={space === 'company' ? 'rounded-full' : 'rounded-2xl'}
                            iconSize={18}
                          />
                          {unreadCount > 0 && (
                            <span className="absolute -end-0.5 -top-0.5 size-3 rounded-full bg-[#a3eb58] ring-2 ring-white" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="truncate text-sm font-bold text-[#181b18]">{title}</p>
                            {unreadCount > 0 && (
                              <span className="rounded-full bg-[#a3eb58] px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-[#181b18]">
                                {unreadCount}
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 truncate text-xs text-muted-foreground">
                            {lastMsg
                              ? lastMsg.body
                              : `${dateLabel(apt.proposedDate ?? apt.requestedDate, locale)} · ${apt.reason}`}
                          </p>
                          <p className="mt-1 font-mono text-[10px] text-[#2f6f1d] tabular-nums">
                            {dateLabel(apt.proposedDate ?? apt.requestedDate, locale)} ·{' '}
                            {timeLabel(apt.proposedTime ?? apt.requestedTime)}
                          </p>
                        </div>
                      </button>

                      <div className="flex shrink-0 items-center gap-1">
                        {isConfirmingDelete ? (
                          <div className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-1.5 py-0.5">
                            <button
                              type="button"
                              disabled={deletingThreadId === apt.id}
                              onClick={() => void handleDeleteThread(apt)}
                              data-testid={`button-confirm-delete-thread-${apt.id}`}
                              className="rounded-full bg-destructive px-2 py-0.5 text-[10px] font-bold text-white hover:opacity-90 disabled:opacity-55"
                            >
                              {deletingThreadId === apt.id ? '…' : t('dashboard.delete')}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteThreadId(null)}
                              aria-label={t('common.cancel')}
                              className="rounded-full p-0.5 text-muted-foreground hover:bg-white hover:text-foreground"
                            >
                              <X size={12} />
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteThreadId(apt.id)}
                              data-testid={`button-delete-thread-${apt.id}`}
                              aria-label={t('messages.clearThreadBtn')}
                              title={t('messages.clearThreadBtn')}
                              className="rounded-full p-2 text-muted-foreground transition-colors hover:bg-red-50 hover:text-destructive"
                            >
                              <Trash2 size={14} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedAptId(apt.id)}
                              aria-label={t('dashboard.open')}
                              className="rounded-full p-1 text-muted-foreground"
                            >
                              <ChevronRight size={16} className="rtl:rotate-180" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Enlarged Active Conversation Pane */}
          <div
            className={`flex flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-xs min-h-[calc(100dvh-165px)] lg:min-h-0 ${
              selectedApt ? 'flex' : 'hidden lg:flex'
            }`}
          >
            {!selectedApt ? (
              <div className="flex flex-1 flex-col items-center justify-center p-10 text-center">
                <span className="line-icon-badge size-14 text-[#181b18]">
                  <AppEnvelopeIcon size={22} />
                </span>
                <p className="mt-4 display text-lg font-bold text-foreground">
                  {t('messages.emptyTitle')}
                </p>
                <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                  {t('messages.emptyDetail')}
                </p>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-gradient-to-r from-[#f8fbf7] to-card px-4 py-3.5 sm:px-6">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => setSelectedAptId(null)}
                      className="grid size-10 place-items-center rounded-full border border-border bg-card text-foreground lg:hidden"
                      aria-label={t('header.back')}
                    >
                      <ChevronLeft size={18} className="rtl:rotate-180" />
                    </button>
                    <AvatarMedia
                      src={
                        space === 'company'
                          ? selectedApt.clientPhotoUrl
                          : companiesById.get(selectedApt.companyId)?.logoUrl
                      }
                      alt={
                        space === 'company' ? selectedApt.clientName : selectedApt.companyName
                      }
                      kind={space === 'company' ? 'user' : 'company'}
                      sizeClass="size-10"
                      roundedClass={space === 'company' ? 'rounded-full' : 'rounded-xl'}
                      iconSize={17}
                    />
                    <div className="min-w-0">
                      <p className="truncate display text-base font-bold text-[#181b18]">
                        {space === 'company' ? selectedApt.clientName : selectedApt.companyName}
                      </p>
                      <p className="truncate font-mono text-[11px] text-muted-foreground tabular-nums">
                        {dateLabel(selectedApt.proposedDate ?? selectedApt.requestedDate, locale)} ·{' '}
                        {timeLabel(selectedApt.proposedTime ?? selectedApt.requestedTime)}
                        {selectedApt.serviceName ? ` · ${selectedApt.serviceName}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={selectedApt.status} />
                    {space === 'client' &&
                      user &&
                      (selectedApt.status === 'pending' ||
                        selectedApt.status === 'proposed' ||
                        selectedApt.status === 'confirmed') && (
                        <button
                          type="button"
                          disabled={
                            togglingReminderId === selectedApt.id ||
                            Boolean(selectedApt.clientReminder30mSentAt)
                          }
                          onClick={async () => {
                            setTogglingReminderId(selectedApt.id);
                            try {
                              await setClientAppointmentReminder30m(
                                selectedApt,
                                user.uid,
                                !selectedApt.clientReminder30mEnabled,
                              );
                            } finally {
                              setTogglingReminderId(null);
                            }
                          }}
                          data-testid="button-toggle-msg-reminder-30m"
                          className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                            selectedApt.clientReminder30mSentAt ||
                            selectedApt.clientReminder30mEnabled
                              ? 'border-[#cbe8a6] bg-[#edf9df] text-[#2f6f1d] hover:bg-[#dff4c4]'
                              : 'border-border bg-card text-foreground hover:bg-muted'
                          }`}
                        >
                          {selectedApt.clientReminder30mEnabled ||
                          selectedApt.clientReminder30mSentAt ? (
                            <BellRing size={13} aria-hidden="true" />
                          ) : (
                            <Bell size={13} aria-hidden="true" />
                          )}
                          <span>
                            {selectedApt.clientReminder30mSentAt
                              ? t('assistant.reminderNotified')
                              : selectedApt.clientReminder30mEnabled
                                ? t('assistant.reminderActive')
                                : t('assistant.reminder30mLabel').replace(':', '').trim()}
                          </span>
                        </button>
                      )}
                    <button
                      type="button"
                      onClick={() => navigate(`/appointments/${selectedApt.id}`)}
                      className="inline-flex min-h-[36px] items-center rounded-full border border-border bg-card px-3.5 py-1 text-xs font-semibold text-foreground hover:bg-muted"
                    >
                      {t('dashboard.open')}
                    </button>
                    {confirmDeleteThreadId === selectedApt.id ? (
                      <div className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2 py-1">
                        <button
                          type="button"
                          disabled={deletingThreadId === selectedApt.id}
                          onClick={() => void handleDeleteThread(selectedApt)}
                          data-testid="button-confirm-delete-active-thread"
                          className="rounded-full bg-destructive px-2.5 py-0.5 text-[11px] font-bold text-white hover:opacity-90 disabled:opacity-55"
                        >
                          {deletingThreadId === selectedApt.id ? '…' : t('common.confirm')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteThreadId(null)}
                          className="rounded-full px-1.5 py-0.5 text-[11px] font-semibold text-foreground hover:bg-white"
                        >
                          {t('common.cancel')}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteThreadId(selectedApt.id)}
                        data-testid="button-delete-active-thread"
                        aria-label={t('messages.clearThreadBtn')}
                        title={t('messages.clearThreadBtn')}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-red-200 bg-red-50/70 px-3 py-1 text-xs font-semibold text-destructive hover:bg-red-100"
                      >
                        <Trash2 size={13} aria-hidden="true" />
                        <span className="hidden sm:inline">{t('dashboard.delete')}</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex-1 space-y-4 overflow-y-auto bg-gradient-to-b from-[#f7faf5] to-background/60 p-4 sm:p-6">
                  {activeThreadMessages.length === 0 ? (
                    <div className="flex h-full min-h-[260px] flex-col items-center justify-center text-center">
                      <span className="line-icon-badge size-12 text-[#181b18]">
                        <AppEnvelopeIcon size={20} />
                      </span>
                      <p className="mt-3 text-sm font-semibold text-foreground">
                        {t('messages.startConversation')}
                      </p>
                      <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                        {selectedApt.reason}
                      </p>
                    </div>
                  ) : (
                    activeThreadMessages.map((msg) => {
                      const isMine = msg.senderRole === space;
                      const selectedCompany = companiesById.get(selectedApt.companyId);
                      const isCompanySide = msg.senderRole === 'company' || msg.senderRole === 'ai';
                      const avatarSrc = isCompanySide
                        ? msg.senderPhotoUrl ?? selectedCompany?.logoUrl ?? null
                        : msg.senderPhotoUrl ?? selectedApt.clientPhotoUrl ?? null;

                      return (
                        <div
                          key={msg.id}
                          className={`group flex items-end gap-2.5 ${isMine ? 'justify-end' : 'justify-start'}`}
                        >
                          {!isMine && (
                            <AvatarMedia
                              src={avatarSrc}
                              alt={msg.senderName}
                              kind={isCompanySide ? 'company' : 'user'}
                              sizeClass="size-9"
                              roundedClass={isCompanySide ? 'rounded-xl' : 'rounded-full'}
                              iconSize={15}
                            />
                          )}
                          <div
                            className={`max-w-[84%] sm:max-w-[74%] rounded-2xl px-4 py-3 text-sm sm:text-[15px] shadow-xs ${
                              isMine
                                ? 'rounded-br-md bg-[#1c1f1d] text-white'
                                : 'rounded-bl-md border border-border bg-white text-foreground'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-3">
                              <p
                                className={`text-[11px] font-bold ${
                                  isMine ? 'text-[#a3eb58]' : 'text-[#2f6f1d]'
                                }`}
                              >
                                {msg.senderName}
                              </p>
                              <button
                                type="button"
                                disabled={deletingMessageId === msg.id}
                                onClick={() => void handleDeleteSingleMessage(selectedApt.id, msg.id)}
                                data-testid={`button-delete-message-${msg.id}`}
                                aria-label={t('messages.deleteMsgAria')}
                                title={t('messages.deleteMsgAria')}
                                className={`rounded p-0.5 transition-colors disabled:opacity-50 ${
                                  isMine
                                    ? 'text-white/55 hover:bg-white/10 hover:text-red-300'
                                    : 'text-muted-foreground hover:bg-red-50 hover:text-destructive'
                                }`}
                              >
                                <Trash2 size={12} aria-hidden="true" />
                              </button>
                            </div>
                            <p className="mt-1 whitespace-pre-line leading-relaxed">{msg.body}</p>
                          </div>
                          {isMine && (
                            <AvatarMedia
                              src={avatarSrc}
                              alt={msg.senderName}
                              kind={isCompanySide ? 'company' : 'user'}
                              sizeClass="size-9"
                              roundedClass={isCompanySide ? 'rounded-xl' : 'rounded-full'}
                              iconSize={15}
                            />
                          )}
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {space === 'company' && (
                  <div className="border-t border-border bg-muted/25 px-4 py-2.5 sm:px-6 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => void handleGenerateAiReplies()}
                        disabled={loadingAiReplies}
                        data-testid="button-generate-company-replies"
                        className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full bg-[#a3eb58] px-3.5 text-xs font-bold text-[#181b18] transition-colors hover:bg-[#93df46] disabled:opacity-55"
                      >
                        {loadingAiReplies ? (
                          <Loader2 size={13} className="animate-spin" aria-hidden="true" />
                        ) : (
                          <Sparkles size={13} aria-hidden="true" />
                        )}
                        <span>
                          {loadingAiReplies ? t('messages.aiSuggestLoading') : t('messages.aiSuggestBtn')}
                        </span>
                      </button>

                      {selectedApt.suggestedReply && aiReplies.length === 0 && (
                        <button
                          type="button"
                          onClick={() => setDraft(selectedApt.suggestedReply ?? '')}
                          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#cbe8a6] bg-[#edf9df] px-3 text-[11px] font-semibold text-[#2f6f1d] hover:bg-[#dff4c4]"
                        >
                          <Sparkles size={12} aria-hidden="true" />
                          <span>{t('messages.useReply')}</span>
                        </button>
                      )}

                      {aiReplies.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setAiReplies([]);
                            setDetectedClientIntent(null);
                          }}
                          className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-[11px] font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
                        >
                          <X size={12} aria-hidden="true" />
                          <span>{t('header.close')}</span>
                        </button>
                      )}
                    </div>

                    {aiReplyError && (
                      <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-destructive">
                        {aiReplyError}
                      </p>
                    )}

                    {aiReplies.length > 0 && (
                      <div
                        className="space-y-2 rounded-2xl border border-[#cbe8a6] bg-white p-3"
                        data-testid="company-ai-replies-panel"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[11px] font-semibold text-[#2f6f1d]">
                            {t('messages.intentDetected')} {detectedClientIntent ?? t('messages.aiSuggestTitle')}
                          </p>
                          <button
                            type="button"
                            onClick={() => void handleGenerateAiReplies()}
                            disabled={loadingAiReplies}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2f6f1d] hover:underline"
                          >
                            <RefreshCw size={11} aria-hidden="true" />
                            <span>{t('query.retry')}</span>
                          </button>
                        </div>

                        <div className="grid max-h-56 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                          {aiReplies.map((item) => (
                            <div
                              key={item.id}
                              data-testid={`company-ai-reply-${item.tone}`}
                              className="flex flex-col justify-between rounded-xl border border-border bg-background p-2.5 text-xs"
                            >
                              <div>
                                <p className="font-bold text-[#2f6f1d]">{item.typeLabel}</p>
                                <p className="mt-1 text-foreground leading-relaxed">
                                  {item.message}
                                </p>
                              </div>
                              <div className="mt-2.5 flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setDraft(item.message)}
                                  className="inline-flex h-7 flex-1 items-center justify-center rounded-full border border-border bg-card px-2 text-[11px] font-semibold text-foreground hover:bg-muted"
                                >
                                  {t('messages.useReply')}
                                </button>
                                <button
                                  type="button"
                                  disabled={sending}
                                  onClick={() => {
                                    void sendMessageText(item.message).then(() => {
                                      setAiReplies([]);
                                      setDetectedClientIntent(null);
                                    });
                                  }}
                                  className="inline-flex h-7 flex-1 items-center justify-center gap-1 rounded-full bg-[#1c1f1d] px-2 text-[11px] font-semibold text-white hover:bg-[#2c312e] disabled:opacity-55"
                                >
                                  <Send size={11} className="rtl:-scale-x-100" aria-hidden="true" />
                                  <span>{t('messages.send')}</span>
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <form
                  onSubmit={handleSend}
                  className="flex items-center gap-2.5 border-t border-border bg-card px-4 py-3.5 sm:px-6"
                >
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={t('messages.writePlaceholder')}
                    data-testid="input-thread-message"
                    className="h-12 flex-1 rounded-full border border-border bg-background px-5 text-sm outline-none focus:border-[#2f6f1d] focus:ring-3 focus:ring-[#a3eb58]/25"
                  />
                  <button
                    type="submit"
                    disabled={sending || !draft.trim()}
                    data-testid="button-send-thread-message"
                    className="inline-flex h-12 items-center gap-2 rounded-full bg-[#a3eb58] px-5 text-sm font-bold text-[#181b18] shadow-xs transition-colors hover:bg-[#93df46] disabled:opacity-55"
                  >
                    {sending ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Send size={16} className="rtl:-scale-x-100" />
                    )}
                    <span>{t('messages.send')}</span>
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </Layout>
  );
}
