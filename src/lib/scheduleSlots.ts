import type { Appointment, StaffMember, TimeSlot } from '../types.ts';
import { clampString, normalizeDateIso, normalizeTimeHHMM } from './siValidation.ts';

export const DEFAULT_OPENING_TIME = '08:00';
export const DEFAULT_CLOSING_TIME = '18:30';
export const DEFAULT_SLOT_DURATION_MINUTES = 30;
export const DEFAULT_OPENING_DAYS = [
  'Lundi',
  'Mardi',
  'Mercredi',
  'Jeudi',
  'Vendredi',
] as const;
export const ORDERED_WEEKDAYS = [
  'Lundi',
  'Mardi',
  'Mercredi',
  'Jeudi',
  'Vendredi',
  'Samedi',
  'Dimanche',
] as const;
export const FRENCH_WEEKDAYS = [
  'Dimanche',
  'Lundi',
  'Mardi',
  'Mercredi',
  'Jeudi',
  'Vendredi',
  'Samedi',
] as const;

export function normalizeOpeningDays(days?: string[] | null): string[] {
  if (!Array.isArray(days)) return [...DEFAULT_OPENING_DAYS];
  const lowerSet = new Set(days.map((d) => String(d).trim().toLowerCase()));
  return ORDERED_WEEKDAYS.filter((canonical) => lowerSet.has(canonical.toLowerCase()));
}

export function toggleWorkingDayInList(days: string[], day: string): string[] {
  const canonical = ORDERED_WEEKDAYS.find(
    (d) => d.toLowerCase() === day.trim().toLowerCase(),
  );
  if (!canonical) return normalizeOpeningDays(days);
  const current = normalizeOpeningDays(days);
  const exists = current.includes(canonical);
  const next = exists ? current.filter((d) => d !== canonical) : [...current, canonical];
  return normalizeOpeningDays(next);
}

export function getWeekdayNameFromIso(dateIso: string): string | null {
  const normalized = normalizeDateIso(dateIso);
  if (!normalized) return null;
  const [y, m, d] = normalized.split('-').map(Number);
  const utcDate = new Date(Date.UTC(y, m - 1, d));
  if (Number.isNaN(utcDate.getTime())) return null;
  return FRENCH_WEEKDAYS[utcDate.getUTCDay()] ?? null;
}

export function isWorkingDay(
  dateIso: string,
  openingDays?: string[] | null,
): boolean {
  const days =
    openingDays === undefined || openingDays === null
      ? [...DEFAULT_OPENING_DAYS]
      : openingDays;
  if (days.length === 0) return false;
  const weekday = getWeekdayNameFromIso(dateIso);
  if (!weekday) return true;
  const target = weekday.toLowerCase();
  return days.some((d) => d.trim().toLowerCase() === target);
}

export function findNextWorkingDateIso(
  fromDateIso: string,
  openingDays?: string[] | null,
  maxLookaheadDays = 14,
): string {
  const startNorm = normalizeDateIso(fromDateIso) ?? new Date().toISOString().slice(0, 10);
  const [y, m, d] = startNorm.split('-').map(Number);
  for (let offset = 0; offset <= maxLookaheadDays; offset += 1) {
    const candidate = new Date(Date.UTC(y, m - 1, d + offset)).toISOString().slice(0, 10);
    if (isWorkingDay(candidate, openingDays)) {
      return candidate;
    }
  }
  return startNorm;
}

export function timeStringToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
}

