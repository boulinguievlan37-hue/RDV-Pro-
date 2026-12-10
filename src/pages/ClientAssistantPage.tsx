import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  BellRing,
  CheckCircle2,
  Loader2,
  MapPin,
  Mic,
  MicOff,
  Navigation,
  PenLine,
  Plus,
  Send,
  Sparkles,
  Square,
  Star,
  Stethoscope,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AppCalendarIcon, AppEnvelopeIcon } from '../components/AppIcons.tsx';
import type {
  Appointment,
  ClientAssistantBookingDraft,
  ClientAssistantResponse,
  Company,
  TtsVoiceName,
} from '../types.ts';
import {
  askClientAssistantAi,
  buildGoogleMapsDirectionsUrl,
  dateLabel,
  synthesizeSpeechAi,
  timeLabel,
  transcribeAudioAi,
} from '../lib/api.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useAppPreferences } from '../context/AppPreferencesContext.tsx';
import {
  fetchCompanyPublicCatalog,
  setClientAppointmentReminder30m,
  subscribeClientAppointments,
  subscribeCompanies,
} from '../lib/firestoreStore.ts';
import {
  buildClientAssistantAiPayloadData,
  type CompanyCatalogSnapshot,
} from '../lib/companyDirectoryAi.ts';
import {
  loadClientCompanyDetailCache,
  loadClientDirectoryCache,
  saveClientCompanyDetailCache,
  saveClientDirectoryCache,
} from '../lib/planningCache.ts';
import {
  acquireMicrophoneStreamOnce,
  isMicrophoneActivatedInSession,
  loadMicrophoneActivatedHint,
  pauseMicrophoneStream,
  queryMicrophonePermissionState,
  releaseMicrophoneStream,
} from '../lib/microphoneSession.ts';
import { Layout } from '../components/Layout.tsx';
import { RdvProAiBotOrb } from '../components/RdvProBrandMark.tsx';
import { formatTpl, translateUrgency } from '../lib/i18n.ts';
import { findNextWorkingDateIso, isWorkingDay } from '../lib/scheduleSlots.ts';

interface ChatItem {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  isVoiceInput?: boolean;
  structured?: ClientAssistantResponse;
}

const VOICE_OPTIONS: Array<{ id: TtsVoiceName; label: string }> = [
  { id: 'Kore', label: 'Kore' },
  { id: 'Aoede', label: 'Aoede' },
  { id: 'Charon', label: 'Charon' },
];

function pickSupportedAudioMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return '';
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Lecture audio impossible.'));
    reader.readAsDataURL(blob);
  });
}

