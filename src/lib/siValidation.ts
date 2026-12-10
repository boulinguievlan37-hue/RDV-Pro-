import type {
  Appointment,
  AppointmentStatus,
  AppointmentUrgency,
  Company,
} from '../types.ts';

export const ALLOWED_STATUS_TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  pending: ['proposed', 'confirmed', 'cancelled'],
  proposed: ['proposed', 'confirmed', 'cancelled'],
  confirmed: ['confirmed', 'proposed', 'completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

export function clampString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function nonEmptyOrNull(value: string | null | undefined, maxLen: number): string | null {
  if (!value) return null;
  const trimmed = value.trim().slice(0, maxLen);
  return trimmed.length > 0 ? trimmed : null;
}

export function normalizeTimeHHMM(value: string | null | undefined): string | null {
  if (!value) return null;
  const cleaned = value.trim();
  const match = cleaned.match(/^(\d{1,2}):(\d{2})/);
  if (!match) return null;
  const hh = Number(match[1]);
  const mm = Number(match[2]);
  if (Number.isNaN(hh) || Number.isNaN(mm) || hh < 0 || hh > 23 || mm < 0 || mm > 59) {
    return null;
  }
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function normalizeDateIso(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim().slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : null;
}

export function canTransitionAppointmentStatus(
  from: AppointmentStatus,
  to: AppointmentStatus,
  actorRole: 'client' | 'company',
): boolean {
  if (!ALLOWED_STATUS_TRANSITIONS[from].includes(to)) {
    return false;
  }
  if (actorRole === 'client') {
    if (to === 'cancelled') return true;
    if (from === 'proposed' && to === 'confirmed') return true;
    return false;
  }
  return true;
}

export function buildDefaultServiceForSector(
  sector: string,
  currency = 'FCFA',
): {
  title: string;
  category: string;
  durationMinutes: number;
  priceAmount: number;
  currency: string;
} {
  const safeCurrency =
    currency.trim().length >= 3 && currency.trim().length <= 6 ? currency.trim() : 'FCFA';
  const s = sector.toLowerCase();
  if (s.includes('auto') || s.includes('garage') || s.includes('mécan')) {
    return {
      title: 'Diagnostic & révision générale',
      category: 'Diagnostic',
      durationMinutes: 45,
      priceAmount: safeCurrency === 'FCFA' || safeCurrency === 'XAF' || safeCurrency === 'XOF' ? 25000 : 45,
      currency: safeCurrency,
    };
  }
  if (s.includes('santé') || s.includes('médic') || s.includes('dent') || s.includes('clinique')) {
    return {
      title: 'Consultation initiale & bilan',
      category: 'Consultation',
      durationMinutes: 30,
      priceAmount: safeCurrency === 'FCFA' || safeCurrency === 'XAF' || safeCurrency === 'XOF' ? 30000 : 50,
      currency: safeCurrency,
    };
  }
  if (s.includes('beauté') || s.includes('coiff') || s.includes('esthét')) {
    return {
      title: 'Soin & prestation personnalisée',
      category: 'Beauté',
      durationMinutes: 60,
      priceAmount: safeCurrency === 'FCFA' || safeCurrency === 'XAF' || safeCurrency === 'XOF' ? 20000 : 35,
      currency: safeCurrency,
    };
  }
  return {
    title: 'Rendez-vous conseil & accompagnement',
    category: 'Prestation',
    durationMinutes: 45,
    priceAmount: safeCurrency === 'FCFA' || safeCurrency === 'XAF' || safeCurrency === 'XOF' ? 25000 : 40,
    currency: safeCurrency,
  };
}

export function computeCompanyBiMetrics(appointments: Appointment[]) {
  const total = appointments.length;
  const confirmedOrDone = appointments.filter(
    (a) => a.status === 'confirmed' || a.status === 'completed',
  ).length;
  const cancelled = appointments.filter((a) => a.status === 'cancelled').length;
  const pending = appointments.filter((a) => a.status === 'pending').length;
  const proposed = appointments.filter((a) => a.status === 'proposed').length;
  const confirmationRate =
    total > 0 ? Math.round((confirmedOrDone / Math.max(1, total - cancelled)) * 100) : 0;

  const estimatedRevenue = appointments
    .filter((a) => a.status !== 'cancelled')
    .reduce((acc, a) => acc + (a.priceAmount ?? 0), 0);

  const priorityCount = appointments.filter(
    (a) => (a.urgency === 'high' || a.urgency === 'emergency') && a.status !== 'cancelled',
  ).length;

  const aiTriagedCount = appointments.filter((a) => Boolean(a.aiSummary)).length;

  const urgencyMap: Record<AppointmentUrgency, number> = {
    low: 0,
    normal: 0,
    high: 0,
    emergency: 0,
  };

  for (const apt of appointments) {
    urgencyMap[apt.urgency] = (urgencyMap[apt.urgency] ?? 0) + 1;
  }

  return {
    total,
    pending,
    proposed,
    confirmedOrDone,
    cancelled,
    confirmationRate,
    estimatedRevenue,
    priorityCount,
    aiTriagedCount,
    urgencyMap,
  };
}

export function validateCompanyAccountBundle(company: Company): string[] {
  const issues: string[] = [];
  if (!company.ownerId || company.ownerId.length < 1) issues.push('ownerId manquant');
  if (company.name.trim().length < 2 || company.name.trim().length > 120) {
    issues.push('name hors limites (2..120)');
  }
  if (company.sector.trim().length < 2) issues.push('sector invalide');
  if (company.city.trim().length < 2) issues.push('city invalide');
  if (company.locality !== undefined && company.locality !== null && company.locality.trim().length < 2) {
    issues.push('locality invalide');
  }
  if (company.country !== undefined && company.country !== null && company.country.trim().length < 2) {
    issues.push('country invalide');
  }
  if (company.address.trim().length < 3) issues.push('address invalide');
  if (
    !Number.isFinite(company.latitude) ||
    company.latitude < -90 ||
    company.latitude > 90 ||
    !Number.isFinite(company.longitude) ||
    company.longitude < -180 ||
    company.longitude > 180
  ) {
    issues.push('géolocalisation invalide');
  }
  if (company.publicPhone.trim().length < 4) issues.push('publicPhone invalide');
  if (company.contactEmail.trim().length < 3) issues.push('contactEmail invalide');
  if (!normalizeTimeHHMM(company.openingTime)) issues.push('openingTime doit être HH:MM');
  if (!normalizeTimeHHMM(company.closingTime)) issues.push('closingTime doit être HH:MM');
  if (company.averageDuration < 15 || company.averageDuration > 240) {
    issues.push('averageDuration hors limites (15..240)');
  }
  return issues;
}