export function minutesToTimeString(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMinutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function clampSlotStepMinutes(durationMinutes?: number | null): number {
  const n = Number(durationMinutes);
  if (!Number.isFinite(n) || n <= 0) return DEFAULT_SLOT_DURATION_MINUTES;
  return Math.min(240, Math.max(15, Math.round(n)));
}

/**
 * Génère la grille de créneaux horaires libres de `openTime` à `closeTime`
 * espacés dynamiquement selon `durationMinutes` (par défaut 08:00 -> 18:30 par pas de 30 min).
 */
export function buildTimeSlotsGrid(
  openTime?: string | null,
  closeTime?: string | null,
  durationMinutes?: number | null,
): string[] {
  const safeOpen = normalizeTimeHHMM(openTime ?? '') ?? DEFAULT_OPENING_TIME;
  const safeClose = normalizeTimeHHMM(closeTime ?? '') ?? DEFAULT_CLOSING_TIME;
  const step = clampSlotStepMinutes(durationMinutes);

  const openMin = timeStringToMinutes(safeOpen);
  const closeMin = timeStringToMinutes(safeClose);

  if (closeMin < openMin) {
    return [minutesToTimeString(openMin)];
  }

  const slots: string[] = [];
  for (let current = openMin; current <= closeMin; current += step) {
    slots.push(minutesToTimeString(current));
  }
  return slots.length > 0 ? slots : [minutesToTimeString(openMin)];
}

/**
 * Génère la grille de créneaux horaires uniquement si `dateIso` fait partie
 * des jours de travail (`openingDays`). Retourne `[]` pour les jours fermés.
 */
export function buildDailyTimeSlotsGrid(params: {
  dateIso: string;
  openingDays?: string[] | null;
  openingTime?: string | null;
  closingTime?: string | null;
  durationMinutes?: number | null;
}): string[] {
  if (!isWorkingDay(params.dateIso, params.openingDays)) {
    return [];
  }
  return buildTimeSlotsGrid(
    params.openingTime,
    params.closingTime,
    params.durationMinutes,
  );
}

/**
 * Détecte les anciennes plages pré-remplies automatiquement afin que toutes les plages
 * de la journée restent libres par défaut selon les horaires choisis par l'entreprise.
 */
export function isLegacyDefaultSeedSlot(slot: Pick<TimeSlot, 'id' | 'label'>): boolean {
  const label = (slot.label ?? '').trim().toLowerCase();
  return (
    slot.id.startsWith('slot_') &&
    (label === 'matinée ouverte' ||
      label === 'après-midi disponible' ||
      label === 'plage disponible')
  );
}

/**
 * Détermine si un créneau enregistré par l'entreprise correspond à une indisponibilité / pause
 * ou à un rendez-vous déjà réservé.
 */
export function isBlockedSlotLabel(label?: string | null): boolean {
  const lower = (label ?? '').trim().toLowerCase();
  if (!lower) return false;
  return (
    lower.includes('indisponible') ||
    lower.includes('indispo') ||
    lower.includes('bloqué') ||
    lower.includes('bloque') ||
    lower.includes('pause') ||
    lower.includes('fermé') ||
    lower.includes('ferme') ||
    lower.includes('réservé') ||
    lower.includes('reserve') ||
    lower.includes('occupé') ||
    lower.includes('occupe')
  );
}

export function buildAppointmentSlotId(appointmentId: string): string {
  const cleanId = appointmentId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 110);
  return `slot_apt_${cleanId}`;
}

export function isAppointmentSlotId(slotId: string): boolean {
  return slotId.startsWith('slot_apt_');
}

export function extractStaffNameFromSlotLabel(label?: string | null): string | null {
  const match = (label ?? '').trim().match(/^Réservé\s*\[([^\]]+)\]/i);
  const name = match?.[1]?.trim();
  return name && name.length > 0 ? name : null;
}

export function doesSlotOverlapTimeRange(
  startHHMM?: string | null,
  endHHMM?: string | null,
  rangeStartMin = 0,
  rangeEndMin = 0,
): boolean {
  const sStartNorm = normalizeTimeHHMM(startHHMM ?? '');
  const sEndNorm = normalizeTimeHHMM(endHHMM ?? '');
  if (!sStartNorm || !sEndNorm) return false;
  const sStart = timeStringToMinutes(sStartNorm);
  const sEnd = timeStringToMinutes(sEndNorm);
  return sStart < rangeEndMin && sEnd > rangeStartMin;
}

