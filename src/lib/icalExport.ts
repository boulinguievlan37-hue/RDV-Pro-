import type { Appointment, Company } from '../types.ts';
import { normalizeDateIso, normalizeTimeHHMM } from './siValidation.ts';

export type IcalExportScope = 'day' | 'week' | 'all';

export function escapeIcalText(value: string): string {
  return String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

/**
 * RFC 5545 §3.1 requires content lines to be folded at 75 octets using CRLF + single space.
 * Splits cleanly on UTF-16 code points while keeping byte length <= 75 UTF-8 bytes per line.
 */
export function foldIcalLine(line: string): string {
  const encoder = new TextEncoder();
  if (encoder.encode(line).length <= 75) {
    return line;
  }

  const parts: string[] = [];
  let current = '';
  let maxBytes = 75;

  for (const char of line) {
    const candidate = current + char;
    if (encoder.encode(candidate).length > maxBytes) {
      parts.push(current);
      current = char;
      // Subsequent folded lines start with a single space (1 byte), leaving 74 bytes for payload.
      maxBytes = 74;
    } else {
      current = candidate;
    }
  }
  if (current) {
    parts.push(current);
  }
  return parts.join('\r\n ');
}

export function formatIcalTimestampUtc(date: Date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  const hh = String(date.getUTCHours()).padStart(2, '0');
  const mm = String(date.getUTCMinutes()).padStart(2, '0');
  const ss = String(date.getUTCSeconds()).padStart(2, '0');
  return `${y}${m}${d}T${hh}${mm}${ss}Z`;
}

export function formatLocalIcalDateTime(
  dateIso: string,
  timeHHMM: string,
  addMinutes = 0,
): string | null {
  const cleanDate = normalizeDateIso(dateIso);
  const cleanTime = normalizeTimeHHMM(timeHHMM);
  if (!cleanDate || !cleanTime) return null;

  const [year, month, day] = cleanDate.split('-').map(Number);
  const [hour, minute] = cleanTime.split(':').map(Number);
  const utcMs = Date.UTC(year, month - 1, day, hour, minute, 0) + addMinutes * 60_000;
  const dt = new Date(utcMs);

  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  const hh = String(dt.getUTCHours()).padStart(2, '0');
  const mm = String(dt.getUTCMinutes()).padStart(2, '0');
  const ss = String(dt.getUTCSeconds()).padStart(2, '0');
  return `${y}${m}${d}T${hh}${mm}${ss}`;
}

export function mapStatusToIcal(
  status: Appointment['status'],
): 'CONFIRMED' | 'TENTATIVE' | 'CANCELLED' {
  if (status === 'confirmed' || status === 'completed') return 'CONFIRMED';
  if (status === 'cancelled') return 'CANCELLED';
  return 'TENTATIVE';
}

function statusFrenchLabel(status: Appointment['status']): string {
  switch (status) {
    case 'confirmed':
      return 'Confirmé';
    case 'proposed':
      return 'Créneau proposé';
    case 'completed':
      return 'Terminé';
    case 'cancelled':
      return 'Annulé';
    default:
      return 'En attente';
  }
}

export function filterAppointmentsForIcal(
  appointments: Appointment[],
  options: {
    scope: IcalExportScope;
    selectedDayIso: string;
    weekDayIsos: string[];
    confirmedOnly?: boolean;
    includeCancelled?: boolean;
  },
): Appointment[] {
  const weekSet = new Set(options.weekDayIsos);
  return appointments.filter((apt) => {
    if (!options.includeCancelled && apt.status === 'cancelled') {
      return false;
    }
    if (options.confirmedOnly && apt.status !== 'confirmed' && apt.status !== 'completed') {
      return false;
    }
    const effectiveDate = normalizeDateIso(apt.proposedDate ?? apt.requestedDate);
    if (!effectiveDate) return false;

    if (options.scope === 'day') {
      return effectiveDate === options.selectedDayIso;
    }
    if (options.scope === 'week') {
      return weekSet.has(effectiveDate);
    }
    return true;
  });
}

export function generateIcalCalendar(params: {
  company: Pick<
    Company,
    'name' | 'sector' | 'city' | 'address' | 'contactEmail' | 'openingTime' | 'averageDuration'
  >;
  appointments: Appointment[];
  calendarName?: string;
  now?: Date;
}): string {
  const dtStamp = formatIcalTimestampUtc(params.now ?? new Date());
  const calName = params.calendarName ?? `${params.company.name} — RDV Pro`;

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//RDV Pro//Calendrier Entreprise//FR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcalText(calName)}`,
  ];

  const locationStr = [params.company.name, params.company.address, params.company.city]
    .filter(Boolean)
    .join(', ');

  for (const apt of params.appointments) {
    const dateIso = apt.proposedDate ?? apt.requestedDate;
    const timeHHMM =
      normalizeTimeHHMM(apt.proposedTime ?? apt.requestedTime ?? params.company.openingTime) ??
      '09:00';
    const duration = Math.max(
      15,
      apt.estimatedDurationMinutes ?? params.company.averageDuration ?? 30,
    );

    const dtStart = formatLocalIcalDateTime(dateIso, timeHHMM, 0);
    const dtEnd = formatLocalIcalDateTime(dateIso, timeHHMM, duration);
    if (!dtStart || !dtEnd) continue;

    const summary = `${apt.serviceName ?? 'Rendez-vous'} — ${apt.clientName}`;
    const descParts = [
      `Client : ${apt.clientName}${apt.clientProfession ? ` (${apt.clientProfession})` : ''}`,
      `Statut : ${statusFrenchLabel(apt.status)}`,
      apt.serviceName ? `Prestation : ${apt.serviceName}` : null,
      apt.staffName ? `Intervenant : ${apt.staffName}` : null,
      apt.clientPhone ? `Téléphone : ${apt.clientPhone}` : null,
      apt.clientEmail ? `Email : ${apt.clientEmail}` : null,
      `Motif : ${apt.reason}`,
      apt.aiSummary ? `Synthèse IA : ${apt.aiSummary}` : null,
    ].filter((part): part is string => Boolean(part));

    lines.push('BEGIN:VEVENT');
    lines.push(`UID:rdvpro-${apt.id}@rdvpro.app`);
    lines.push(`DTSTAMP:${dtStamp}`);
    lines.push(`DTSTART:${dtStart}`);
    lines.push(`DTEND:${dtEnd}`);
    lines.push(`SUMMARY:${escapeIcalText(summary)}`);
    lines.push(`DESCRIPTION:${escapeIcalText(descParts.join('\n'))}`);
    if (locationStr) {
      lines.push(`LOCATION:${escapeIcalText(locationStr)}`);
    }
    lines.push(`STATUS:${mapStatusToIcal(apt.status)}`);
    lines.push(`CATEGORIES:${escapeIcalText(`RDV Pro,${params.company.sector}`)}`);

    if (params.company.contactEmail && params.company.contactEmail.includes('@')) {
      lines.push(
        `ORGANIZER;CN="${escapeIcalText(params.company.name)}":MAILTO:${params.company.contactEmail.trim()}`,
      );
    }
    if (apt.clientEmail && apt.clientEmail.includes('@')) {
      lines.push(
        `ATTENDEE;CN="${escapeIcalText(apt.clientName)}";ROLE=REQ-PARTICIPANT:MAILTO:${apt.clientEmail.trim()}`,
      );
    }

    lines.push('BEGIN:VALARM');
    lines.push('ACTION:DISPLAY');
    lines.push(`DESCRIPTION:${escapeIcalText(`Rappel RDV : ${summary}`)}`);
    lines.push('TRIGGER:-PT30M');
    lines.push('END:VALARM');
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return `${lines.map(foldIcalLine).join('\r\n')}\r\n`;
}

export function buildIcalFilename(
  companyName: string,
  scope: IcalExportScope,
  contextLabel: string,
): string {
  const slugify = (raw: string) =>
    raw
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

  const companySlug = slugify(companyName) || 'etablissement';
  const contextSlug = slugify(contextLabel) || scope;
  return `rdvpro-${companySlug}-${contextSlug}.ics`;
}

export function downloadIcalFile(icsContent: string, filename: string): void {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return;
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