function formatTimerSeconds(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function ClientAssistantPage({
  currentPath,
  navigate,
  onUseBookingDraft,
}: {
  currentPath: string;
  navigate: (path: string) => void;
  onUseBookingDraft: (draft: ClientAssistantBookingDraft) => void;
}) {
  const { user, profile } = useAuth();
  const { locale, language, t } = useAppPreferences();

  const starterPromptItems = useMemo(
    () => [
      {
        shortLabel: t('assistant.chipUrgencyLabel'),
        prompt: t('assistant.chipUrgencyPrompt'),
        chipClass: 'bg-[#f1ebfa] text-[#6d48b8]',
        Icon: Stethoscope,
      },
      {
        shortLabel: t('assistant.chipReasonLabel'),
        prompt: t('assistant.chipReasonPrompt'),
        chipClass: 'bg-[#e5f3e1] text-[#181b18]',
        Icon: AppEnvelopeIcon,
      },
      {
        shortLabel: t('assistant.chipSlotsLabel'),
        prompt: t('assistant.chipSlotsPrompt'),
        chipClass: 'bg-[#edf9df] text-[#181b18]',
        Icon: AppCalendarIcon,
      },
      {
        shortLabel: t('assistant.chipCancelLabel'),
        prompt: t('assistant.chipCancelPrompt'),
        chipClass: 'bg-[#e7f3f5] text-[#236978]',
        Icon: BellRing,
      },
    ],
    [t],
  );

  const initialDirectoryCache = useMemo(() => loadClientDirectoryCache(), []);
  const [companies, setCompanies] = useState<Company[]>(
    () => initialDirectoryCache?.companies ?? [],
  );
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const catalogMapRef = useRef<Record<string, CompanyCatalogSnapshot>>({});
  const catalogFetchPromiseRef = useRef<Promise<void> | null>(null);
  const companiesRef = useRef<Company[]>(companies);
  companiesRef.current = companies;

  const [messages, setMessages] = useState<ChatItem[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [togglingAptId, setTogglingAptId] = useState<string | null>(null);

  // Voice & Audio Communication state
  const [voiceMode, setVoiceMode] = useState(false);
  const [selectedVoice, setSelectedVoice] = useState<TtsVoiceName>('Kore');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [transcribing, setTranscribing] = useState(false);
  const [micActivated, setMicActivated] = useState<boolean>(
    () => isMicrophoneActivatedInSession() || loadMicrophoneActivatedHint(),
  );

  const [playingMessageId, setPlayingMessageId] = useState<string | null>(null);
  const [synthesizingMessageId, setSynthesizingMessageId] = useState<string | null>(null);
  const audioCacheRef = useRef<Record<string, string>>({});
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const cancelRecordingRef = useRef(false);
  const recordTimerRef = useRef<number | null>(null);

  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    void queryMicrophonePermissionState().then((perm) => {
      if (!active) return;
      if (perm === 'granted') {
        setMicActivated(true);
      } else if (perm === 'denied') {
        setMicActivated(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const activeClientAppointments = useMemo(
    () =>
      appointments.filter(
        (a) => a.status === 'pending' || a.status === 'proposed' || a.status === 'confirmed',
      ),
    [appointments],
  );

  useEffect(() => {
    return subscribeCompanies(
      (list) => {
        setCompanies(list);
        companiesRef.current = list;
        saveClientDirectoryCache(list, list[0]?.id ?? null);
      },
      () => undefined,
    );
  }, []);

  useEffect(() => {
    if (!user) {
      setAppointments([]);
      return;
    }
    return subscribeClientAppointments(user.uid, setAppointments);
  }, [user]);

  useEffect(() => {
    if (companies.length === 0) return;
    let active = true;

    const seeded: Record<string, CompanyCatalogSnapshot> = { ...catalogMapRef.current };
    for (const comp of companies) {
      if (!seeded[comp.id]) {
        const cached = loadClientCompanyDetailCache(comp.id);
        if (cached) {
          seeded[comp.id] = {
            services: cached.services,
            staff: cached.staff,
            slots: cached.slots,
          };
        }
      }
    }
    catalogMapRef.current = seeded;

    const loadAllCatalogs = async () => {
      await Promise.all(
        companies.map(async (comp) => {
          try {
            const fresh = await fetchCompanyPublicCatalog(comp.id);
            if (!active) return;
            catalogMapRef.current = {
              ...catalogMapRef.current,
              [comp.id]: fresh,
            };
            saveClientCompanyDetailCache({
              companyId: comp.id,
              services: fresh.services,
              staff: fresh.staff,
              slots: fresh.slots,
            });
          } catch {
            // Keep cached company catalog if network/offline error occurs
          }
        }),
      );
    };

    catalogFetchPromiseRef.current = loadAllCatalogs();
    return () => {
      active = false;
    };
  }, [companies]);

  useEffect(() => {
    if (messages.length > 0 || loading) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages, loading]);

  const stopAudioPlayback = () => {
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      audioPlayerRef.current.currentTime = 0;
      audioPlayerRef.current = null;
    }
    setPlayingMessageId(null);
  };

  const cleanupRecorderResources = () => {
    if (recordTimerRef.current !== null) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    pauseMicrophoneStream();
    mediaRecorderRef.current = null;
    audioChunksRef.current = [];
  };

  useEffect(() => {
    return () => {
      stopAudioPlayback();
      cancelRecordingRef.current = true;
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      cleanupRecorderResources();
    };
  }, []);

  const playMessageAudio = async (msgId: string, text: string, voiceOverride?: TtsVoiceName) => {
    const cleanText = text.trim();
    if (!cleanText) return;

    if (playingMessageId === msgId) {
      stopAudioPlayback();
      return;
    }

    stopAudioPlayback();
    setError(null);

    const activeVoice = voiceOverride ?? selectedVoice;
    const cacheKey = `${msgId}::${activeVoice}`;
    let dataUrl = audioCacheRef.current[cacheKey];

    if (!dataUrl) {
      setSynthesizingMessageId(msgId);
      try {
        const res = await synthesizeSpeechAi({
          text: cleanText,
          voiceName: activeVoice,
        });
        dataUrl = `data:${res.mimeType};base64,${res.audioBase64}`;
        audioCacheRef.current[cacheKey] = dataUrl;
      } catch (err) {
        setError(err instanceof Error ? err.message : t('assistant.ttsError'));
        setSynthesizingMessageId(null);
        return;
      } finally {
        setSynthesizingMessageId(null);
      }
    }

    const audio = new Audio(dataUrl);
    audioPlayerRef.current = audio;
    setPlayingMessageId(msgId);

    audio.onended = () => {
      if (audioPlayerRef.current === audio) {
        audioPlayerRef.current = null;
        setPlayingMessageId(null);
      }
    };
    audio.onerror = () => {
      if (audioPlayerRef.current === audio) {
        audioPlayerRef.current = null;
        setPlayingMessageId(null);
      }
      setError(t('assistant.ttsError'));
    };

    try {
      await audio.play();
    } catch {
      if (audioPlayerRef.current === audio) {
        audioPlayerRef.current = null;
        setPlayingMessageId(null);
      }
    }
  };

  const sendPrompt = async (
    rawText: string,
    options?: { speakReply?: boolean; isVoiceInput?: boolean },
  ) => {
    const trimmed = rawText.trim();
    if (trimmed.length < 2 || loading) return;

    const userMsg: ChatItem = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: trimmed,
      isVoiceInput: options?.isVoiceInput,
    };

    const nextHistory = [...messages, userMsg].map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    setError(null);

    const todayIso = new Date().toISOString().slice(0, 10);

    try {
      if (catalogFetchPromiseRef.current) {
        await Promise.race([
          catalogFetchPromiseRef.current.catch(() => undefined),
          new Promise<void>((resolve) => window.setTimeout(resolve, 3000)),
        ]);
      }

      const { companiesPayload, catalogByCompanyPayload } =
        buildClientAssistantAiPayloadData(
          companiesRef.current,
          catalogMapRef.current,
          todayIso,
        );

      const res = await askClientAssistantAi({
        message: trimmed,
        history: nextHistory.slice(0, -1),
        currentDateIso: todayIso,
        clientName: profile?.displayName ?? user?.displayName ?? undefined,
        companies: companiesPayload,
        catalogByCompany: catalogByCompanyPayload,
        clientAppointments: appointments.map((a) => ({
          id: a.id,
          companyName: a.companyName,
          status: a.status,
          requestedDate: a.requestedDate,
          requestedTime: a.requestedTime ?? null,
          proposedDate: a.proposedDate ?? null,
          proposedTime: a.proposedTime ?? null,
          serviceName: a.serviceName ?? null,
          clientReminder30mEnabled: Boolean(a.clientReminder30mEnabled),
        })),
      });

      if (res.reminderAction && user) {
        const target = appointments.find((a) => a.id === res.reminderAction?.appointmentId);
        if (target && Boolean(target.clientReminder30mEnabled) !== res.reminderAction.enabled) {
          await setClientAppointmentReminder30m(
            target,
            user.uid,
            res.reminderAction.enabled,
          ).catch(() => undefined);
        }
      }

      const assistantId = `a_${Date.now()}`;
      const assistantMsg: ChatItem = {
        id: assistantId,
        role: 'assistant',
        content: res.reply,
        structured: res,
      };
      setMessages((prev) => [...prev, assistantMsg]);

      if (voiceMode || options?.speakReply) {
        void playMessageAudio(assistantId, res.reply);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('assistant.assistantError'));
    } finally {
      setLoading(false);
    }
  };

  const startVoiceRecording = async () => {
    if (isRecording || transcribing || loading) return;
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setError(t('assistant.micBlocked'));
      return;
    }

    stopAudioPlayback();
    setError(null);
    cancelRecordingRef.current = false;

    try {
      const stream = await acquireMicrophoneStreamOnce();
      setMicActivated(true);

      const preferredMime = pickSupportedAudioMimeType();
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      audioChunksRef.current = [];
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const wasCancelled = cancelRecordingRef.current;
        const mimeType = recorder.mimeType || preferredMime || 'audio/webm';
        const chunks = [...audioChunksRef.current];
        cleanupRecorderResources();
        setIsRecording(false);
        setRecordingSeconds(0);

        if (wasCancelled || chunks.length === 0) return;

        const blob = new Blob(chunks, { type: mimeType });
        if (blob.size < 400) {
          setError(t('assistant.audioTooShort'));
          return;
        }

        setTranscribing(true);
        try {
          const base64 = await blobToBase64(blob);
          const { text } = await transcribeAudioAi({
            audioBase64: base64,
            mimeType: mimeType.split(';')[0] || 'audio/webm',
          });
          if (!text.trim()) {
            setError(t('assistant.transcribeError'));
            return;
          }
          await sendPrompt(text.trim(), { speakReply: true, isVoiceInput: true });
        } catch (err) {
          setError(err instanceof Error ? err.message : t('assistant.transcribeError'));
        } finally {
          setTranscribing(false);
        }
      };

      recorder.start(250);
      setIsRecording(true);
      setRecordingSeconds(0);
      recordTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch {
      cleanupRecorderResources();
      setIsRecording(false);
      setMicActivated(false);
      setError(t('assistant.micBlocked'));
    }
  };

  const stopAndSendRecording = () => {
    if (!mediaRecorderRef.current || mediaRecorderRef.current.state === 'inactive') return;
    cancelRecordingRef.current = false;
    mediaRecorderRef.current.stop();
  };

  const cancelVoiceRecording = () => {
    cancelRecordingRef.current = true;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    } else {
      cleanupRecorderResources();
      setIsRecording(false);
      setRecordingSeconds(0);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendPrompt(input);
  };

  const applyDraftAndGo = (draft: ClientAssistantBookingDraft) => {
    onUseBookingDraft(draft);
    navigate('/client');
  };

  const isFreshConversation = messages.length === 0;

  return (
    <Layout
      space="client"
      currentPath={currentPath}
      navigate={navigate}
      hideShellSubheader
    >
      <div className="mx-auto max-w-[960px]">
        <section className="flex flex-col overflow-hidden rounded-[32px] border border-[#dce8d4] bg-gradient-to-b from-[#f9fcf8] via-[#f3f8f0] to-[#e6f7d2] shadow-sm">
          {/* Top Floating Pill Navigation */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 pt-4 pb-2 sm:px-6 sm:pt-5">
            <button
              type="button"
              onClick={() => navigate('/client')}
              aria-label={t('header.back')}
              className="grid size-10 shrink-0 place-items-center rounded-full border border-[#e1eae0] bg-white text-[#181b18] shadow-2xs transition-colors hover:bg-[#edf9df]"
            >
              <ArrowLeft size={17} className="rtl:rotate-180" aria-hidden="true" />
            </button>

            <div className="inline-flex items-center gap-2 rounded-full border border-[#e1eae0] bg-white px-4 py-1.5 shadow-2xs">
              <span className="grid size-5 place-items-center rounded-full bg-[#a3eb58] text-[#181b18]">
                <Sparkles size={11} aria-hidden="true" />
              </span>
              <span className="display text-xs font-bold tracking-tight text-[#181b18] sm:text-sm">
                {t('nav.assistant')}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const next = !voiceMode;
                  setVoiceMode(next);
                  if (!next) stopAudioPlayback();
                }}
                data-testid="button-ai-voice-mode"
                title={voiceMode ? t('assistant.voiceAutoOnHint') : t('assistant.voiceAutoOffHint')}
                className={`inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-xs font-semibold shadow-2xs transition-colors ${
                  voiceMode
                    ? 'border-[#1c1f1d] bg-[#1c1f1d] text-white'
                    : 'border-[#e1eae0] bg-white text-[#181b18] hover:bg-[#edf9df]'
                }`}
              >
                {voiceMode ? (
                  <Volume2 size={14} className="text-[#a3eb58]" aria-hidden="true" />
                ) : (
                  <VolumeX size={14} className="text-[#5f6c60]" aria-hidden="true" />
                )}
                <span>{t('assistant.voiceMode')}</span>
              </button>

              <select
                aria-label={t('assistant.voiceSelectAria')}
                value={selectedVoice}
                onChange={(e) => setSelectedVoice(e.target.value as TtsVoiceName)}
                data-testid="select-ai-voice"
                className="hidden h-10 rounded-full border border-[#e1eae0] bg-white px-3 text-xs font-semibold text-[#181b18] shadow-2xs outline-none focus:border-[#2f6f1d] sm:inline-flex"
              >
                {VOICE_OPTIONS.map((v) => (
                  <option key={v.id} value={v.id}>
                    {formatTpl(t('assistant.voiceLabelTpl'), { voice: v.label })}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Bot Orb & Crisp Direct Heading */}
          <div
            className={`flex flex-col items-center px-5 text-center transition-all ${
              isFreshConversation ? 'pt-7 pb-5 sm:pt-10 sm:pb-6' : 'pt-3 pb-3'
            }`}
          >
            <RdvProAiBotOrb size={isFreshConversation ? 'lg' : 'md'} />
            <h1
              className={`display font-extrabold tracking-tight text-[#181b18] ${
                isFreshConversation
                  ? 'mt-5 text-2xl sm:text-4xl leading-tight'
                  : 'mt-2.5 text-lg sm:text-xl leading-snug'
              }`}
            >
              {t('assistant.heroLine1')}{' '}
              <span className="block font-semibold text-[#6e7b6f] sm:inline">
                {t('assistant.heroLine2')}
              </span>
            </h1>

            {user && activeClientAppointments.length > 0 && (
              <div
                className="mt-4 flex w-full max-w-[760px] flex-wrap items-center justify-center gap-2 rounded-2xl border border-[#dce8d4] bg-white/85 px-3.5 py-2.5 shadow-2xs"
                data-testid="panel-client-ai-reminders-30m"
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#181b18]">
                  <BellRing size={14} className="shrink-0 text-[#2f6f1d]" aria-hidden="true" />
                  <span>{t('assistant.reminder30mLabel')}</span>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  {activeClientAppointments.slice(0, 3).map((apt) => {
                    const enabled = Boolean(apt.clientReminder30mEnabled);
                    const sent = Boolean(apt.clientReminder30mSentAt);
                    return (
                      <button
                        key={apt.id}
                        type="button"
                        disabled={togglingAptId === apt.id || sent}
                        onClick={async () => {
                          setTogglingAptId(apt.id);
                          try {
                            await setClientAppointmentReminder30m(apt, user.uid, !enabled);
                          } finally {
                            setTogglingAptId(null);
                          }
                        }}
                        data-testid={`button-assistant-toggle-reminder-${apt.id}`}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                          sent || enabled
                            ? 'border-[#cbe8a6] bg-[#edf9df] text-[#2f6f1d] hover:bg-[#e1f5c9]'
                            : 'border-[#e1eae0] bg-white text-[#181b18] hover:bg-[#f3f7f2]'
                        }`}
                      >
                        {sent || enabled ? <BellRing size={11} /> : <Bell size={11} />}
                        <span>
                          {apt.companyName} · {timeLabel(apt.proposedTime ?? apt.requestedTime)} —{' '}
                          {sent
                            ? t('assistant.reminderNotified')
                            : enabled
                              ? t('assistant.reminderActive')
                              : t('assistant.reminderActivate')}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Conversation Thread (empty on fresh screen — zero verbose onboarding paragraphs) */}
          <div
            className={`flex-1 space-y-4 overflow-y-auto px-4 sm:px-6 ${
              isFreshConversation && !loading && !transcribing ? 'min-h-[80px] py-1' : 'min-h-[260px] max-h-[500px] py-3'
            }`}
            data-testid="client-ai-chat-thread"
          >
            {messages.map((msg) => {
              const isPlayingThis = playingMessageId === msg.id;
              const isSynthThis = synthesizingMessageId === msg.id;

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-[#1c1f1d] text-white shadow-xs'
                        : 'border border-[#e1eae0] bg-white/95 text-[#181b18] shadow-2xs'
                    }`}
                  >
                    {msg.role === 'user' && msg.isVoiceInput && (
                      <span className="mb-1 inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-[#a3eb58]">
                        <Mic size={10} aria-hidden="true" />
                        <span>{t('assistant.voiceTag')}</span>
                      </span>
                    )}
                    <p className="whitespace-pre-line">{msg.content}</p>

                    {msg.role === 'assistant' && (
                      <div className="mt-2.5 flex items-center justify-end border-t border-[#eef3eb] pt-2">
                        <button
                          type="button"
                          disabled={isSynthThis}
                          onClick={() => void playMessageAudio(msg.id, msg.content)}
                          data-testid="button-ai-play-audio"
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                            isPlayingThis
                              ? 'border-[#1c1f1d] bg-[#1c1f1d] text-white'
                              : 'border-[#cbe8a6] bg-[#edf9df] text-[#2f6f1d] hover:bg-[#dff4c4]'
                          } disabled:opacity-60`}
                        >
                          {isSynthThis ? (
                            <Loader2 size={12} className="animate-spin" aria-hidden="true" />
                          ) : isPlayingThis ? (
                            <Square size={10} fill="currentColor" aria-hidden="true" />
                          ) : (
                            <Volume2 size={12} aria-hidden="true" />
                          )}
                          <span>
                            {isSynthThis
                              ? t('assistant.audioLoading')
                              : isPlayingThis
                                ? t('assistant.audioStop')
                                : t('assistant.audioListen')}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Structured AI Assistance Outputs */}
                  {msg.role === 'assistant' && msg.structured && (
                    <div className="mt-2.5 w-full max-w-[95%] space-y-2.5">
                      {msg.structured.formulatedReason && (
                        <div className="rounded-2xl border border-[#cbe8a6] bg-[#edf9df] p-3.5 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-bold text-[#2f6f1d]">
                              {t('assistant.structuredReason')}
                            </span>
                            {msg.structured.detectedUrgency && (
                              <span className="font-semibold text-[#181b18]">
                                {t('assistant.priorityLabel')}{' '}
                                {translateUrgency(msg.structured.detectedUrgency, language)}
                              </span>
                            )}
                          </div>
                          <p className="mt-1.5 text-[#181b18] leading-relaxed">
                            « {msg.structured.formulatedReason} »
                          </p>
                        </div>
                      )}

                      {msg.structured.recommendedCompanies.length > 0 && (
                        <div className="grid gap-2 sm:grid-cols-2">
                          {msg.structured.recommendedCompanies.map((comp) => {
                            const matchedFull = companies.find((c) => c.id === comp.companyId);
                            const hasGeo =
                              matchedFull &&
                              Number.isFinite(matchedFull.latitude) &&
                              Number.isFinite(matchedFull.longitude);
                            return (
                              <div
                                key={comp.companyId}
                                className="flex flex-col justify-between rounded-2xl border border-[#e1eae0] bg-white p-3.5 text-xs shadow-2xs"
                              >
                                <div>
                                  <div className="flex items-start justify-between gap-2">
                                    <p className="font-bold text-[#181b18]">{comp.companyName}</p>
                                    <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] font-semibold text-amber-700 tabular-nums">
                                      <Star size={11} fill="currentColor" aria-hidden="true" />
                                      {comp.rating.toFixed(1)}
                                    </span>
                                  </div>
                                  <p className="mt-0.5 text-[11px] text-[#5f6c60]">
                                    {comp.sector} ·{' '}
                                    {matchedFull
                                      ? `${matchedFull.locality || matchedFull.city}${
                                          matchedFull.country ? `, ${matchedFull.country}` : ''
                                        }`
                                      : comp.city}
                                  </p>
                                  {matchedFull?.address && (
                                    <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#5f6c60]">
                                      <MapPin size={10} className="shrink-0 text-[#2f6f1d]" aria-hidden="true" />
                                      <span className="truncate">{matchedFull.address}</span>
                                    </p>
                                  )}
                                  {comp.matchedServiceTitle && (
                                    <p className="mt-1 font-semibold text-[#2f6f1d]">
                                      {comp.matchedServiceTitle}
                                      {comp.matchedStaffName ? ` · ${comp.matchedStaffName}` : ''}
                                    </p>
                                  )}
                                  {!comp.matchedServiceTitle && comp.matchedStaffName && (
                                    <p className="mt-1 font-semibold text-[#2f6f1d]">
                                      {comp.matchedStaffName}
                                    </p>
                                  )}
                                  <p className="mt-1.5 text-[#5f6c60] leading-snug">
                                    {comp.reason}
                                  </p>
                                </div>
                                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const tomorrowIso = new Date(Date.now() + 86_400_000)
                                        .toISOString()
                                        .slice(0, 10);
                                      const fallbackDate =
                                        matchedFull && !isWorkingDay(tomorrowIso, matchedFull.openingDays)
                                          ? findNextWorkingDateIso(tomorrowIso, matchedFull.openingDays)
                                          : tomorrowIso;
                                      applyDraftAndGo({
                                        companyId: comp.companyId,
                                        serviceId: comp.matchedServiceId,
                                        staffId:
                                          comp.matchedStaffId ??
                                          msg.structured?.bookingDraft?.staffId ??
                                          null,
                                        date: msg.structured?.bookingDraft?.date ?? fallbackDate,
                                        time:
                                          msg.structured?.bookingDraft?.time ??
                                          matchedFull?.openingTime ??
                                          '10:00',
                                        reason:
                                          msg.structured?.formulatedReason ??
                                          msg.structured?.bookingDraft?.reason ??
                                          comp.reason,
                                        urgency: msg.structured?.detectedUrgency ?? 'normal',
                                      });
                                    }}
                                    className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#a3eb58] px-3.5 text-xs font-bold text-[#181b18] transition-colors hover:bg-[#93df46]"
                                  >
                                    <span>{t('assistant.chooseStructure')}</span>
                                    <ArrowRight size={13} className="rtl:rotate-180" aria-hidden="true" />
                                  </button>
                                  {hasGeo && (
                                    <a
                                      href={buildGoogleMapsDirectionsUrl(
                                        matchedFull.latitude,
                                        matchedFull.longitude,
                                      )}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      title={t('assistant.mapsDirections')}
                                      className="inline-flex h-9 items-center gap-1 rounded-full border border-[#cbe8a6] bg-[#edf9df] px-3 text-[11px] font-bold text-[#2f6f1d] hover:bg-[#dff4c4]"
                                    >
                                      <Navigation size={12} aria-hidden="true" />
                                      <span>Maps</span>
                                    </a>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {msg.structured.suggestedSlots.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {msg.structured.suggestedSlots.map((slot, idx) => (
                            <button
                              key={`${slot.companyId}-${slot.date}-${slot.time}-${idx}`}
                              type="button"
                              onClick={() =>
                                applyDraftAndGo({
                                  companyId: slot.companyId,
                                  serviceId: slot.serviceId,
                                  staffId:
                                    slot.staffId ?? msg.structured?.bookingDraft?.staffId ?? null,
                                  date: slot.date,
                                  time: slot.time,
                                  reason:
                                    msg.structured?.formulatedReason ??
                                    msg.structured?.bookingDraft?.reason ??
                                    `${t('assistant.defaultReadyReason')} (${slot.label})`,
                                  urgency: msg.structured?.detectedUrgency ?? 'normal',
                                })
                              }
                              className="inline-flex items-center gap-2 rounded-full border border-[#cbe8a6] bg-white px-3.5 py-2 text-start text-xs font-semibold text-[#181b18] transition-colors hover:bg-[#edf9df]"
                            >
                              <AppCalendarIcon size={13} className="text-[#181b18]" />
                              <span className="font-mono tabular-nums">
                                {dateLabel(slot.date, locale)} · {timeLabel(slot.time)}
                              </span>
                              <span className="text-[#5f6c60]">
                                — {slot.companyName}
                                {slot.staffName ? ` (${slot.staffName})` : ''}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}

                      {msg.structured.reminderAction && (
                        <div
                          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#cbe8a6] bg-[#edf9df] px-3.5 py-2.5 text-xs"
                          data-testid="card-ai-reminder-action"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-[#2f6f1d]">
                              {msg.structured.reminderAction.enabled
                                ? t('assistant.reminderScheduled')
                                : t('assistant.reminderDisabled')}
                            </p>
                            <p className="mt-0.5 text-[#181b18]">
                              {msg.structured.reminderAction.companyName} ·{' '}
                              {dateLabel(msg.structured.reminderAction.date, locale)} ·{' '}
                              {timeLabel(msg.structured.reminderAction.time)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => navigate('/client/messages')}
                            className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full bg-[#1c1f1d] px-3.5 text-xs font-semibold text-white hover:bg-[#2c312e]"
                          >
                            <BellRing size={12} aria-hidden="true" />
                            <span>{t('assistant.openMessaging')}</span>
                          </button>
                        </div>
                      )}

                      {msg.structured.bookingDraft && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50/85 px-3.5 py-2.5 text-xs">
                          <span className="font-semibold text-amber-950">
                            {t('assistant.requestReady')} ({dateLabel(msg.structured.bookingDraft.date, locale)} ·{' '}
                            {timeLabel(msg.structured.bookingDraft.time)})
                          </span>
                          <button
                            type="button"
                            onClick={() => applyDraftAndGo(msg.structured!.bookingDraft!)}
                            data-testid="button-apply-ai-booking-draft"
                            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#1c1f1d] px-3.5 text-xs font-semibold text-white hover:bg-[#2c312e]"
                          >
                            <CheckCircle2 size={13} aria-hidden="true" />
                            <span>{t('assistant.prefillRequest')}</span>
                          </button>
                        </div>
                      )}

                      {msg.structured.quickReplies.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {msg.structured.quickReplies.map((qr) => (
                            <button
                              key={qr}
                              type="button"
                              disabled={loading}
                              onClick={() => void sendPrompt(qr)}
                              className="rounded-full border border-[#e1eae0] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#2f6f1d] transition-colors hover:border-[#a3eb58] hover:bg-[#edf9df] disabled:opacity-50"
                            >
                              {qr}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {transcribing && (
              <div className="inline-flex items-center gap-2 rounded-full border border-[#cbe8a6] bg-[#edf9df] px-3.5 py-2 text-xs font-semibold text-[#2f6f1d] shadow-2xs">
                <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                <span>{t('assistant.transcribing')}</span>
              </div>
            )}

            {loading && (
              <div className="inline-flex items-center gap-2 rounded-full border border-[#e1eae0] bg-white px-3.5 py-2 text-xs text-[#5f6c60] shadow-2xs">
                <Loader2 size={14} className="animate-spin text-[#2f6f1d]" aria-hidden="true" />
                <span>{t('assistant.thinking')}</span>
              </div>
            )}
            <div ref={scrollEndRef} />
          </div>

          {error && (
            <div className="mx-4 mb-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-destructive sm:mx-6">
              {error}
            </div>
          )}

          {/* Compact Horizontal Prompt Chips */}
          <div className="px-4 pt-2 sm:px-6">
            <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
              {starterPromptItems.map(({ shortLabel, prompt, chipClass, Icon }) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={loading || transcribing || isRecording}
                  onClick={() => void sendPrompt(prompt)}
                  title={prompt}
                  className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-[#e1eae0] bg-white py-1.5 ps-1.5 pe-3.5 text-xs font-semibold text-[#181b18] shadow-2xs transition-colors hover:border-[#a3eb58] hover:bg-[#edf9df]/60 disabled:opacity-50"
                >
                  <span className={`grid size-6 place-items-center rounded-full ${chipClass}`}>
                    <Icon size={13} aria-hidden="true" />
                  </span>
                  <span>{shortLabel}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Floating White Rounded Composer Card with Voice Communication */}
          <div className="px-4 pb-4 pt-1 sm:px-6 sm:pb-6">
            <form
              onSubmit={handleSubmit}
              className="rounded-[26px] border border-[#dce8d4] bg-white p-3.5 shadow-sm"
            >
              {isRecording ? (
                <div
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#cbe8a6] bg-[#edf9df] px-3.5 py-2.5"
                  data-testid="panel-ai-voice-recording"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-8 place-items-center rounded-full bg-[#1c1f1d] text-[#a3eb58]">
                      <Mic size={15} className="animate-pulse" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-[#181b18]">
                        {t('assistant.recordingNow')}
                      </p>
                      <p className="font-mono text-[11px] font-semibold text-[#2f6f1d] tabular-nums">
                        {formatTimerSeconds(recordingSeconds)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={cancelVoiceRecording}
                      className="inline-flex h-9 items-center gap-1 rounded-full border border-[#e1eae0] bg-white px-3 text-xs font-semibold text-[#181b18] hover:bg-muted"
                    >
                      <X size={13} aria-hidden="true" />
                      <span>{t('common.cancel')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={stopAndSendRecording}
                      data-testid="button-ai-voice-stop-send"
                      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1c1f1d] px-4 text-xs font-bold text-white hover:bg-[#2c312e]"
                    >
                      <Send size={12} aria-hidden="true" />
                      <span>{t('assistant.sendAudio')}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2.5 px-1">
                    <PenLine size={16} className="shrink-0 text-[#768277]" aria-hidden="true" />
                    <input
                      type="text"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      placeholder={t('assistant.inputPlaceholder')}
                      data-testid="input-client-assistant"
                      className="h-9 min-w-0 flex-1 bg-transparent text-sm text-[#181b18] placeholder:text-[#768277] outline-none"
                    />
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#eef3eb] pt-2.5">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => navigate('/client')}
                        title={t('assistant.newRequestOnBook')}
                        aria-label={t('assistant.newRequestOnBook')}
                        className="grid size-9 place-items-center rounded-full border border-[#e1eae0] bg-[#f8faf7] text-[#181b18] transition-colors hover:bg-[#edf9df]"
                      >
                        <Plus size={16} aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        disabled={loading || transcribing}
                        onClick={() => void startVoiceRecording()}
                        data-testid="button-ai-voice-record"
                        aria-label={t('nav.assistant')}
                        title={
                          micActivated
                            ? t('assistant.micActive')
                            : t('assistant.audioLabel')
                        }
                        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#cbe8a6] bg-[#edf9df] px-3.5 text-xs font-bold text-[#2f6f1d] transition-colors hover:bg-[#dff4c4] disabled:opacity-50"
                      >
                        <Mic size={14} aria-hidden="true" />
                        <span>{micActivated ? t('assistant.micActive') : t('assistant.audioLabel')}</span>
                      </button>

                      {micActivated && (
                        <button
                          type="button"
                          onClick={() => {
                            releaseMicrophoneStream();
                            setMicActivated(false);
                          }}
                          data-testid="button-ai-voice-release"
                          title={t('assistant.micReleaseTitle')}
                          aria-label={t('assistant.micReleaseTitle')}
                          className="grid size-9 place-items-center rounded-full border border-[#e1eae0] bg-[#f8faf7] text-[#5f6c60] transition-colors hover:bg-red-50 hover:text-destructive"
                        >
                          <MicOff size={14} aria-hidden="true" />
                        </button>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={loading || transcribing || input.trim().length < 2}
                      data-testid="button-send-client-assistant"
                      aria-label={t('messages.send')}
                      className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-[#a3eb58] text-[#181b18] shadow-2xs transition-colors hover:bg-[#93df46] disabled:opacity-45"
                    >
                      <Send size={16} className="rtl:-scale-x-100" aria-hidden="true" />
                    </button>
                  </div>
                </>
              )}
            </form>
          </div>
        </section>
      </div>
    </Layout>
  );
}
