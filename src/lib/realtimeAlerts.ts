import type { Appointment, AppointmentUrgency } from '../types.ts';
import { getActiveStoredLanguage } from './appPreferences.ts';
import type { AppLanguage } from './i18n.ts';

export interface RealtimeAlertItem {
  appointment: Appointment;
  receivedAtIso: string;
  read: boolean;
}

export interface SnapshotDiffResult {
  nextInitializedCompanyId: string;
  nextSeenIds: Set<string>;
  newlyArrived: Appointment[];
}

export type NotificationSoundPreset =
  | 'chime'
  | 'urgent_pulse'
  | 'clinical_bell'
  | 'radar_ping';

export interface NotificationSoundPresetInfo {
  id: NotificationSoundPreset;
  label: string;
  description: string;
}

export const NOTIFICATION_SOUND_PRESETS: NotificationSoundPresetInfo[] = [
  {
    id: 'chime',
    label: 'Carillon doux',
    description: 'Deux notes posées pour les nouvelles demandes standard.',
  },
  {
    id: 'urgent_pulse',
    label: 'Alerte urgente',
    description: 'Triple impulsion ascendante haute visibilité sonore.',
  },
  {
    id: 'clinical_bell',
    label: 'Clochette cabinet',
    description: 'Son cristallin inspiré des accueils médicaux.',
  },
  {
    id: 'radar_ping',
    label: 'Signal radar',
    description: 'Double bip net et bref pour environnement bruyant.',
  },
];

export interface NotificationPreferences {
  soundEnabled: boolean;
  soundPreset: NotificationSoundPreset;
  escalateUrgentSound: boolean;
  volume: number; // 0.2 .. 1.0
  browserPushEnabled: boolean;
  urgentOnlyPush: boolean;
}

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  soundEnabled: true,
  soundPreset: 'chime',
  escalateUrgentSound: true,
  volume: 0.8,
  browserPushEnabled: true,
  urgentOnlyPush: false,
};

const STORAGE_KEY_PREFS = 'rdvpro_notif_prefs_v1';
const STORAGE_KEY_DISMISSED_NOTIFS_PREFIX = 'rdvpro_dismissed_notifs_v1_';
const STORAGE_KEY_DISMISSED_THREADS_PREFIX = 'rdvpro_dismissed_threads_v1_';
export const DISMISSED_NOTIFS_CHANGED_EVENT = 'rdvpro:dismissed-notifs-changed';

export function getAppointmentNotificationKey(
  apt: Pick<Appointment, 'id' | 'status'>,
): string {
  return `${apt.id}:${apt.status}`;
}

export function getMessageThreadDismissKey(
  appointmentId: string,
  latestMessageId?: string | null,
): string {
  return `${appointmentId}:${latestMessageId || 'empty'}`;
}

function loadUidKeySet(storageKey: string): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((v): v is string => typeof v === 'string'));
  } catch {
    return new Set();
  }
}

function saveUidKeySet(storageKey: string, keys: Set<string>, uid: string): void {
  if (typeof window === 'undefined') return;
  try {
    const arr = Array.from(keys).slice(-500);
    localStorage.setItem(storageKey, JSON.stringify(arr));
    window.dispatchEvent(
      new CustomEvent(DISMISSED_NOTIFS_CHANGED_EVENT, { detail: { uid } }),
    );
  } catch {
    // Ignore storage quota or sandbox restrictions
  }
}

export function loadDismissedNotificationKeys(uid: string | null | undefined): Set<string> {
  if (!uid) return new Set();
  return loadUidKeySet(`${STORAGE_KEY_DISMISSED_NOTIFS_PREFIX}${uid}`);
}

export function dismissNotificationKeys(
  uid: string | null | undefined,
  keysToAdd: string[],
): Set<string> {
  if (!uid) return new Set();
  const storageKey = `${STORAGE_KEY_DISMISSED_NOTIFS_PREFIX}${uid}`;
  const next = loadUidKeySet(storageKey);
  for (const key of keysToAdd) {
    if (key) next.add(key);
  }
  saveUidKeySet(storageKey, next, uid);
  return next;
}