export function buildAppointmentSlotPayload(
  appointment: Pick<
    Appointment,
    | 'id'
    | 'requestedDate'
    | 'requestedTime'
    | 'proposedDate'
    | 'proposedTime'
    | 'estimatedDurationMinutes'
    | 'serviceName'
    | 'reason'
    | 'clientName'
    | 'staffName'
  >,
  fallbackDurationMinutes = DEFAULT_SLOT_DURATION_MINUTES,
): {
  slotId: string;
  date: string;
  startTime: string;
  endTime: string;
  label: string;
} {
  const date =
    normalizeDateIso(appointment.proposedDate ?? appointment.requestedDate) ??
    new Date().toISOString().slice(0, 10);
  const startTime =
    normalizeTimeHHMM(appointment.proposedTime ?? appointment.requestedTime) ?? '09:00';
  const duration = clampSlotStepMinutes(
    appointment.estimatedDurationMinutes ?? fallbackDurationMinutes,
  );
  const endTime = minutesToTimeString(timeStringToMinutes(startTime) + duration);
  const subject = (appointment.serviceName || appointment.reason || 'Rendez-vous').trim();
  const client = (appointment.clientName || 'Client').trim();
  const staff = (appointment.staffName ?? '').trim();
  const rawLabel = staff
    ? `Réservé [${staff}] · ${subject} (${client})`
    : `Réservé · ${subject} (${client})`;
  const label = clampString(rawLabel, 80);

  return {
    slotId: buildAppointmentSlotId(appointment.id),
    date,
    startTime,
    endTime,
    label,
  };
}

export function findMissingOrOutdatedAppointmentSlots(
  appointments: Appointment[],
  slots: TimeSlot[],
  fallbackDurationMinutes = DEFAULT_SLOT_DURATION_MINUTES,
): {
  toUpsert: Array<{
    slotId: string;
    exists: boolean;
    date: string;
    startTime: string;
    endTime: string;
    label: string;
  }>;
  toRemoveSlotIds: string[];
} {
  const slotsById = new Map(slots.map((s) => [s.id, s]));
  const toUpsert: Array<{
    slotId: string;
    exists: boolean;
    date: string;
    startTime: string;
    endTime: string;
    label: string;
  }> = [];
  const toRemoveSlotIds: string[] = [];

  for (const apt of appointments) {
    const slotId = buildAppointmentSlotId(apt.id);
    const existing = slotsById.get(slotId);

    if (apt.status === 'confirmed') {
      const target = buildAppointmentSlotPayload(apt, fallbackDurationMinutes);
      if (
        !existing ||
        !existing.active ||
        existing.date !== target.date ||
        existing.startTime !== target.startTime ||
        existing.endTime !== target.endTime ||
        existing.label !== target.label
      ) {
        toUpsert.push({
          slotId: target.slotId,
          exists: Boolean(existing),
          date: target.date,
          startTime: target.startTime,
          endTime: target.endTime,
          label: target.label,
        });
      }
    } else if (apt.status === 'cancelled' || apt.status === 'proposed') {
      if (existing) {
        toRemoveSlotIds.push(slotId);
      }
    }
  }

  return { toUpsert, toRemoveSlotIds };
}

export function findCustomSlotForTime(
  slotTime: string,
  stepMinutes: number,
  daySlots: TimeSlot[],
): TimeSlot | undefined {
  const rowStart = timeStringToMinutes(slotTime);
  const rowEnd = rowStart + Math.max(15, stepMinutes);

  return daySlots.find((s) => {
    if (!s.active || isLegacyDefaultSeedSlot(s)) return false;
    return doesSlotOverlapTimeRange(s.startTime, s.endTime, rowStart, rowEnd);
  });
}

