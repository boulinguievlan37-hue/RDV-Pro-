import type {
  Appointment,
  AppointmentAnalysis,
  AudioTranscriptionResponse,
  AvailabilityAnalysis,
  ClientAssistantResponse,
  Company,
  CompanyMatchRecommendation,
  CompanyReplySuggestionsResponse,
  MapsGeocodeResult,
  MapsGroundingResponse,
  ReminderEmailDispatchResponse,
  ServiceItem,
  StaffMember,
  TextToSpeechResponse,
  TtsVoiceName,
} from '../types.ts';
import type { AvailabilitySnapshotMetrics } from './availabilityMetrics.ts';
import {
  getActiveStoredCurrency,
  getActiveStoredLanguage,
  getActiveStoredLocale,
} from './appPreferences.ts';
import { translate } from './i18n.ts';

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const friendlyFallback = () =>
    translate(getActiveStoredLanguage(), 'assistant.assistantError');

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(body),
      });

      const contentType = (res.headers.get('content-type') ?? '').toLowerCase();
      const rawText = await res.text();
      const trimmed = rawText.trimStart();
      const looksLikeHtml =
        contentType.includes('text/html') ||
        trimmed.startsWith('<!') ||
        trimmed.toLowerCase().startsWith('<html');

      if (looksLikeHtml || res.status === 502 || res.status === 503 || res.status === 504) {
        if (attempt === 0) {
          await new Promise((resolve) => setTimeout(resolve, 650));
          continue;
        }
        if (looksLikeHtml) {
          throw new Error(friendlyFallback());
        }
      }

      let parsed: unknown = null;
      if (trimmed) {
        try {
          parsed = JSON.parse(rawText);
        } catch {
          if (attempt === 0) {
            await new Promise((resolve) => setTimeout(resolve, 650));
            continue;
          }
          throw new Error(friendlyFallback());
        }
      }

      if (!res.ok) {
        const errPayload = parsed as { error?: string } | null;
        throw new Error(errPayload?.error || friendlyFallback());
      }

      if (parsed === null) {
        throw new Error(friendlyFallback());
      }

      return parsed as T;
    } catch (err) {
      if (attempt === 0 && err instanceof TypeError) {
        await new Promise((resolve) => setTimeout(resolve, 650));
        continue;
      }
      throw err instanceof Error ? err : new Error(friendlyFallback());
    }
  }

  throw new Error(friendlyFallback());
}

export function analyzeAppointmentRequest(input: {
  company: {
    id: string;
    name: string;
    sector: string;
    openingDays: string[];
    openingTime: string;
    closingTime: string;
    averageDuration: number;
  };
  services: ServiceItem[];
  staff: StaffMember[];
  existingSlots: Array<{ date: string; time: string; status: string }>;
  aiInstructions?: string | null;
  aiEnabled?: boolean;
  reason: string;
  requestedDate: string;
  requestedTime?: string | null;
  clientName?: string;
  languageCode?: string;
}): Promise<AppointmentAnalysis> {
  return postJson<AppointmentAnalysis>('/api/appointments/analyze', {
    ...input,
    languageCode: input.languageCode ?? getActiveStoredLanguage(),
  });
}

export function recommendCompanyAi(input: {
  need: string;
  companies: Array<{
    id: string;
    name: string;
    sector: string;
    city: string;
    locality?: string | null;
    country?: string | null;
    address: string;
    publicPhone?: string;
    contactEmail?: string;
    openingDays?: string[];
    openingTime?: string;
    closingTime?: string;
    averageDuration?: number;
    rating?: number;
    reviewCount?: number;
    services?: Array<{
      id: string;
      title: string;
      category: string;
      durationMinutes: number;
      priceAmount: number;
      currency: string;
    }>;
    staff?: Array<{
      id: string;
      displayName: string;
      roleTitle: string;
      specialty: string;
    }>;
  }>;
  languageCode?: string;
}): Promise<CompanyMatchRecommendation> {
  return postJson<CompanyMatchRecommendation>('/api/ai/recommend-company', {
    ...input,
    languageCode: input.languageCode ?? getActiveStoredLanguage(),
  });
}

export function analyzeAvailabilityAi(input: {
  company: {
    id: string;
    name: string;
    sector: string;
    openingDays: string[];
    openingTime: string;
    closingTime: string;
    averageDuration: number;
  };
  staff: StaffMember[];
  services: ServiceItem[];
  snapshot: AvailabilitySnapshotMetrics;
  aiInstructions?: string | null;
  aiEnabled?: boolean;
  languageCode?: string;
}): Promise<AvailabilityAnalysis> {
  return postJson<AvailabilityAnalysis>('/api/ai/analyze-availability', {
    ...input,
    languageCode: input.languageCode ?? getActiveStoredLanguage(),
  });
}

