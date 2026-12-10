import type { Company, ServiceItem, StaffMember, TimeSlot } from '../types.ts';
import {
  buildDailyTimeSlotsGrid,
  clampSlotStepMinutes,
  getWeekdayNameFromIso,
  isBlockedSlotLabel,
  isHourAvailableForClientBooking,
  isLegacyDefaultSeedSlot,
  isWorkingDay,
} from './scheduleSlots.ts';

export interface CompanyCatalogSnapshot {
  services: ServiceItem[];
  staff: StaffMember[];
  slots: TimeSlot[];
}

export interface CompanyUpcomingDayAvailability {
  date: string;
  weekday: string;
  availableTimes: string[];
  totalFreeSlots: number;
}

export interface ClientAssistantCompanyPayload {
  id: string;
  name: string;
  sector: string;
  city: string;
  locality: string | null;
  country: string | null;
  address: string;
  publicPhone: string;
  contactEmail: string;
  latitude: number;
  longitude: number;
  openingDays: string[];
  openingTime: string;
  closingTime: string;
  averageDuration: number;
  rating: number;
  reviewCount: number;
}

export interface ClientAssistantCatalogPayload {
  companyId: string;
  services: Array<{
    id: string;
    title: string;
    category: string;
    durationMinutes: number;
    priceAmount: number;
    currency: string;
  }>;
  staff: Array<{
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
  upcomingAvailableDays: CompanyUpcomingDayAvailability[];
}

function addDaysToIso(baseIso: string, offsetDays: number): string {
  const clean = /^\d{4}-\d{2}-\d{2}$/.test(baseIso)
    ? baseIso
    : new Date().toISOString().slice(0, 10);
  const [y, m, d] = clean.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + offsetDays)).toISOString().slice(0, 10);
}

export function buildUpcomingAvailableDaysForCompany(
  company: Pick<
    Company,
    'openingDays' | 'openingTime' | 'closingTime' | 'averageDuration'
  >,
  staff: StaffMember[],
  slots: TimeSlot[],
  fromDateIso: string,
  maxWorkingDays = 4,
  maxTimesPerDay = 12,
): CompanyUpcomingDayAvailability[] {
  const activeStaff = staff.filter((m) => m.active !== false);
  const step = clampSlotStepMinutes(company.averageDuration);
  const result: CompanyUpcomingDayAvailability[] = [];

  for (let offset = 0; offset <= 14 && result.length < maxWorkingDays; offset += 1) {
    const dateIso = addDaysToIso(fromDateIso, offset);
    if (!isWorkingDay(dateIso, company.openingDays)) continue;

    const slotsForDate = slots.filter(
      (s) => s.active !== false && s.date === dateIso && !isLegacyDefaultSeedSlot(s),
    );
    const grid = buildDailyTimeSlotsGrid({
      dateIso,
      openingDays: company.openingDays,
      openingTime: company.openingTime,
      closingTime: company.closingTime,
      durationMinutes: step,
    });

    const freeTimes = grid.filter(
      (hour) =>
        isHourAvailableForClientBooking({
          slotTime: hour,
          stepMinutes: step,
          slotsForDate,
          activeStaff,
        }).available,
    );

    if (freeTimes.length > 0) {
      result.push({
        date: dateIso,
        weekday: getWeekdayNameFromIso(dateIso) ?? '',
        availableTimes: freeTimes.slice(0, maxTimesPerDay),
        totalFreeSlots: freeTimes.length,
      });
    }
  }

  return result;
}

export function buildClientAssistantAiPayloadData(
  companies: Company[],
  catalogMap: Record<string, CompanyCatalogSnapshot>,
  todayIso: string,
): {
  companiesPayload: ClientAssistantCompanyPayload[];
  catalogByCompanyPayload: ClientAssistantCatalogPayload[];
} {
  const companiesPayload: ClientAssistantCompanyPayload[] = companies.map((c) => ({
    id: c.id,
    name: c.name,
    sector: c.sector,
    city: c.city,
    locality: c.locality ?? null,
    country: c.country ?? null,
    address: c.address,
    publicPhone: c.publicPhone,
    contactEmail: c.contactEmail,
    latitude: c.latitude,
    longitude: c.longitude,
    openingDays: c.openingDays,
    openingTime: c.openingTime,
    closingTime: c.closingTime,
    averageDuration: c.averageDuration,
    rating: c.rating,
    reviewCount: c.reviewCount,
  }));

  const catalogByCompanyPayload: ClientAssistantCatalogPayload[] = companies.map((company) => {
    const entry = catalogMap[company.id];
    const activeServices = (entry?.services ?? []).filter((s) => s.active !== false);
    const activeStaff = (entry?.staff ?? []).filter((m) => m.active !== false);
    const activeSlots = (entry?.slots ?? []).filter((sl) => sl.active !== false);

    const openPublishedSlots = activeSlots
      .filter(
        (sl) =>
          sl.date >= todayIso &&
          isWorkingDay(sl.date, company.openingDays) &&
          !isBlockedSlotLabel(sl.label) &&
          !isLegacyDefaultSeedSlot(sl),
      )
      .slice(0, 12)
      .map((sl) => ({
        date: sl.date,
        startTime: sl.startTime,
        endTime: sl.endTime,
        label: sl.label,
      }));

    return {
      companyId: company.id,
      services: activeServices.map((s) => ({
        id: s.id,
        title: s.title,
        category: s.category,
        durationMinutes: s.durationMinutes,
        priceAmount: s.priceAmount,
        currency: s.currency,
      })),
      staff: activeStaff.map((m) => ({
        id: m.id,
        displayName: m.displayName,
        roleTitle: m.roleTitle,
        specialty: m.specialty,
      })),
      slots: openPublishedSlots,
      upcomingAvailableDays: buildUpcomingAvailableDaysForCompany(
        company,
        activeStaff,
        activeSlots,
        todayIso,
      ),
    };
  });

  return {
    companiesPayload,
    catalogByCompanyPayload,
  };
}