export function getAppointmentsForCalendarRow(
  slotTime: string,
  stepMinutes: number,
  dayAppointments: Appointment[],
  fallbackDurationMinutes: number,
): {
  startingHere: Appointment[];
  continuingHere: Array<{ appointment: Appointment; endTime: string }>;
} {
  const step = Math.max(15, stepMinutes);
  const rowStart = timeStringToMinutes(slotTime);
  const rowEnd = rowStart + step;

  const startingHere: Appointment[] = [];
  const continuingHere: Array<{ appointment: Appointment; endTime: string }> = [];

  for (const apt of dayAppointments) {
    const rawTime = normalizeTimeHHMM(apt.proposedTime ?? apt.requestedTime ?? '') ?? '09:00';
    const aptStart = timeStringToMinutes(rawTime);
    const aptDuration = Math.max(15, apt.estimatedDurationMinutes ?? fallbackDurationMinutes);
    const aptEnd = aptStart + aptDuration;

    if (aptStart >= rowStart && aptStart < rowEnd) {
      startingHere.push(apt);
    } else if (aptStart < rowStart && aptEnd > rowStart) {
      continuingHere.push({
        appointment: apt,
        endTime: minutesToTimeString(aptEnd),
      });
    }
  }

  return { startingHere, continuingHere };
}

export function getFreeStaffForCalendarRow<
  TStaff extends Pick<StaffMember, 'id' | 'displayName' | 'active'>,
>(params: {
  activeStaff?: TStaff[];
  slotTime: string;
  stepMinutes: number;
  dayAppointments: Appointment[];
  fallbackDurationMinutes: number;
}): {
  freeStaff: TStaff[];
  remainingCapacity: number;
  totalCapacity: number;
  busyAppointmentsCount: number;
} {
  const { startingHere, continuingHere } = getAppointmentsForCalendarRow(
    params.slotTime,
    params.stepMinutes,
    params.dayAppointments,
    params.fallbackDurationMinutes,
  );
  const overlapping = [...startingHere, ...continuingHere.map((c) => c.appointment)];
  const activeStaff = (params.activeStaff ?? []).filter((m) => m.active);

  if (activeStaff.length === 0) {
    return {
      freeStaff: [],
      remainingCapacity: overlapping.length === 0 ? 1 : 0,
      totalCapacity: 1,
      busyAppointmentsCount: overlapping.length,
    };
  }

  const busyIds = new Set<string>();
  const busyNames = new Set<string>();
  let unassignedOverlapCount = 0;

  for (const apt of overlapping) {
    const aptStaffId = apt.staffId?.trim();
    const aptStaffName = apt.staffName?.trim().toLowerCase();
    const matched = activeStaff.find(
      (m) =>
        (aptStaffId && m.id === aptStaffId) ||
        (aptStaffName && m.displayName.trim().toLowerCase() === aptStaffName),
    );
    if (matched) {
      busyIds.add(matched.id);
      busyNames.add(matched.displayName.trim().toLowerCase());
    } else {
      unassignedOverlapCount += 1;
    }
  }

  const unassignedFreeStaff = activeStaff.filter(
    (m) => !busyIds.has(m.id) && !busyNames.has(m.displayName.trim().toLowerCase()),
  );
  const remainingCapacity = Math.max(0, unassignedFreeStaff.length - unassignedOverlapCount);

  return {
    freeStaff: unassignedFreeStaff.slice(0, remainingCapacity),
    remainingCapacity,
    totalCapacity: activeStaff.length,
    busyAppointmentsCount: overlapping.length,
  };
}