export function loadDismissedMessageThreads(uid: string | null | undefined): Set<string> {
  if (!uid) return new Set();
  return loadUidKeySet(`${STORAGE_KEY_DISMISSED_THREADS_PREFIX}${uid}`);
}

export function dismissMessageThreads(
  uid: string | null | undefined,
  threadKeysToAdd: string[],
): Set<string> {
  if (!uid) return new Set();
  const storageKey = `${STORAGE_KEY_DISMISSED_THREADS_PREFIX}${uid}`;
  const next = loadUidKeySet(storageKey);
  for (const key of threadKeysToAdd) {
    if (key) next.add(key);
  }
  saveUidKeySet(storageKey, next, uid);
  return next;
}

const VALID_PRESETS = new Set<NotificationSoundPreset>([
  'chime',
  'urgent_pulse',
  'clinical_bell',
  'radar_ping',
]);

export function sanitizeNotificationPreferences(
  raw: Partial<NotificationPreferences> | null | undefined,
): NotificationPreferences {
  const preset =
    raw?.soundPreset && VALID_PRESETS.has(raw.soundPreset)
      ? raw.soundPreset
      : DEFAULT_NOTIFICATION_PREFERENCES.soundPreset;
  const volNum = Number(raw?.volume);
  const volume = Number.isFinite(volNum)
    ? Math.min(1, Math.max(0.2, Math.round(volNum * 100) / 100))
    : DEFAULT_NOTIFICATION_PREFERENCES.volume;

  return {
    soundEnabled:
      typeof raw?.soundEnabled === 'boolean'
        ? raw.soundEnabled
        : DEFAULT_NOTIFICATION_PREFERENCES.soundEnabled,
    soundPreset: preset,
    escalateUrgentSound:
      typeof raw?.escalateUrgentSound === 'boolean'
        ? raw.escalateUrgentSound
        : DEFAULT_NOTIFICATION_PREFERENCES.escalateUrgentSound,
    volume,
    browserPushEnabled:
      typeof raw?.browserPushEnabled === 'boolean'
        ? raw.browserPushEnabled
        : DEFAULT_NOTIFICATION_PREFERENCES.browserPushEnabled,
    urgentOnlyPush:
      typeof raw?.urgentOnlyPush === 'boolean'
        ? raw.urgentOnlyPush
        : DEFAULT_NOTIFICATION_PREFERENCES.urgentOnlyPush,
  };
}

export function loadNotificationPreferences(): NotificationPreferences {
  if (typeof window === 'undefined') return DEFAULT_NOTIFICATION_PREFERENCES;
  try {
    const saved = localStorage.getItem(STORAGE_KEY_PREFS);
    if (saved) {
      return sanitizeNotificationPreferences(
        JSON.parse(saved) as Partial<NotificationPreferences>,
      );
    }
    const legacySound = localStorage.getItem('rdvpro_alert_sound');
    if (legacySound === 'false') {
      return { ...DEFAULT_NOTIFICATION_PREFERENCES, soundEnabled: false };
    }
    return DEFAULT_NOTIFICATION_PREFERENCES;
  } catch {
    return DEFAULT_NOTIFICATION_PREFERENCES;
  }
}

export function saveNotificationPreferences(prefs: NotificationPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    const clean = sanitizeNotificationPreferences(prefs);
    localStorage.setItem(STORAGE_KEY_PREFS, JSON.stringify(clean));
  } catch {
    // Ignore storage quota or sandbox restrictions
  }
}

export function isUrgentPriority(urgency: AppointmentUrgency): boolean {
  return urgency === 'emergency' || urgency === 'high';
}

