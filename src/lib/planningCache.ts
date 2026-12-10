import type {
  Appointment,
  Company,
  ServiceItem,
  StaffMember,
  TimeSlot,
  UserProfile,
} from '../types.ts';
import { getActiveStoredLocale } from './appPreferences.ts';

export const PLANNING_CACHE_VERSION = 1;
const CACHE_PREFIX = `rdvpro_planning_cache_v${PLANNING_CACHE_VERSION}`;
const LAST_COMPANY_ID_KEY = `${CACHE_PREFIX}:last_company_id`;
const CLIENT_DIRECTORY_KEY = `${CACHE_PREFIX}:client_directory`;

export interface CompanyPlanningCacheEntry {
  version: number;
  companyId: string;
  ownerId: string;
  cachedAtIso: string;
  company: Company;
  appointments: Appointment[];
  staff: StaffMember[];
  slots: TimeSlot[];
}

export interface ClientDirectoryCacheEntry {
  version: number;
  cachedAtIso: string;
  selectedCompanyId: string | null;
  companies: Company[];
}

export interface ClientCompanyDetailCacheEntry {
  version: number;
  companyId: string;
  cachedAtIso: string;
  services: ServiceItem[];
  staff: StaffMember[];
  slots: TimeSlot[];
}

export interface ClientAppointmentsCacheEntry {
  version: number;
  clientUid: string;
  cachedAtIso: string;
  appointments: Appointment[];
}

export interface CachedUserProfileEntry {
  version: number;
  cachedAtIso: string;
  profile: UserProfile;
}

function getStorage(): Storage | null {
  try {
    if (typeof globalThis === 'undefined') return null;
    const storage = (globalThis as { localStorage?: Storage }).localStorage;
    if (!storage) return null;
    return storage;
  } catch {
    return null;
  }
}

function safeJsonParse<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function stripHeavyMediaFields<T>(value: T): T {
  return JSON.parse(
    JSON.stringify(value, (key, val) => {
      if (
        (key === 'logoUrl' || key === 'clientPhotoUrl' || key === 'photoUrl' || key === 'senderPhotoUrl') &&
        typeof val === 'string' &&
        val.startsWith('data:') &&
        val.length > 2048
      ) {
        return null;
      }
      return val;
    }),
  ) as T;
}

function serializePlain<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function writeStorageJson<T>(key: string, payload: T): boolean {
  const storage = getStorage();
  if (!storage) return false;
  try {
    storage.setItem(key, JSON.stringify(payload));
    return true;
  } catch {
    try {
      const compact = stripHeavyMediaFields(payload);
      storage.setItem(key, JSON.stringify(compact));
      return true;
    } catch {
      return false;
    }
  }
}

function readStorageJson<T>(key: string): T | null {
  const storage = getStorage();
  if (!storage) return null;
  try {
    return safeJsonParse<T>(storage.getItem(key));
  } catch {
    return null;
  }
}

function companyPlanningKey(companyId: string): string {
  return `${CACHE_PREFIX}:company:${companyId}`;
}

function ownedCompaniesKey(ownerUid: string): string {
  return `${CACHE_PREFIX}:owned_companies:${ownerUid}`;
}

function clientCompanyDetailKey(companyId: string): string {
  return `${CACHE_PREFIX}:client_company_detail:${companyId}`;
}

function clientAppointmentsKey(clientUid: string): string {
  return `${CACHE_PREFIX}:client_appointments:${clientUid}`;
}

function userProfileKey(uid: string): string {
  return `${CACHE_PREFIX}:user_profile:${uid}`;
}

export function isBrowserOnline(): boolean {
  try {
    if (typeof navigator === 'undefined') return true;
    return navigator.onLine !== false;
  } catch {
    return true;
  }
}

export function subscribeOnlineStatus(onChange: (online: boolean) => void): () => void {
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') {
    return () => undefined;
  }
  const handleOnline = () => onChange(true);
  const handleOffline = () => onChange(false);
  window.addEventListener('online', handleOnline);
  window.addEventListener('offline', handleOffline);
  return () => {
    window.removeEventListener('online', handleOnline);
    window.removeEventListener('offline', handleOffline);
  };
}

export function formatCacheSyncLabel(
  cachedAtIso: string | null | undefined,
  locale?: string,
): string {
  if (!cachedAtIso) return '—';
  const parsed = new Date(cachedAtIso);
  if (Number.isNaN(parsed.getTime())) return '—';
  const resolvedLocale = locale ?? getActiveStoredLocale();
  try {
    const datePart = new Intl.DateTimeFormat(resolvedLocale, {
      day: '2-digit',
      month: 'short',
    }).format(parsed);
    const timePart = new Intl.DateTimeFormat(resolvedLocale, {
      hour: '2-digit',
      minute: '2-digit',
    }).format(parsed);
    return `${datePart} · ${timePart}`;
  } catch {
    return parsed.toISOString().slice(0, 16).replace('T', ' ');
  }
}

