import type { Appointment, CompanySettings } from '../types.ts';

/**
 * Resolves the effective local start Date of an appointment using proposedDate/proposedTime
 * when set, falling back to requestedDate/requestedTime. Returns null if no valid HH:MM time exists.
 */
export function getAppointmentStartTimestamp(
  apt: Pick<
    Appointment,
    'requestedDate' | 'requestedTime' | 'proposedDate' | 'proposedTime'
  >,
): Date | null {
  const dateStr = (apt.proposedDate ?? apt.requestedDate ?? '').trim();
  const timeStr = (apt.proposedTime ?? apt.requestedTime ?? '').trim();

  const dateMatch = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const timeMatch = timeStr.match(/^(\d{2}):(\d{2})/);
  if (!dateMatch || !timeMatch) {
    return null;
  }

  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);
  const hour = Number(timeMatch[1]);
  const minute = Number(timeMatch[2]);

  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59
  ) {
    return null;
  }

  const dt = new Date(year, month - 1, day, hour, minute, 0, 0);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

/**
 * Returns exact minutes remaining until appointment start time (can be negative if passed),
 * or null if the appointment does not have a valid date + HH:MM time.
 */
export function getMinutesUntilAppointment(
  apt: Pick<
    Appointment,
    'requestedDate' | 'requestedTime' | 'proposedDate' | 'proposedTime'
  >,
  now: Date = new Date(),
): number | null {
  const start = getAppointmentStartTimestamp(apt);
  if (!start) return null;
  return (start.getTime() - now.getTime()) / 60000;
}

/**
 * Returns true if the appointment is currently in the (0, 30] minute window before start.
 */
export function isWithin30MinuteReminderWindow(
  apt: Pick<
    Appointment,
    'requestedDate' | 'requestedTime' | 'proposedDate' | 'proposedTime'
  >,
  now: Date = new Date(),
): boolean {
  const mins = getMinutesUntilAppointment(apt, now);
  return mins !== null && mins > 0 && mins <= 30;
}

/**
 * Identifies confirmed company appointments eligible for the automated Company AI
 * 30-minute pre-appointment email dispatch.
 */
export function findAppointmentsDueForCompany30mEmail(
  appointments: Appointment[],
  settings: Pick<CompanySettings, 'reminder30m'> | null | undefined,
  now: Date = new Date(),
): Appointment[] {
  if (settings && settings.reminder30m === false) {
    return [];
  }
  return appointments.filter((apt) => {
    if (apt.status !== 'confirmed') return false;
    if (apt.reminder30mEmailSentAt) return false;
    if (!apt.clientEmail || !apt.clientEmail.includes('@')) return false;
    return isWithin30MinuteReminderWindow(apt, now);
  });
}

/**
 * Identifies active client appointments with the 30-minute messaging reminder enabled
 * that are due for notification right now (<= 30 min before start, not yet sent).
 */
export function findAppointmentsDueForClient30mMessage(
  appointments: Appointment[],
  now: Date = new Date(),
): Appointment[] {
  return appointments.filter((apt) => {
    if (apt.clientReminder30mEnabled !== true) return false;
    if (apt.clientReminder30mSentAt) return false;
    if (apt.status !== 'pending' && apt.status !== 'proposed' && apt.status !== 'confirmed') {
      return false;
    }
    return isWithin30MinuteReminderWindow(apt, now);
  });
}

/**
 * Formats the automated Client AI 30-minute messaging reminder content.
 */
export function buildClient30mReminderMessage(
  apt: Pick<
    Appointment,
    'companyName' | 'serviceName' | 'proposedDate' | 'proposedTime' | 'requestedDate' | 'requestedTime' | 'staffName'
  >,
  minutesLeft?: number | null,
): string {
  const time = (apt.proposedTime ?? apt.requestedTime ?? 'horaire prévu').slice(0, 5);
  const roundedMins =
    minutesLeft !== null && minutesLeft !== undefined && Number.isFinite(minutesLeft)
      ? Math.max(1, Math.round(minutesLeft))
      : 30;
  const serviceLabel = apt.serviceName ? ` (${apt.serviceName})` : '';
  const staffPart = apt.staffName ? ` avec ${apt.staffName}` : '';

  return `Rappel IA — dans ${roundedMins} min : votre rendez-vous chez ${apt.companyName}${serviceLabel}${staffPart} commence à ${time}. Pensez à partir à l’heure ou utilisez ce fil de messagerie en cas d’imprévu.`;
}