export function resolveSoundPresetForUrgency(
  prefs: NotificationPreferences,
  urgency: AppointmentUrgency,
): NotificationSoundPreset {
  if (prefs.escalateUrgentSound && isUrgentPriority(urgency)) {
    return 'urgent_pulse';
  }
  return prefs.soundPreset;
}

export function shouldSendBrowserPushForAppointment(
  prefs: NotificationPreferences,
  apt: Pick<Appointment, 'urgency'>,
): boolean {
  if (!prefs.browserPushEnabled) return false;
  if (prefs.urgentOnlyPush && !isUrgentPriority(apt.urgency)) return false;
  return true;
}

/**
 * Pure, idempotent diff detector for Firestore appointment snapshots.
 * - On the initial snapshot for a company, records baseline IDs without firing alerts.
 * - On subsequent real-time snapshots, returns newly arrived `pending` appointments.
 */
export function detectNewPendingAppointments(params: {
  companyId: string;
  rows: Appointment[];
  initializedCompanyId: string | null;
  seenIds: Set<string>;
}): SnapshotDiffResult {
  const { companyId, rows, initializedCompanyId, seenIds } = params;
  const nextSeenIds = new Set<string>();

  if (initializedCompanyId !== companyId) {
    for (const row of rows) {
      nextSeenIds.add(row.id);
    }
    return {
      nextInitializedCompanyId: companyId,
      nextSeenIds,
      newlyArrived: [],
    };
  }

  for (const id of seenIds) {
    nextSeenIds.add(id);
  }

  const newlyArrived: Appointment[] = [];
  for (const row of rows) {
    if (!seenIds.has(row.id)) {
      nextSeenIds.add(row.id);
      if (row.status === 'pending') {
        newlyArrived.push(row);
      }
    }
  }

  return {
    nextInitializedCompanyId: companyId,
    nextSeenIds,
    newlyArrived,
  };
}

interface ToneNote {
  freq: number;
  start: number;
  duration: number;
  type: OscillatorType;
  gainPeak: number;
}

function getNotesForPreset(
  preset: NotificationSoundPreset,
  volume: number,
): ToneNote[] {
  const v = Math.min(1, Math.max(0.2, volume));
  const peak = 0.14 * v;

  switch (preset) {
    case 'urgent_pulse':
      return [
        { freq: 880, start: 0, duration: 0.11, type: 'triangle', gainPeak: peak * 1.15 },
        { freq: 1174.66, start: 0.12, duration: 0.11, type: 'triangle', gainPeak: peak * 1.2 },
        { freq: 1479.98, start: 0.24, duration: 0.18, type: 'triangle', gainPeak: peak * 1.25 },
        { freq: 1479.98, start: 0.46, duration: 0.22, type: 'triangle', gainPeak: peak * 1.2 },
      ];
    case 'clinical_bell':
      return [
        { freq: 1046.5, start: 0, duration: 0.22, type: 'sine', gainPeak: peak },
        { freq: 1567.98, start: 0.04, duration: 0.34, type: 'sine', gainPeak: peak * 0.75 },
      ];
    case 'radar_ping':
      return [
        { freq: 1318.51, start: 0, duration: 0.09, type: 'square', gainPeak: peak * 0.6 },
        { freq: 1318.51, start: 0.16, duration: 0.14, type: 'square', gainPeak: peak * 0.7 },
      ];
    case 'chime':
    default:
      return [
        { freq: 880, start: 0, duration: 0.14, type: 'sine', gainPeak: peak },
        { freq: 1174.66, start: 0.12, duration: 0.24, type: 'sine', gainPeak: peak },
      ];
  }
}