export function saveLastPlanningCompanyId(companyId: string | null): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    if (companyId && companyId.trim()) {
      storage.setItem(LAST_COMPANY_ID_KEY, companyId.trim());
    } else {
      storage.removeItem(LAST_COMPANY_ID_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadLastPlanningCompanyId(): string | null {
  const storage = getStorage();
  if (!storage) return null;
  try {
    const value = storage.getItem(LAST_COMPANY_ID_KEY);
    return value && value.trim() ? value.trim() : null;
  } catch {
    return null;
  }
}

export function saveCachedUserProfile(profile: UserProfile): void {
  if (!profile?.uid) return;
  const entry: CachedUserProfileEntry = {
    version: PLANNING_CACHE_VERSION,
    cachedAtIso: new Date().toISOString(),
    profile: serializePlain(profile),
  };
  writeStorageJson(userProfileKey(profile.uid), entry);
  if (profile.activeCompanyId) {
    saveLastPlanningCompanyId(profile.activeCompanyId);
  }
}

export function loadCachedUserProfile(uid: string): UserProfile | null {
  if (!uid) return null;
  const parsed = readStorageJson<CachedUserProfileEntry>(userProfileKey(uid));
  if (
    !parsed ||
    parsed.version !== PLANNING_CACHE_VERSION ||
    !parsed.profile ||
    parsed.profile.uid !== uid
  ) {
    return null;
  }
  return parsed.profile;
}

export function clearCachedUserProfile(uid?: string): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    if (uid) {
      storage.removeItem(userProfileKey(uid));
    }
  } catch {
    // Ignore storage errors
  }
}

export function saveOwnedCompaniesCache(ownerUid: string, companies: Company[]): void {
  if (!ownerUid) return;
  writeStorageJson(ownedCompaniesKey(ownerUid), {
    version: PLANNING_CACHE_VERSION,
    ownerUid,
    cachedAtIso: new Date().toISOString(),
    companies: serializePlain(companies),
  });
}

export function loadOwnedCompaniesCache(ownerUid: string): Company[] {
  if (!ownerUid) return [];
  const parsed = readStorageJson<{
    version?: number;
    ownerUid?: string;
    companies?: Company[];
  }>(ownedCompaniesKey(ownerUid));
  if (
    !parsed ||
    parsed.version !== PLANNING_CACHE_VERSION ||
    parsed.ownerUid !== ownerUid ||
    !Array.isArray(parsed.companies)
  ) {
    return [];
  }
  return parsed.companies;
}

export function saveCompanyPlanningCache(input: {
  company: Company;
  appointments: Appointment[];
  staff: StaffMember[];
  slots: TimeSlot[];
  cachedAtIso?: string;
}): CompanyPlanningCacheEntry | null {
  if (!input.company?.id) return null;
  const entry: CompanyPlanningCacheEntry = {
    version: PLANNING_CACHE_VERSION,
    companyId: input.company.id,
    ownerId: input.company.ownerId,
    cachedAtIso: input.cachedAtIso ?? new Date().toISOString(),
    company: serializePlain(input.company),
    appointments: serializePlain(input.appointments),
    staff: serializePlain(input.staff),
    slots: serializePlain(input.slots),
  };
  const ok = writeStorageJson(companyPlanningKey(input.company.id), entry);
  if (ok) {
    saveLastPlanningCompanyId(input.company.id);
  }
  return ok ? entry : null;
}

export function loadCompanyPlanningCache(companyId: string): CompanyPlanningCacheEntry | null {
  if (!companyId) return null;
  const parsed = readStorageJson<CompanyPlanningCacheEntry>(companyPlanningKey(companyId));
  if (
    !parsed ||
    parsed.version !== PLANNING_CACHE_VERSION ||
    parsed.companyId !== companyId ||
    !parsed.company ||
    !Array.isArray(parsed.appointments) ||
    !Array.isArray(parsed.staff) ||
    !Array.isArray(parsed.slots)
  ) {
    return null;
  }
  return parsed;
}

export function saveClientDirectoryCache(
  companies: Company[],
  selectedCompanyId?: string | null,
  cachedAtIso?: string,
): ClientDirectoryCacheEntry | null {
  const entry: ClientDirectoryCacheEntry = {
    version: PLANNING_CACHE_VERSION,
    cachedAtIso: cachedAtIso ?? new Date().toISOString(),
    selectedCompanyId: selectedCompanyId ?? null,
    companies: serializePlain(companies),
  };
  const ok = writeStorageJson(CLIENT_DIRECTORY_KEY, entry);
  return ok ? entry : null;
}

export function loadClientDirectoryCache(): ClientDirectoryCacheEntry | null {
  const parsed = readStorageJson<ClientDirectoryCacheEntry>(CLIENT_DIRECTORY_KEY);
  if (
    !parsed ||
    parsed.version !== PLANNING_CACHE_VERSION ||
    !Array.isArray(parsed.companies)
  ) {
    return null;
  }
  return parsed;
}