export function askClientAssistantAi(input: {
  message: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  currentDateIso?: string;
  clientName?: string;
  companies: Array<{
    id: string;
    name: string;
    sector: string;
    city: string;
    locality?: string | null;
    country?: string | null;
    address: string;
    publicPhone?: string;
    contactEmail?: string;
    latitude?: number;
    longitude?: number;
    openingDays: string[];
    openingTime: string;
    closingTime: string;
    averageDuration: number;
    rating: number;
    reviewCount: number;
  }>;
  catalogByCompany?: Array<{
    companyId: string;
    services: Array<{
      id: string;
      title: string;
      category: string;
      durationMinutes: number;
      priceAmount: number;
      currency: string;
    }>;
    staff?: Array<{
      id: string;
      displayName: string;
      roleTitle: string;
      specialty: string;
    }>;
    slots: Array<{
      date: string;
      startTime: string;
      endTime: string;
      label: string;
    }>;
    upcomingAvailableDays?: Array<{
      date: string;
      weekday: string;
      availableTimes: string[];
      totalFreeSlots: number;
    }>;
  }>;
  clientAppointments?: Array<{
    id: string;
    companyName: string;
    status: string;
    requestedDate: string;
    requestedTime?: string | null;
    proposedDate?: string | null;
    proposedTime?: string | null;
    serviceName?: string | null;
    clientReminder30mEnabled?: boolean;
  }>;
  languageCode?: string;
}): Promise<ClientAssistantResponse> {
  return postJson<ClientAssistantResponse>('/api/ai/client-assistant', {
    ...input,
    languageCode: input.languageCode ?? getActiveStoredLanguage(),
  });
}

export function suggestCompanyRepliesAi(input: {
  company: {
    id: string;
    name: string;
    sector: string;
    openingTime: string;
    closingTime: string;
    averageDuration: number;
  };
  appointment: {
    id: string;
    clientName: string;
    reason: string;
    status: string;
    urgency: string;
    requestedDate: string;
    requestedTime?: string | null;
    proposedDate?: string | null;
    proposedTime?: string | null;
    serviceName?: string | null;
  };
  messages: Array<{
    senderRole: 'client' | 'company' | 'ai';
    senderName: string;
    body: string;
  }>;
  latestClientQuestion?: string;
  aiInstructions?: string | null;
  aiEnabled?: boolean;
  languageCode?: string;
}): Promise<CompanyReplySuggestionsResponse> {
  return postJson<CompanyReplySuggestionsResponse>('/api/ai/suggest-company-replies', {
    ...input,
    languageCode: input.languageCode ?? getActiveStoredLanguage(),
  });
}

export function sendCompany30mReminderEmailAi(input: {
  company: {
    id: string;
    name: string;
    sector: string;
    city: string;
    address: string;
    publicPhone: string;
    contactEmail: string;
  };
  appointment: {
    id: string;
    clientName: string;
    clientEmail: string;
    serviceName?: string | null;
    staffName?: string | null;
    date: string;
    time: string;
    reason: string;
  };
  reminderTemplate?: {
    subject: string;
    body: string;
  } | null;
  aiInstructions?: string | null;
  aiEnabled?: boolean;
  languageCode?: string;
}): Promise<ReminderEmailDispatchResponse> {
  return postJson<ReminderEmailDispatchResponse>('/api/ai/send-30m-reminder-email', {
    ...input,
    languageCode: input.languageCode ?? getActiveStoredLanguage(),
  });
}

export function transcribeAudioAi(input: {
  audioBase64: string;
  mimeType: string;
  languageCode?: string;
}): Promise<AudioTranscriptionResponse> {
  return postJson<AudioTranscriptionResponse>('/api/ai/transcribe-audio', {
    ...input,
    languageCode: input.languageCode ?? getActiveStoredLanguage(),
  });
}

export function synthesizeSpeechAi(input: {
  text: string;
  voiceName?: TtsVoiceName;
  languageCode?: string;
}): Promise<TextToSpeechResponse> {
  return postJson<TextToSpeechResponse>('/api/ai/text-to-speech', {
    ...input,
    languageCode: input.languageCode ?? getActiveStoredLanguage(),
  });
}

export function geocodeLocation(input: {
  mode: 'forward' | 'reverse';
  address?: string;
  locality?: string;
  city?: string;
  country?: string;
  latitude?: number;
  longitude?: number;
  languageCode?: string;
}): Promise<MapsGeocodeResult> {
  return postJson<MapsGeocodeResult>('/api/maps/geocode', {
    ...input,
    languageCode: input.languageCode ?? getActiveStoredLanguage(),
  });
}