export function playNotificationSound(
  preset: NotificationSoundPreset = 'chime',
  volume = 0.8,
): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;

    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => undefined);
    }
    const now = ctx.currentTime;
    const notes = getNotesForPreset(preset, volume);

    for (const note of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = note.type;
      osc.frequency.setValueAtTime(note.freq, now + note.start);

      gain.gain.setValueAtTime(0.0005, now + note.start);
      gain.gain.exponentialRampToValueAtTime(
        Math.max(0.005, note.gainPeak),
        now + note.start + 0.02,
      );
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        now + note.start + note.duration,
      );

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + note.start);
      osc.stop(now + note.start + note.duration + 0.02);
    }

    setTimeout(() => {
      void ctx.close().catch(() => undefined);
    }, 900);
    return true;
  } catch {
    return false;
  }
}

export function playNotificationChime(): boolean {
  return playNotificationSound('chime', 0.8);
}

export function getBrowserNotificationPermission():
  | NotificationPermission
  | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

const BROWSER_NOTIF_STRINGS: Record<
  AppLanguage,
  {
    emergency: string;
    high: string;
    normal: string;
    flexibleTime: string;
    testTitle: string;
    testBody: string;
    reminderTitle: (mins: number, company: string) => string;
    reminderBody: (service: string | null | undefined, time: string) => string;
    msgTitle: (sender: string) => string;
  }
> = {
  fr: {
    emergency: 'URGENCE CRITIQUE',
    high: 'DEMANDE PRIORITAIRE',
    normal: 'Nouvelle demande RDV',
    flexibleTime: 'Horaire libre',
    testTitle: 'Test alerte urgente',
    testBody: 'Les notifications push navigateur et votre sonnerie personnalisée sont prêts.',
    reminderTitle: (m, c) => `Rappel RDV dans ${m} min · ${c}`,
    reminderBody: (s, t) => `${s ?? 'Votre rendez-vous'} débute à ${t || 'bientôt'}. Consultez votre messagerie RDV Pro.`,
    msgTitle: (s) => `Nouveau message · ${s}`,
  },
  en: {
    emergency: 'CRITICAL URGENCY',
    high: 'PRIORITY REQUEST',
    normal: 'New appointment request',
    flexibleTime: 'Flexible time',
    testTitle: 'Urgent alert test',
    testBody: 'Browser push notifications and your custom ringtone are ready.',
    reminderTitle: (m, c) => `Appointment reminder in ${m} min · ${c}`,
    reminderBody: (s, t) => `${s ?? 'Your appointment'} starts at ${t || 'soon'}. Open RDV Pro Messages.`,
    msgTitle: (s) => `New message · ${s}`,
  },
  ar: {
    emergency: 'طوارئ قصوى',
    high: 'طلب ذو أولوية',
    normal: 'طلب موعد جديد',
    flexibleTime: 'وقت مرن',
    testTitle: 'اختبار التنبيه العاجل',
    testBody: 'إشعارات المتصفح ونغمة التنبيه المخصصة جاهزة.',
    reminderTitle: (m, c) => `تذكير بالموعد خلال ${m} دقيقة · ${c}`,
    reminderBody: (s, t) => `${s ?? 'موعدك'} يبدأ عند ${t || 'قريبًا'}. راجع رسائل RDV Pro.`,
    msgTitle: (s) => `رسالة جديدة · ${s}`,
  },
  zh: {
    emergency: '紧急预约',
    high: '优先请求',
    normal: '新预约请求',
    flexibleTime: '时间灵活',
    testTitle: '紧急提醒测试',
    testBody: '浏览器推送通知与自定义提示音已就绪。',
    reminderTitle: (m, c) => `${m} 分钟后预约提醒 · ${c}`,
    reminderBody: (s, t) => `${s ?? '您的预约'} 将于 ${t || '稍后'} 开始。请查看 RDV Pro 消息。`,
    msgTitle: (s) => `新消息 · ${s}`,
  },
  es: {
    emergency: 'URGENCIA CRÍTICA',
    high: 'SOLICITUD PRIORITARIA',
    normal: 'Nueva solicitud de cita',
    flexibleTime: 'Horario libre',
    testTitle: 'Prueba de alerta urgente',
    testBody: 'Las notificaciones push del navegador y tu tono personalizado están listos.',
    reminderTitle: (m, c) => `Recordatorio de cita en ${m} min · ${c}`,
    reminderBody: (s, t) => `${s ?? 'Tu cita'} comienza a las ${t || 'pronto'}. Revisa tus mensajes en RDV Pro.`,
    msgTitle: (s) => `Nuevo mensaje · ${s}`,
  },
};

