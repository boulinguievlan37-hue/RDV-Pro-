import type { Appointment, Company, ServiceItem, StaffMember, TimeSlot } from '../types.ts';
import { normalizeDateIso, normalizeTimeHHMM } from './siValidation.ts';
import { isWorkingDay } from './scheduleSlots.ts';

export interface CandidateWindowMetric {
  startTime: string;
  endTime: string;
  bookedCount: number;
  remainingCapacity: number;
  historicalDemandCount: number;
  isPublishedSlot: boolean;
}

export interface AvailabilitySnapshotMetrics {
  targetDate: string;
  activeStaffCount: number;
  averageDuration: number;
  totalHistoricalAppointments: number;
  cancellationRatePct: number;
  morningSharePct: number;
  afternoonSharePct: number;
  peakHours: string[];
  quietHours: string[];
  bookedOnTargetDateCount: number;
  targetDateOccupancyPct: number;
  candidateWindows: CandidateWindowMetric[];
  bookedSlotsSummary: Array<{ time: string; durationMinutes: number; staffName: string | null; status: string }>;
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
}

function fromMinutes(total: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, total));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function computeAvailabilitySnapshot(params: {
  company: Pick<Company, 'openingTime' | 'closingTime' | 'averageDuration'> & {
    openingDays?: string[];
  };
  appointments: Appointment[];
  staff: StaffMember[];
  slots: TimeSlot[];
  services: ServiceItem[];
  targetDate: string;
  bufferMinutes?: number;
}): AvailabilitySnapshotMetrics {
  const targetDate = normalizeDateIso(params.targetDate) ?? new Date().toISOString().slice(0, 10);
  const openTime = normalizeTimeHHMM(params.company.openingTime) ?? '08:00';
  const closeTime = normalizeTimeHHMM(params.company.closingTime) ?? '18:30';
  const openMin = toMinutes(openTime);
  const closeMin = Math.max(openMin + 60, toMinutes(closeTime));

  const activeStaff = params.staff.filter((s) => s.active);
  const activeStaffCount = Math.max(1, activeStaff.length);
  const activeServices = params.services.filter((s) => s.active);
  const avgDuration =
    activeServices.length > 0
      ? Math.round(
          activeServices.reduce((acc, s) => acc + s.durationMinutes, 0) / activeServices.length,
        )
      : Math.max(15, params.company.averageDuration || 30);
  const stepMin = Math.min(90, Math.max(30, avgDuration + (params.bufferMinutes ?? 10)));

  const totalHistorical = params.appointments.length;
  const cancelledCount = params.appointments.filter((a) => a.status === 'cancelled').length;
  const cancellationRatePct =
    totalHistorical > 0 ? Math.round((cancelledCount / totalHistorical) * 100) : 0;

  const activeHistory = params.appointments.filter((a) => a.status !== 'cancelled');
  const hourHistogram = new Map<string, number>();
  let morningCount = 0;
  let afternoonCount = 0;

  for (const apt of activeHistory) {
    const t = normalizeTimeHHMM(apt.proposedTime ?? apt.requestedTime);
    if (!t) continue;
    const hourKey = `${t.slice(0, 2)}:00`;
    hourHistogram.set(hourKey, (hourHistogram.get(hourKey) ?? 0) + 1);
    const mins = toMinutes(t);
    if (mins < 12 * 60) {
      morningCount += 1;
    } else {
      afternoonCount += 1;
    }
  }

  const timeTotal = Math.max(1, morningCount + afternoonCount);
  const morningSharePct =
    morningCount + afternoonCount > 0 ? Math.round((morningCount / timeTotal) * 100) : 50;
  const afternoonSharePct =
    morningCount + afternoonCount > 0 ? 100 - morningSharePct : 50;

  // Enumerate hourly / slot windows inside opening hours (only on working days)
  const candidateWindows: CandidateWindowMetric[] = [];
  const publishedForDate = params.slots.filter((s) => s.active && s.date === targetDate);
  const activeOnTargetDate = activeHistory.filter(
    (a) => (a.proposedDate ?? a.requestedDate) === targetDate,
  );
  const targetIsWorkingDay = params.company.openingDays
    ? isWorkingDay(targetDate, params.company.openingDays)
    : true;

  for (let start = openMin; targetIsWorkingDay && start + avgDuration <= closeMin; start += 60) {
    const end = Math.min(closeMin, start + Math.max(60, stepMin));
    const startStr = fromMinutes(start);
    const endStr = fromMinutes(end);
    const hourKey = `${startStr.slice(0, 2)}:00`;

    let bookedCount = 0;
    for (const apt of activeOnTargetDate) {
      const aptTime = normalizeTimeHHMM(apt.proposedTime ?? apt.requestedTime);
      if (!aptTime) continue;
      const aptStart = toMinutes(aptTime);
      const aptEnd = aptStart + (apt.estimatedDurationMinutes ?? avgDuration);
      if (aptStart < end && aptEnd > start) {
        bookedCount += 1;
      }
    }

    const isPublishedSlot = publishedForDate.some(
      (s) => toMinutes(s.startTime) <= start && toMinutes(s.endTime) >= start + avgDuration,
    );

    candidateWindows.push({
      startTime: startStr,
      endTime: endStr,
      bookedCount,
      remainingCapacity: Math.max(0, activeStaffCount - bookedCount),
      historicalDemandCount: hourHistogram.get(hourKey) ?? 0,
      isPublishedSlot,
    });
  }

  const rankedByDemand = [...candidateWindows].sort(
    (a, b) => b.historicalDemandCount - a.historicalDemandCount,
  );
  const peakHours = rankedByDemand
    .filter((w) => w.historicalDemandCount > 0)
    .slice(0, 3)
    .map((w) => w.startTime);

  const quietHours = [...candidateWindows]
    .sort((a, b) => a.historicalDemandCount - b.historicalDemandCount)
    .slice(0, 3)
    .map((w) => w.startTime);

  const totalCapacityUnits = Math.max(1, candidateWindows.length * activeStaffCount);
  const usedCapacityUnits = candidateWindows.reduce(
    (acc, w) => acc + Math.min(activeStaffCount, w.bookedCount),
    0,
  );
  const targetDateOccupancyPct = Math.min(
    100,
    Math.round((usedCapacityUnits / totalCapacityUnits) * 100),
  );

  const bookedSlotsSummary = activeOnTargetDate.map((a) => ({
    time: normalizeTimeHHMM(a.proposedTime ?? a.requestedTime) ?? 'libre',
    durationMinutes: a.estimatedDurationMinutes ?? avgDuration,
    staffName: a.staffName ?? null,
    status: a.status,
  }));

  return {
    targetDate,
    activeStaffCount,
    averageDuration: avgDuration,
    totalHistoricalAppointments: totalHistorical,
    cancellationRatePct,
    morningSharePct,
    afternoonSharePct,
    peakHours,
    quietHours,
    bookedOnTargetDateCount: activeOnTargetDate.length,
    targetDateOccupancyPct,
    candidateWindows,
    bookedSlotsSummary,
  };
}