export function getCompanyMapsGrounding(input: {
  companyName?: string;
  address?: string;
  locality?: string | null;
  city?: string;
  country?: string | null;
  latitude?: number;
  longitude?: number;
  query?: string;
  languageCode?: string;
}): Promise<MapsGroundingResponse> {
  return postJson<MapsGroundingResponse>('/api/ai/maps-grounding', {
    ...input,
    languageCode: input.languageCode ?? getActiveStoredLanguage(),
  });
}

export function buildGoogleMapsPlaceUrl(
  latitude: number,
  longitude: number,
  label?: string,
): string {
  if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
    const query = `${latitude.toFixed(6)},${longitude.toFixed(6)}`;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(label ?? '')}`;
}

export function buildGoogleMapsDirectionsUrl(
  destLatitude: number,
  destLongitude: number,
  origin?: { lat: number; lon: number } | null,
): string {
  const url = new URL('https://www.google.com/maps/dir/');
  url.searchParams.set('api', '1');
  url.searchParams.set(
    'destination',
    `${destLatitude.toFixed(6)},${destLongitude.toFixed(6)}`,
  );
  if (origin && Number.isFinite(origin.lat) && Number.isFinite(origin.lon)) {
    url.searchParams.set('origin', `${origin.lat.toFixed(6)},${origin.lon.toFixed(6)}`);
  }
  return url.toString();
}

export function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
}

export function dateLabel(value?: string | null, locale?: string): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  const resolvedLocale = locale ?? getActiveStoredLocale();
  return new Intl.DateTimeFormat(resolvedLocale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(d);
}

export function timeLabel(value?: string | null, flexibleLabel?: string): string {
  if (!value) {
    return flexibleLabel ?? translate(getActiveStoredLanguage(), 'common.flexibleTime');
  }
  return value.slice(0, 5);
}

export function formatMoney(
  amount?: number | null,
  currency?: string,
  locale?: string,
): string {
  if (amount === null || amount === undefined) return '—';
  const resolvedCurrency = currency || getActiveStoredCurrency();
  const resolvedLocale = locale ?? getActiveStoredLocale();
  return `${new Intl.NumberFormat(resolvedLocale).format(amount)} ${resolvedCurrency}`;
}

export function downloadAppointmentIcs(appointment: Appointment): void {
  const dateStr = (appointment.proposedDate ?? appointment.requestedDate).replaceAll('-', '');
  const timeStr = (appointment.proposedTime ?? appointment.requestedTime ?? '09:00').replace(
    ':',
    '',
  );
  const duration = appointment.estimatedDurationMinutes ?? 45;
  const startDt = `${dateStr}T${timeStr}00`;
  const startHour = Number(timeStr.slice(0, 2));
  const startMin = Number(timeStr.slice(2, 4));
  const endMinutesTotal = startHour * 60 + startMin + duration;
  const endH = String(Math.floor(endMinutesTotal / 60) % 24).padStart(2, '0');
  const endM = String(endMinutesTotal % 60).padStart(2, '0');
  const endDt = `${dateStr}T${endH}${endM}00`;

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//RDV Pro//FR',
    'BEGIN:VEVENT',
    `UID:rdvpro-${appointment.id}@rdvpro.local`,
    `DTSTART:${startDt}`,
    `DTEND:${endDt}`,
    `SUMMARY:RDV — ${appointment.companyName}${appointment.serviceName ? ` (${appointment.serviceName})` : ''}`,
    `DESCRIPTION:${appointment.reason.replaceAll('\n', ' ')}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `rdv-${appointment.id}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadAppointmentsCsv(company: Company, appointments: Appointment[]): void {
  const headers = [
    'ID',
    'Client',
    'Profession',
    'Email',
    'Telephone',
    'Prestation',
    'Praticien',
    'Duree_min',
    'Montant',
    'Date_demandee',
    'Heure_demandee',
    'Date_proposee',
    'Heure_proposee',
    'Statut',
    'Urgence',
    'Motif',
  ];

  const escapeCsv = (val: unknown) => {
    const str = String(val ?? '').replaceAll('"', '""');
    return `"${str}"`;
  };

  const rows = appointments.map((a) =>
    [
      a.id,
      a.clientName,
      a.clientProfession,
      a.clientEmail,
      a.clientPhone,
      a.serviceName ?? '',
      a.staffName ?? '',
      a.estimatedDurationMinutes ?? company.averageDuration,
      a.priceAmount ?? '',
      a.requestedDate,
      a.requestedTime ?? '',
      a.proposedDate ?? '',
      a.proposedTime ?? '',
      a.status,
      a.urgency,
      a.reason,
    ]
      .map(escapeCsv)
      .join(';'),
  );

  const csv = [headers.join(';'), ...rows].join('\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `export-rdv-${company.id}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