export function sendBrowserNotification(
  apt: Appointment,
  onClickNavigate?: () => void,
): boolean {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission !== 'granted') {
    return false;
  }
  try {
    const loc = BROWSER_NOTIF_STRINGS[getActiveStoredLanguage()] ?? BROWSER_NOTIF_STRINGS.fr;
    const urgent = isUrgentPriority(apt.urgency);
    const titlePrefix =
      apt.urgency === 'emergency'
        ? loc.emergency
        : apt.urgency === 'high'
          ? loc.high
          : loc.normal;

    const notif = new Notification(`${titlePrefix} · ${apt.companyName}`, {
      body: `${apt.clientName} — ${apt.requestedDate} ${apt.requestedTime ?? loc.flexibleTime} : ${apt.reason}`,
      tag: `rdvpro-apt-${apt.id}`,
      requireInteraction: urgent,
    });
    if (onClickNavigate) {
      notif.onclick = () => {
        window.focus();
        onClickNavigate();
        notif.close();
      };
    }
    return true;
  } catch {
    return false;
  }
}

export function sendTestBrowserNotification(companyName: string): boolean {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission !== 'granted') {
    return false;
  }
  try {
    const loc = BROWSER_NOTIF_STRINGS[getActiveStoredLanguage()] ?? BROWSER_NOTIF_STRINGS.fr;
    const notif = new Notification(`${loc.testTitle} · ${companyName}`, {
      body: loc.testBody,
      tag: 'rdvpro-test-alert',
      requireInteraction: false,
    });
    notif.onclick = () => {
      window.focus();
      notif.close();
    };
    return true;
  } catch {
    return false;
  }
}

export function sendClient30mReminderBrowserNotification(
  apt: Pick<Appointment, 'id' | 'companyName' | 'serviceName' | 'proposedTime' | 'requestedTime'>,
  minutesLeft: number,
  onClickNavigate?: () => void,
): boolean {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission !== 'granted') {
    return false;
  }
  try {
    const loc = BROWSER_NOTIF_STRINGS[getActiveStoredLanguage()] ?? BROWSER_NOTIF_STRINGS.fr;
    const time = (apt.proposedTime ?? apt.requestedTime ?? '').slice(0, 5);
    const rounded = Math.max(1, Math.round(minutesLeft));
    const notif = new Notification(loc.reminderTitle(rounded, apt.companyName), {
      body: loc.reminderBody(apt.serviceName, time),
      tag: `rdvpro-client-30m-${apt.id}`,
      requireInteraction: true,
    });
    notif.onclick = () => {
      window.focus();
      onClickNavigate?.();
      notif.close();
    };
    return true;
  } catch {
    return false;
  }
}

export function sendIncomingMessageBrowserNotification(
  senderName: string,
  messagePreview: string,
  appointmentId: string,
  onClickNavigate?: () => void,
): boolean {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission !== 'granted') {
    return false;
  }
  try {
    const loc = BROWSER_NOTIF_STRINGS[getActiveStoredLanguage()] ?? BROWSER_NOTIF_STRINGS.fr;
    const notif = new Notification(loc.msgTitle(senderName), {
      body: messagePreview.slice(0, 140),
      tag: `rdvpro-msg-${appointmentId}`,
      requireInteraction: false,
    });
    notif.onclick = () => {
      window.focus();
      onClickNavigate?.();
      notif.close();
    };
    return true;
  } catch {
    return false;
  }
}