export function isHourAvailableForClientBooking(params: {
  slotTime: string;
  stepMinutes: number;
  slotsForDate: TimeSlot[];
  activeStaff?: Pick<StaffMember, 'id' | 'displayName' | 'active'>[];
  selectedStaffName?: string | null;
}): {
  available: boolean;
  remainingCapacity: number;
  busyStaffNames: string[];
  globallyBlocked: boolean;
} {
  const rowStart = timeStringToMinutes(params.slotTime);
  const rowEnd = rowStart + Math.max(15, params.stepMinutes);

  const overlappingSlots = params.slotsForDate.filter(
    (s) =>
      s.active &&
      !isLegacyDefaultSeedSlot(s) &&
      doesSlotOverlapTimeRange(s.startTime, s.endTime, rowStart, rowEnd),
  );

  const globallyBlocked = overlappingSlots.some(
    (s) => !isAppointmentSlotId(s.id) && isBlockedSlotLabel(s.label),
  );
  if (globallyBlocked) {
    return {
      available: false,
      remainingCapacity: 0,
      busyStaffNames: [],
      globallyBlocked: true,
    };
  }

  const aptSlots = overlappingSlots.filter((s) => isAppointmentSlotId(s.id));
  const busyStaffNames = aptSlots
    .map((s) => extractStaffNameFromSlotLabel(s.label))
    .filter((name): name is string => Boolean(name));

  const activeStaffCount = (params.activeStaff ?? []).filter((m) => m.active).length;
  const totalCapacity = Math.max(1, activeStaffCount);
  const remainingCapacity = Math.max(0, totalCapacity - aptSlots.length);

  const selectedNorm = params.selectedStaffName?.trim().toLowerCase();
  if (selectedNorm) {
    const isSelectedStaffBusy = busyStaffNames.some(
      (n) => n.trim().toLowerCase() === selectedNorm,
    );
    return {
      available: !isSelectedStaffBusy && remainingCapacity > 0,
      remainingCapacity: isSelectedStaffBusy ? 0 : remainingCapacity,
      busyStaffNames,
      globallyBlocked: false,
    };
  }

  return {
    available: remainingCapacity > 0,
    remainingCapacity,
    busyStaffNames,
    globallyBlocked: false,
  };
}

export function getOutOfRangeAppointments(
  calendarSlotTimes: string[],
  stepMinutes: number,
  dayAppointments: Appointment[],
): Appointment[] {
  if (calendarSlotTimes.length === 0) return dayAppointments;
  const firstStart = timeStringToMinutes(calendarSlotTimes[0]);
  const lastEnd =
    timeStringToMinutes(calendarSlotTimes[calendarSlotTimes.length - 1]) +
    Math.max(15, stepMinutes);

  return dayAppointments.filter((apt) => {
    const rawTime = normalizeTimeHHMM(apt.proposedTime ?? apt.requestedTime ?? '') ?? '09:00';
    const aptStart = timeStringToMinutes(rawTime);
    return aptStart < firstStart || aptStart >= lastEnd;
  });
}

export function countFreeSlotsForDate(params: {
  dateIso?: string;
  openingDays?: string[] | null;
  openingTime?: string | null;
  closingTime?: string | null;
  averageDuration?: number | null;
  dayAppointments: Appointment[];
  daySlots: TimeSlot[];
  activeStaff?: Pick<StaffMember, 'id' | 'displayName' | 'active'>[];
}): number {
  if (params.dateIso && !isWorkingDay(params.dateIso, params.openingDays)) {
    return 0;
  }
  const step = clampSlotStepMinutes(params.averageDuration);
  const fallbackDur = params.averageDuration ?? DEFAULT_SLOT_DURATION_MINUTES;
  const grid = buildTimeSlotsGrid(params.openingTime, params.closingTime, step);
  const activeDaySlots = params.daySlots.filter(
    (s) => s.active && !isLegacyDefaultSeedSlot(s),
  );

  return grid.filter((slotTime) => {
    const rowStart = timeStringToMinutes(slotTime);
    const rowEnd = rowStart + Math.max(15, step);
    const isGloballyBlocked = activeDaySlots.some(
      (s) =>
        !isAppointmentSlotId(s.id) &&
        isBlockedSlotLabel(s.label) &&
        doesSlotOverlapTimeRange(s.startTime, s.endTime, rowStart, rowEnd),
    );
    if (isGloballyBlocked) return false;

    const capacity = getFreeStaffForCalendarRow({
      activeStaff: params.activeStaff,
      slotTime,
      stepMinutes: step,
      dayAppointments: params.dayAppointments,
      fallbackDurationMinutes: fallbackDur,
    });
    return capacity.remainingCapacity > 0;
  }).length;
}