export function saveClientCompanyDetailCache(input: {
  companyId: string;
  services: ServiceItem[];
  staff: StaffMember[];
  slots: TimeSlot[];
  cachedAtIso?: string;
}): ClientCompanyDetailCacheEntry | null {
  if (!input.companyId) return null;
  const entry: ClientCompanyDetailCacheEntry = {
    version: PLANNING_CACHE_VERSION,
    companyId: input.companyId,
    cachedAtIso: input.cachedAtIso ?? new Date().toISOString(),
    services: serializePlain(input.services),
    staff: serializePlain(input.staff),
    slots: serializePlain(input.slots),
  };
  const ok = writeStorageJson(clientCompanyDetailKey(input.companyId), entry);
  return ok ? entry : null;
}

export function loadClientCompanyDetailCache(
  companyId: string,
): ClientCompanyDetailCacheEntry | null {
  if (!companyId) return null;
  const parsed = readStorageJson<ClientCompanyDetailCacheEntry>(
    clientCompanyDetailKey(companyId),
  );
  if (
    !parsed ||
    parsed.version !== PLANNING_CACHE_VERSION ||
    parsed.companyId !== companyId ||
    !Array.isArray(parsed.services) ||
    !Array.isArray(parsed.staff) ||
    !Array.isArray(parsed.slots)
  ) {
    return null;
  }
  return parsed;
}

export function saveClientAppointmentsCache(
  clientUid: string,
  appointments: Appointment[],
  cachedAtIso?: string,
): ClientAppointmentsCacheEntry | null {
  if (!clientUid) return null;
  const entry: ClientAppointmentsCacheEntry = {
    version: PLANNING_CACHE_VERSION,
    clientUid,
    cachedAtIso: cachedAtIso ?? new Date().toISOString(),
    appointments: serializePlain(appointments),
  };
  const ok = writeStorageJson(clientAppointmentsKey(clientUid), entry);
  return ok ? entry : null;
}

export function loadClientAppointmentsCache(
  clientUid: string,
): ClientAppointmentsCacheEntry | null {
  if (!clientUid) return null;
  const parsed = readStorageJson<ClientAppointmentsCacheEntry>(
    clientAppointmentsKey(clientUid),
  );
  if (
    !parsed ||
    parsed.version !== PLANNING_CACHE_VERSION ||
    parsed.clientUid !== clientUid ||
    !Array.isArray(parsed.appointments)
  ) {
    return null;
  }
  return parsed;
}

export function findCachedAppointmentById(
  appointmentId: string,
  uid?: string | null,
): { appointment: Appointment; cachedAtIso: string } | null {
  if (!appointmentId) return null;
  if (uid) {
    const clientEntry = loadClientAppointmentsCache(uid);
    const clientMatch = clientEntry?.appointments.find((a) => a.id === appointmentId);
    if (clientMatch && clientEntry) {
      return { appointment: clientMatch, cachedAtIso: clientEntry.cachedAtIso };
    }
  }
  const lastCompanyId = loadLastPlanningCompanyId();
  if (lastCompanyId) {
    const companyEntry = loadCompanyPlanningCache(lastCompanyId);
    const companyMatch = companyEntry?.appointments.find((a) => a.id === appointmentId);
    if (companyMatch && companyEntry) {
      if (!uid || companyMatch.companyOwnerId === uid || companyMatch.clientUid === uid) {
        return { appointment: companyMatch, cachedAtIso: companyEntry.cachedAtIso };
      }
    }
  }
  const storage = getStorage();
  if (!storage) return null;
  try {
    for (let i = 0; i < storage.length; i += 1) {
      const key = storage.key(i);
      if (!key || !key.startsWith(`${CACHE_PREFIX}:company:`)) continue;
      const entry = readStorageJson<CompanyPlanningCacheEntry>(key);
      const match = entry?.appointments?.find((a) => a.id === appointmentId);
      if (match && entry) {
        if (!uid || match.companyOwnerId === uid || match.clientUid === uid) {
          return { appointment: match, cachedAtIso: entry.cachedAtIso };
        }
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function clearPrivatePlanningCaches(uid?: string): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    const keysToRemove: string[] = [LAST_COMPANY_ID_KEY];
    for (let i = 0; i < storage.length; i += 1) {
      const key = storage.key(i);
      if (!key) continue;
      if (
        key.startsWith(`${CACHE_PREFIX}:company:`) ||
        key.startsWith(`${CACHE_PREFIX}:owned_companies:`) ||
        key.startsWith(`${CACHE_PREFIX}:client_appointments:`) ||
        key.startsWith(`${CACHE_PREFIX}:user_profile:`)
      ) {
        if (
          !uid ||
          key === ownedCompaniesKey(uid) ||
          key === clientAppointmentsKey(uid) ||
          key === userProfileKey(uid) ||
          key.startsWith(`${CACHE_PREFIX}:company:`)
        ) {
          keysToRemove.push(key);
        }
      }
    }
    for (const k of keysToRemove) {
      storage.removeItem(k);
    }
  } catch {
    // Ignore storage errors
  }
}

export function shouldShowCachedOfflineBanner(params: {
  isOnline: boolean;
  hasCachedData: boolean;
}): boolean {
  return !params.isOnline && params.hasCachedData;
}
