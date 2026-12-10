import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import type {
  Appointment,
  AppointmentAnalysis,
  AppointmentEvent,
  AppointmentMessage,
  AppointmentStatus,
  AppointmentUrgency,
  Company,
  CompanySettings,
  EmailTemplate,
  EmailTemplateEventType,
  ServiceItem,
  StaffMember,
  TimeSlot,
  UserProfile,
} from '../types.ts';
import { db, handleFirestoreError, OperationType } from './firebase.ts';
import {
  DEFAULT_EMAIL_TEMPLATES,
  validateEmailTemplateInput,
  type EmailTemplateDraft,
} from './emailTemplates.ts';
import {
  buildDefaultServiceForSector,
  canTransitionAppointmentStatus,
  clampString,
  nonEmptyOrNull,
  normalizeDateIso,
  normalizeTimeHHMM,
} from './siValidation.ts';
import { sanitizeAvatarImageUrl } from './imageUpload.ts';
import {
  buildAppointmentSlotId,
  buildAppointmentSlotPayload,
  findMissingOrOutdatedAppointmentSlots,
  normalizeOpeningDays,
} from './scheduleSlots.ts';

function addDaysIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function subscribeCompanies(
  onData: (companies: Company[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const path = 'companies';
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const list: Company[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Company, 'id'>),
      }));
      list.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export function subscribeCompanyServices(
  companyId: string,
  onData: (services: ServiceItem[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const path = `companies/${companyId}/services`;
  return onSnapshot(
    collection(db, 'companies', companyId, 'services'),
    (snapshot) => {
      const items: ServiceItem[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ServiceItem, 'id'>),
      }));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export function subscribeCompanyStaff(
  companyId: string,
  onData: (staff: StaffMember[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const path = `companies/${companyId}/staff`;
  return onSnapshot(
    collection(db, 'companies', companyId, 'staff'),
    (snapshot) => {
      const items: StaffMember[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<StaffMember, 'id'>),
      }));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function fetchCompanyPublicCatalog(companyId: string): Promise<{
  services: ServiceItem[];
  staff: StaffMember[];
  slots: TimeSlot[];
}> {
  const path = `companies/${companyId}`;
  try {
    const [srvSnap, staffSnap, slotsSnap] = await Promise.all([
      getDocs(collection(db, 'companies', companyId, 'services')),
      getDocs(collection(db, 'companies', companyId, 'staff')),
      getDocs(collection(db, 'companies', companyId, 'slots')),
    ]);
    const services: ServiceItem[] = srvSnap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<ServiceItem, 'id'>) }))
      .filter((s) => s.active !== false);
    const staff: StaffMember[] = staffSnap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<StaffMember, 'id'>) }))
      .filter((m) => m.active !== false);
    const slots: TimeSlot[] = slotsSnap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<TimeSlot, 'id'>) }))
      .filter((sl) => sl.active !== false);
    slots.sort((a, b) =>
      a.date === b.date ? a.startTime.localeCompare(b.startTime) : a.date.localeCompare(b.date),
    );
    return { services, staff, slots };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getCompanySettingsDoc(companyId: string): Promise<CompanySettings | null> {
  const path = `companies/${companyId}/settings/default`;
  try {
    const snap = await getDoc(doc(db, 'companies', companyId, 'settings', 'default'));
    if (!snap.exists()) return null;
    return snap.data() as CompanySettings;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCompanyProfile(
  companyId: string,
  ownerId: string,
  patch: {
    name: string;
    sector: string;
    city: string;
    locality?: string;
    country?: string;
    address: string;
    latitude?: number;
    longitude?: number;
    publicPhone: string;
    contactEmail: string;
    openingDays: string[];
    openingTime: string;
    closingTime: string;
    averageDuration: number;
    logoUrl?: string | null;
  },
): Promise<void> {
  const path = `companies/${companyId}`;
  try {
    const cleanCity = clampString(patch.city || patch.locality || '', 80);
    const cleanLocality = clampString(patch.locality || patch.city || '', 80);
    const cleanCountry = clampString(patch.country || '', 80);
    const updatePayload: Record<string, unknown> = {
      name: clampString(patch.name, 120),
      sector: clampString(patch.sector, 80),
      city: cleanCity,
      address: clampString(patch.address, 200),
      publicPhone: clampString(patch.publicPhone, 40),
      contactEmail: clampString(patch.contactEmail, 120),
      openingDays: normalizeOpeningDays(patch.openingDays),
      openingTime: clampString(patch.openingTime, 5),
      closingTime: clampString(patch.closingTime, 5),
      averageDuration: Math.min(240, Math.max(15, Number(patch.averageDuration) || 30)),
      updatedAt: serverTimestamp(),
    };
    if (cleanLocality.length >= 2) {
      updatePayload.locality = cleanLocality;
    }
    if (cleanCountry.length >= 2) {
      updatePayload.country = cleanCountry;
    }
    if (
      patch.latitude !== undefined &&
      Number.isFinite(patch.latitude) &&
      patch.latitude >= -90 &&
      patch.latitude <= 90 &&
      patch.longitude !== undefined &&
      Number.isFinite(patch.longitude) &&
      patch.longitude >= -180 &&
      patch.longitude <= 180
    ) {
      updatePayload.latitude = Number(patch.latitude.toFixed(6));
      updatePayload.longitude = Number(patch.longitude.toFixed(6));
    }
    if (patch.logoUrl !== undefined) {
      updatePayload.logoUrl = sanitizeAvatarImageUrl(patch.logoUrl);
    }
    await updateDoc(doc(db, 'companies', companyId), updatePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
  void ownerId;
}

export async function updateCompanyScheduleConfig(
  companyId: string,
  patch: {
    openingDays?: string[];
    openingTime?: string;
    closingTime?: string;
    averageDuration?: number;
  },
): Promise<void> {
  const path = `companies/${companyId}`;
  try {
    const updatePayload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (patch.openingDays !== undefined) {
      updatePayload.openingDays = normalizeOpeningDays(patch.openingDays);
    }
    if (patch.openingTime !== undefined) {
      const safeOpen = normalizeTimeHHMM(patch.openingTime);
      if (safeOpen) updatePayload.openingTime = safeOpen;
    }
    if (patch.closingTime !== undefined) {
      const safeClose = normalizeTimeHHMM(patch.closingTime);
      if (safeClose) updatePayload.closingTime = safeClose;
    }
    if (patch.averageDuration !== undefined) {
      updatePayload.averageDuration = Math.min(
        240,
        Math.max(15, Math.round(Number(patch.averageDuration) || 30)),
      );
    }
    await updateDoc(doc(db, 'companies', companyId), updatePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createCompanyRecord(
  ownerId: string,
  input: {
    name: string;
    sector: string;
    city: string;
    locality?: string;
    country?: string;
    address: string;
    latitude?: number;
    longitude?: number;
    publicPhone: string;
    contactEmail: string;
    openingDays: string[];
    openingTime: string;
    closingTime: string;
    averageDuration: number;
    ownerDisplayName?: string;
    logoUrl?: string | null;
  },
): Promise<string> {
  const name = clampString(input.name, 120);
  const sector = clampString(input.sector, 80);
  const city = clampString(input.city || input.locality || '', 80);
  const locality = clampString(input.locality || input.city || '', 80);
  const country = clampString(input.country || '', 80);
  const address = clampString(input.address, 200);
  const publicPhone = clampString(input.publicPhone, 40);
  const contactEmail = clampString(input.contactEmail, 120);

  if (name.length < 2) throw new Error('Le nom de l’établissement doit contenir au moins 2 caractères.');
  if (sector.length < 2) throw new Error('Le secteur d’activité doit contenir au moins 2 caractères.');
  if (city.length < 2 || locality.length < 2) {
    throw new Error('La localité / ville doit contenir au moins 2 caractères.');
  }
  if (country.length < 2) throw new Error('Le pays de l’établissement est requis.');
  if (address.length < 3) throw new Error('L’adresse doit contenir au moins 3 caractères.');
  if (publicPhone.length < 4) throw new Error('Le téléphone doit contenir au moins 4 caractères.');
  if (contactEmail.length < 3 || !contactEmail.includes('@')) {
    throw new Error('Une adresse e-mail de contact valide est requise.');
  }

  const lat = Number(input.latitude);
  const lng = Number(input.longitude);
  if (
    !Number.isFinite(lat) ||
    lat < -90 ||
    lat > 90 ||
    !Number.isFinite(lng) ||
    lng < -180 ||
    lng > 180
  ) {
    throw new Error('La géolocalisation GPS (latitude / longitude) de l’établissement est invalide.');
  }

  const ts = Date.now();
  const companyId = `comp_${ts}`;
  const serviceId = `srv_${ts}`;
  const staffId = `stf_${ts}`;
  const path = `companies/${companyId}`;

  const openTime = normalizeTimeHHMM(input.openingTime) ?? '08:00';
  const closeTime = normalizeTimeHHMM(input.closingTime) ?? '18:30';
  const defaultSrv = buildDefaultServiceForSector(sector);

  try {
    await setDoc(doc(db, 'companies', companyId), {
      ownerId,
      name,
      sector,
      city,
      locality,
      country,
      address,
      publicPhone,
      contactEmail,
      latitude: Number(lat.toFixed(6)),
      longitude: Number(lng.toFixed(6)),
      openingDays:
        input.openingDays.length > 0
          ? normalizeOpeningDays(input.openingDays)
          : ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'],
      openingTime: openTime,
      closingTime: closeTime,
      averageDuration: Math.min(240, Math.max(15, Number(input.averageDuration) || 30)),
      rating: 4.8,
      reviewCount: 1,
      logoUrl: sanitizeAvatarImageUrl(input.logoUrl),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const batch = writeBatch(db);
    batch.set(doc(db, 'companies', companyId, 'settings', 'default'), {
      companyId,
      ownerId,
      reminder24h: true,
      reminder2h: true,
      reminder30m: true,
      followUpMessage: false,
      calendarSyncStatus: 'not_connected',
      aiEnabled: true,
      aiInstructions: null,
      bufferMinutes: 10,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'companies', companyId, 'services', serviceId), {
      companyId,
      ownerId,
      title: clampString(defaultSrv.title, 100),
      category: clampString(defaultSrv.category, 60),
      durationMinutes: defaultSrv.durationMinutes,
      priceAmount: defaultSrv.priceAmount,
      currency: defaultSrv.currency,
      active: true,
      createdAt: serverTimestamp(),
    });
    batch.set(doc(db, 'companies', companyId, 'staff', staffId), {
      companyId,
      ownerId,
      displayName: clampString(input.ownerDisplayName || `Responsable ${name}`, 100),
      roleTitle: 'Responsable de compte',
      specialty: clampString(sector, 100),
      active: true,
      createdAt: serverTimestamp(),
    });
    DEFAULT_EMAIL_TEMPLATES.forEach((tpl, idx) => {
      batch.set(
        doc(db, 'companies', companyId, 'emailTemplates', `tpl_def_${tpl.eventType}_${ts}_${idx}`),
        {
          companyId,
          ownerId,
          name: clampString(tpl.name, 80),
          eventType: tpl.eventType,
          subject: clampString(tpl.subject, 160),
          body: clampString(tpl.body, 2000),
          active: tpl.active,
          isDefault: tpl.isDefault,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      );
    });
    await batch.commit();
    return companyId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function ensureCompanyAccountSetup(
  company: Company,
  ownerUid: string,
  ownerDisplayName?: string,
): Promise<void> {
  if (company.ownerId !== ownerUid) return;
  const path = `companies/${company.id}`;
  try {
    const [settingsSnap, servicesSnap, staffSnap] = await Promise.all([
      getDoc(doc(db, 'companies', company.id, 'settings', 'default')),
      getDocs(collection(db, 'companies', company.id, 'services')),
      getDocs(collection(db, 'companies', company.id, 'staff')),
    ]);

    const batch = writeBatch(db);
    let dirty = false;

    if (!settingsSnap.exists()) {
      batch.set(doc(db, 'companies', company.id, 'settings', 'default'), {
        companyId: company.id,
        ownerId: ownerUid,
        reminder24h: true,
        reminder2h: true,
        reminder30m: true,
        followUpMessage: false,
        calendarSyncStatus: 'not_connected',
        aiEnabled: true,
        aiInstructions: null,
        bufferMinutes: 10,
        updatedAt: serverTimestamp(),
      });
      dirty = true;
    }

    if (servicesSnap.empty) {
      const defaultSrv = buildDefaultServiceForSector(company.sector);
      const srvId = `srv_auto_${Date.now()}`;
      batch.set(doc(db, 'companies', company.id, 'services', srvId), {
        companyId: company.id,
        ownerId: ownerUid,
        title: clampString(defaultSrv.title, 100),
        category: clampString(defaultSrv.category, 60),
        durationMinutes: defaultSrv.durationMinutes,
        priceAmount: defaultSrv.priceAmount,
        currency: defaultSrv.currency,
        active: true,
        createdAt: serverTimestamp(),
      });
      dirty = true;
    }

    if (staffSnap.empty) {
      const stfId = `stf_auto_${Date.now()}`;
      batch.set(doc(db, 'companies', company.id, 'staff', stfId), {
        companyId: company.id,
        ownerId: ownerUid,
        displayName: clampString(ownerDisplayName || `Responsable ${company.name}`, 100),
        roleTitle: 'Responsable de compte',
        specialty: clampString(company.sector, 100),
        active: true,
        createdAt: serverTimestamp(),
      });
      dirty = true;
    }

    if (dirty) {
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveCompanySettingsDoc(
  companyId: string,
  ownerId: string,
  patch: Omit<CompanySettings, 'companyId' | 'ownerId' | 'updatedAt'>,
): Promise<void> {
  const path = `companies/${companyId}/settings/default`;
  try {
    const ref = doc(db, 'companies', companyId, 'settings', 'default');
    const existingSnap = await getDoc(ref);
    const payload = {
      companyId,
      ownerId,
      reminder24h: Boolean(patch.reminder24h),
      reminder2h: Boolean(patch.reminder2h),
      reminder30m: patch.reminder30m !== false,
      followUpMessage: Boolean(patch.followUpMessage),
      calendarSyncStatus: patch.calendarSyncStatus,
      aiEnabled: Boolean(patch.aiEnabled),
      aiInstructions: patch.aiInstructions ? clampString(patch.aiInstructions, 1200) : null,
      bufferMinutes: Math.min(60, Math.max(0, Number(patch.bufferMinutes) || 10)),
      updatedAt: serverTimestamp(),
    };
    if (existingSnap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function addServiceItem(
  companyId: string,
  ownerId: string,
  input: {
    title: string;
    category: string;
    durationMinutes: number;
    priceAmount: number;
    currency: string;
  },
): Promise<void> {
  const serviceId = `srv_${Date.now()}`;
  const path = `companies/${companyId}/services/${serviceId}`;
  try {
    await setDoc(doc(db, 'companies', companyId, 'services', serviceId), {
      companyId,
      ownerId,
      title: clampString(input.title, 100),
      category: clampString(input.category, 60),
      durationMinutes: Math.min(240, Math.max(15, Number(input.durationMinutes) || 30)),
      priceAmount: Math.max(0, Number(input.priceAmount) || 0),
      currency: clampString(input.currency || 'FCFA', 6),
      active: true,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleServiceActive(
  companyId: string,
  serviceId: string,
  active: boolean,
): Promise<void> {
  const path = `companies/${companyId}/services/${serviceId}`;
  try {
    await updateDoc(doc(db, 'companies', companyId, 'services', serviceId), { active });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeServiceItem(companyId: string, serviceId: string): Promise<void> {
  const path = `companies/${companyId}/services/${serviceId}`;
  try {
    await deleteDoc(doc(db, 'companies', companyId, 'services', serviceId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addStaffMember(
  companyId: string,
  ownerId: string,
  input: {
    displayName: string;
    roleTitle: string;
    specialty: string;
  },
): Promise<void> {
  const staffId = `stf_${Date.now()}`;
  const path = `companies/${companyId}/staff/${staffId}`;
  try {
    await setDoc(doc(db, 'companies', companyId, 'staff', staffId), {
      companyId,
      ownerId,
      displayName: clampString(input.displayName, 100),
      roleTitle: clampString(input.roleTitle, 80),
      specialty: clampString(input.specialty, 100),
      active: true,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleStaffActive(
  companyId: string,
  staffId: string,
  active: boolean,
): Promise<void> {
  const path = `companies/${companyId}/staff/${staffId}`;
  try {
    await updateDoc(doc(db, 'companies', companyId, 'staff', staffId), { active });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeStaffMember(companyId: string, staffId: string): Promise<void> {
  const path = `companies/${companyId}/staff/${staffId}`;
  try {
    await deleteDoc(doc(db, 'companies', companyId, 'staff', staffId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeCompanySlots(
  companyId: string,
  onData: (slots: TimeSlot[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const path = `companies/${companyId}/slots`;
  return onSnapshot(
    collection(db, 'companies', companyId, 'slots'),
    (snapshot) => {
      const items: TimeSlot[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<TimeSlot, 'id'>),
      }));
      items.sort((a, b) =>
        a.date === b.date ? a.startTime.localeCompare(b.startTime) : a.date.localeCompare(b.date),
      );
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function addTimeSlot(
  companyId: string,
  ownerId: string,
  input: {
    date: string;
    startTime: string;
    endTime: string;
    label?: string;
  },
): Promise<void> {
  const slotId = `slot_${Date.now()}`;
  const path = `companies/${companyId}/slots/${slotId}`;
  const safeDate = normalizeDateIso(input.date) ?? addDaysIso(0);
  const safeStart = normalizeTimeHHMM(input.startTime) ?? '08:00';
  const safeEnd = normalizeTimeHHMM(input.endTime) ?? '08:30';
  try {
    await setDoc(doc(db, 'companies', companyId, 'slots', slotId), {
      companyId,
      ownerId,
      date: safeDate,
      startTime: safeStart,
      endTime: safeEnd,
      label: clampString(input.label || 'Plage disponible', 80),
      active: true,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleTimeSlotActive(
  companyId: string,
  slotId: string,
  active: boolean,
): Promise<void> {
  const path = `companies/${companyId}/slots/${slotId}`;
  try {
    await updateDoc(doc(db, 'companies', companyId, 'slots', slotId), { active });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeTimeSlot(companyId: string, slotId: string): Promise<void> {
  const path = `companies/${companyId}/slots/${slotId}`;
  try {
    await deleteDoc(doc(db, 'companies', companyId, 'slots', slotId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeClientAppointments(
  clientUid: string,
  onData: (appointments: Appointment[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const path = 'appointments';
  const q = query(collection(db, path), where('clientUid', '==', clientUid));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: Appointment[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Appointment, 'id'>),
      }));
      items.sort((a, b) => b.id.localeCompare(a.id));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export function subscribeCompanyAppointments(
  companyOwnerId: string,
  companyId: string,
  onData: (appointments: Appointment[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const path = 'appointments';
  const q = query(
    collection(db, path),
    where('companyOwnerId', '==', companyOwnerId),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: Appointment[] = snapshot.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Appointment, 'id'>),
        }))
        .filter((item) => item.companyId === companyId);
      items.sort((a, b) => b.id.localeCompare(a.id));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export function subscribeOwnerAppointments(
  companyOwnerId: string,
  companyId: string | null | undefined,
  onData: (appointments: Appointment[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const path = 'appointments';
  const q = query(
    collection(db, path),
    where('companyOwnerId', '==', companyOwnerId),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: Appointment[] = snapshot.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Appointment, 'id'>),
        }))
        .filter((item) => (!companyId ? true : item.companyId === companyId));
      items.sort((a, b) => b.id.localeCompare(a.id));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export function subscribeAppointmentById(
  appointmentId: string,
  onData: (appointment: Appointment | null) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const path = `appointments/${appointmentId}`;
  return onSnapshot(
    doc(db, 'appointments', appointmentId),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData({ id: snap.id, ...(snap.data() as Omit<Appointment, 'id'>) });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export function subscribeAppointmentEvents(
  appointmentId: string,
  onData: (events: AppointmentEvent[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const path = `appointments/${appointmentId}/events`;
  return onSnapshot(
    collection(db, 'appointments', appointmentId, 'events'),
    (snapshot) => {
      const events: AppointmentEvent[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<AppointmentEvent, 'id'>),
      }));
      events.sort((a, b) => a.id.localeCompare(b.id));
      onData(events);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export function subscribeAppointmentMessages(
  appointmentId: string,
  onData: (messages: AppointmentMessage[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const path = `appointments/${appointmentId}/messages`;
  return onSnapshot(
    collection(db, 'appointments', appointmentId, 'messages'),
    (snapshot) => {
      const msgs: AppointmentMessage[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<AppointmentMessage, 'id'>),
      }));
      msgs.sort((a, b) => a.id.localeCompare(b.id));
      onData(msgs);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function sendAppointmentMessage(
  appointmentId: string,
  senderUid: string,
  senderName: string,
  senderRole: 'client' | 'company' | 'ai',
  body: string,
  senderPhotoUrl?: string | null,
): Promise<void> {
  const msgId = `msg_${Date.now()}`;
  const path = `appointments/${appointmentId}/messages/${msgId}`;
  try {
    await setDoc(doc(db, 'appointments', appointmentId, 'messages', msgId), {
      appointmentId,
      senderUid,
      senderName: clampString(senderName, 100),
      senderRole,
      senderPhotoUrl: sanitizeAvatarImageUrl(senderPhotoUrl),
      body: clampString(body, 1000),
      readByClient: senderRole === 'client',
      readByCompany: senderRole === 'company',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function markAppointmentMessagesRead(
  appointmentId: string,
  viewerRole: 'client' | 'company',
  messages: AppointmentMessage[],
): Promise<void> {
  const unread = messages.filter((m) =>
    viewerRole === 'client' ? !m.readByClient : !m.readByCompany,
  );
  if (unread.length === 0) return;

  const path = `appointments/${appointmentId}/messages`;
  try {
    const batch = writeBatch(db);
    for (const msg of unread) {
      batch.update(
        doc(db, 'appointments', appointmentId, 'messages', msg.id),
        viewerRole === 'client' ? { readByClient: true } : { readByCompany: true },
      );
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createAppointmentRecord(
  actorUid: string,
  input: {
    company: Company;
    clientUid: string;
    clientName: string;
    clientEmail: string;
    clientPhone: string;
    clientProfession: string;
    clientPhotoUrl?: string | null;
    service?: ServiceItem | null;
    staff?: StaffMember | null;
    requestedDate: string;
    requestedTime?: string;
    reason: string;
    urgency?: AppointmentUrgency;
    analysis?: AppointmentAnalysis | null;
  },
): Promise<Appointment> {
  const appointmentId = `apt_${Date.now()}`;
  const eventId = `evt_${Date.now()}`;
  const path = `appointments/${appointmentId}`;

  const safeRequestedDate = normalizeDateIso(input.requestedDate) ?? addDaysIso(1);
  const safeRequestedTime = normalizeTimeHHMM(input.requestedTime);
  const safeReason = clampString(input.reason, 1000);
  const safePhone = clampString(input.clientPhone || '+241 06 00 00 00', 40);

  const payload = {
    companyId: input.company.id,
    companyOwnerId: input.company.ownerId,
    companyName: clampString(input.company.name, 120),
    clientUid: input.clientUid,
    clientName: clampString(input.clientName || 'Client RDV Pro', 100),
    clientEmail: clampString(input.clientEmail || 'client@rdvpro.fr', 120),
    clientPhone: safePhone.length >= 4 ? safePhone : '+241 06 00 00 00',
    clientProfession: clampString(input.clientProfession || 'Particulier', 80),
    clientPhotoUrl: sanitizeAvatarImageUrl(input.clientPhotoUrl),
    serviceId: input.service?.id ?? input.analysis?.matchedServiceId ?? null,
    serviceName: nonEmptyOrNull(input.service?.title ?? input.analysis?.service, 120),
    staffId: input.staff?.id ?? null,
    staffName: nonEmptyOrNull(
      input.staff?.displayName ?? input.analysis?.recommendedStaffName,
      100,
    ),
    estimatedDurationMinutes: Math.min(
      240,
      Math.max(
        15,
        Number(
          input.service?.durationMinutes ??
            input.analysis?.durationMinutes ??
            input.company.averageDuration,
        ) || 30,
      ),
    ),
    priceAmount: input.service?.priceAmount ?? null,
    requestedDate: safeRequestedDate,
    requestedTime: safeRequestedTime,
    proposedDate: null,
    proposedTime: null,
    reason: safeReason.length >= 3 ? safeReason : `${safeReason} (RDV)`.trim(),
    status: 'pending' as AppointmentStatus,
    urgency: input.urgency ?? input.analysis?.urgency ?? 'normal',
    aiSummary: nonEmptyOrNull(input.analysis?.summary, 600),
    aiConfidence: input.analysis?.confidence ?? null,
    aiReason: nonEmptyOrNull(input.analysis?.recommendation.reason, 600),
    suggestedReply: nonEmptyOrNull(input.analysis?.suggestedReply, 800),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'appointments', appointmentId), payload);
    batch.set(doc(db, 'appointments', appointmentId, 'events', eventId), {
      appointmentId,
      actorUid,
      actorRole: actorUid === input.company.ownerId ? 'company' : 'client',
      action: 'Demande créée',
      detail: `Demande transmise à ${payload.companyName} pour le ${payload.requestedDate}.`,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return { id: appointmentId, ...payload };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAppointmentDecision(
  appointment: Appointment,
  actorUid: string,
  actorRole: 'client' | 'company',
  decision: {
    status: AppointmentStatus;
    proposedDate?: string | null;
    proposedTime?: string | null;
    analysis?: AppointmentAnalysis | null;
    staffId?: string | null;
    staffName?: string | null;
  },
): Promise<void> {
  if (!canTransitionAppointmentStatus(appointment.status, decision.status, actorRole)) {
    throw new Error(
      `Transition de statut non autorisée (${appointment.status} -> ${decision.status} par ${actorRole}).`,
    );
  }

  const path = `appointments/${appointment.id}`;
  const eventId = `evt_${Date.now()}`;

  const updateFields: Record<string, unknown> = {
    status: decision.status,
    updatedAt: serverTimestamp(),
  };

  if (actorRole === 'company') {
    if (decision.proposedDate !== undefined) {
      updateFields.proposedDate = normalizeDateIso(decision.proposedDate);
    }
    if (decision.proposedTime !== undefined) {
      updateFields.proposedTime = normalizeTimeHHMM(decision.proposedTime);
    }
    if (decision.staffId !== undefined) {
      updateFields.staffId = decision.staffId ? clampString(decision.staffId, 128) : null;
    }
    if (decision.staffName !== undefined) {
      updateFields.staffName = nonEmptyOrNull(decision.staffName, 100);
    }
    if (decision.analysis) {
      updateFields.serviceName = nonEmptyOrNull(decision.analysis.service, 120);
      if (decision.analysis.matchedServiceId) {
        updateFields.serviceId = decision.analysis.matchedServiceId;
      }
      if (decision.analysis.recommendedStaffName) {
        updateFields.staffName = nonEmptyOrNull(decision.analysis.recommendedStaffName, 100);
      }
      updateFields.estimatedDurationMinutes = Math.min(
        240,
        Math.max(15, Number(decision.analysis.durationMinutes) || 30),
      );
      updateFields.urgency = decision.analysis.urgency;
      updateFields.aiSummary = nonEmptyOrNull(decision.analysis.summary, 600);
      updateFields.aiConfidence = decision.analysis.confidence;
      updateFields.aiReason = nonEmptyOrNull(decision.analysis.recommendation.reason, 600);
      updateFields.suggestedReply = nonEmptyOrNull(decision.analysis.suggestedReply, 800);
    }
  }

  const shouldSyncSlot =
    actorRole === 'company' &&
    (decision.status === 'confirmed' ||
      decision.status === 'cancelled' ||
      (decision.status === 'proposed' && appointment.status === 'confirmed'));

  const slotId = buildAppointmentSlotId(appointment.id);
  const slotRef = doc(db, 'companies', appointment.companyId, 'slots', slotId);

  const effectiveAppointment: Appointment = {
    ...appointment,
    proposedDate:
      (updateFields.proposedDate as string | null | undefined) !== undefined
        ? (updateFields.proposedDate as string | null)
        : appointment.proposedDate,
    proposedTime:
      (updateFields.proposedTime as string | null | undefined) !== undefined
        ? (updateFields.proposedTime as string | null)
        : appointment.proposedTime,
    staffId:
      (updateFields.staffId as string | null | undefined) !== undefined
        ? (updateFields.staffId as string | null)
        : appointment.staffId,
    staffName:
      (updateFields.staffName as string | null | undefined) !== undefined
        ? (updateFields.staffName as string | null)
        : appointment.staffName,
    serviceName:
      (updateFields.serviceName as string | null | undefined) !== undefined
        ? (updateFields.serviceName as string | null)
        : appointment.serviceName,
    estimatedDurationMinutes:
      (updateFields.estimatedDurationMinutes as number | null | undefined) !== undefined
        ? (updateFields.estimatedDurationMinutes as number)
        : appointment.estimatedDurationMinutes,
  };
  const slotPayload = buildAppointmentSlotPayload(effectiveAppointment);

  if (
    actorRole === 'company' &&
    decision.status === 'confirmed' &&
    !updateFields.proposedTime &&
    !normalizeTimeHHMM(appointment.proposedTime ?? appointment.requestedTime)
  ) {
    updateFields.proposedTime = slotPayload.startTime;
  }
  if (
    actorRole === 'company' &&
    decision.status === 'confirmed' &&
    !updateFields.proposedDate &&
    !normalizeDateIso(appointment.proposedDate ?? appointment.requestedDate)
  ) {
    updateFields.proposedDate = slotPayload.date;
  }

  const actionLabels: Record<AppointmentStatus, string> = {
    pending: 'En attente',
    proposed: 'Créneau proposé',
    confirmed: 'Rendez-vous confirmé',
    completed: 'Prestation terminée',
    cancelled: 'Rendez-vous annulé',
  };

  const detailText =
    decision.status === 'proposed' && decision.proposedDate
      ? `Proposition enregistrée pour le ${decision.proposedDate} à ${decision.proposedTime ?? 'horaire libre'}.`
      : decision.status === 'confirmed'
        ? `Créneau confirmé et réservé (${slotPayload.date} · ${slotPayload.startTime}–${slotPayload.endTime}).`
        : decision.status === 'completed'
          ? 'Rendez-vous clôturé par l’établissement.'
          : 'Rendez-vous annulé.';

  try {
    const existingSlotSnap = shouldSyncSlot ? await getDoc(slotRef) : null;
    const batch = writeBatch(db);
    batch.update(doc(db, 'appointments', appointment.id), updateFields);
    batch.set(doc(db, 'appointments', appointment.id, 'events', eventId), {
      appointmentId: appointment.id,
      actorUid,
      actorRole: decision.analysis ? 'ai' : actorRole,
      action: actionLabels[decision.status],
      detail: clampString(detailText, 400),
      createdAt: serverTimestamp(),
    });

    if (shouldSyncSlot && existingSlotSnap) {
      if (decision.status === 'confirmed') {
        if (existingSlotSnap.exists()) {
          batch.update(slotRef, {
            date: slotPayload.date,
            startTime: slotPayload.startTime,
            endTime: slotPayload.endTime,
            label: slotPayload.label,
            active: true,
          });
        } else {
          batch.set(slotRef, {
            companyId: appointment.companyId,
            ownerId: actorUid,
            date: slotPayload.date,
            startTime: slotPayload.startTime,
            endTime: slotPayload.endTime,
            label: slotPayload.label,
            active: true,
            createdAt: serverTimestamp(),
          });
        }
      } else if (existingSlotSnap.exists()) {
        batch.delete(slotRef);
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function syncCompanyAcceptedSlots(
  companyId: string,
  ownerId: string,
  appointments: Appointment[],
  slots: TimeSlot[],
  fallbackDurationMinutes = 30,
): Promise<number> {
  const { toUpsert, toRemoveSlotIds } = findMissingOrOutdatedAppointmentSlots(
    appointments,
    slots,
    fallbackDurationMinutes,
  );
  const totalChanges = toUpsert.length + toRemoveSlotIds.length;
  if (totalChanges === 0) return 0;

  const path = `companies/${companyId}/slots`;
  try {
    const batch = writeBatch(db);
    for (const item of toUpsert.slice(0, 200)) {
      const ref = doc(db, 'companies', companyId, 'slots', item.slotId);
      if (item.exists) {
        batch.update(ref, {
          date: item.date,
          startTime: item.startTime,
          endTime: item.endTime,
          label: item.label,
          active: true,
        });
      } else {
        batch.set(ref, {
          companyId,
          ownerId,
          date: item.date,
          startTime: item.startTime,
          endTime: item.endTime,
          label: item.label,
          active: true,
          createdAt: serverTimestamp(),
        });
      }
    }
    for (const slotId of toRemoveSlotIds.slice(0, 200)) {
      batch.delete(doc(db, 'companies', companyId, 'slots', slotId));
    }
    await batch.commit();
    return totalChanges;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
    return 0;
  }
}

export async function recordAiAuditEvent(
  appointment: Appointment,
  actorUid: string,
  analysis: AppointmentAnalysis,
): Promise<void> {
  const path = `appointments/${appointment.id}`;
  const eventId = `evt_${Date.now()}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'appointments', appointment.id), {
      serviceName: nonEmptyOrNull(analysis.service, 120),
      serviceId: analysis.matchedServiceId ?? appointment.serviceId ?? null,
      staffName: nonEmptyOrNull(analysis.recommendedStaffName, 100) ?? appointment.staffName ?? null,
      estimatedDurationMinutes: Math.min(240, Math.max(15, Number(analysis.durationMinutes) || 30)),
      urgency: analysis.urgency,
      aiSummary: nonEmptyOrNull(analysis.summary, 600),
      aiConfidence: analysis.confidence,
      aiReason: nonEmptyOrNull(analysis.recommendation.reason, 600),
      suggestedReply: nonEmptyOrNull(analysis.suggestedReply, 800),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'appointments', appointment.id, 'events', eventId), {
      appointmentId: appointment.id,
      actorUid,
      actorRole: 'ai',
      action: 'Analyse secrétaire IA',
      detail: clampString(
        `${analysis.service} (${analysis.durationMinutes} min) · Créneau suggéré : ${analysis.recommendation.date} à ${analysis.recommendation.time}.`,
        400,
      ),
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function setClientAppointmentReminder30m(
  appointment: Appointment,
  clientUid: string,
  enabled: boolean,
): Promise<void> {
  const path = `appointments/${appointment.id}`;
  const eventId = `evt_clrem_${Date.now()}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'appointments', appointment.id), {
      clientReminder30mEnabled: enabled,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'appointments', appointment.id, 'events', eventId), {
      appointmentId: appointment.id,
      actorUid: clientUid,
      actorRole: 'ai',
      action: enabled ? 'Rappel messagerie 30 min activé' : 'Rappel messagerie 30 min désactivé',
      detail: clampString(
        enabled
          ? `Rappel automatique par messagerie programmé 30 minutes avant le rendez-vous avec ${appointment.companyName}.`
          : `Rappel automatique par messagerie 30 minutes désactivé par le client.`,
        400,
      ),
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markClientReminder30mSent(
  appointment: Appointment,
  clientUid: string,
  messageBody: string,
): Promise<void> {
  const path = `appointments/${appointment.id}`;
  const ts = Date.now();
  const sentAtIso = new Date(ts).toISOString();
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'appointments', appointment.id), {
      clientReminder30mSentAt: sentAtIso,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'appointments', appointment.id, 'messages', `msg_rem30_${ts}`), {
      appointmentId: appointment.id,
      senderUid: clientUid,
      senderName: 'Evlan · Rappel 30 min',
      senderRole: 'ai',
      body: clampString(messageBody, 1000),
      readByClient: false,
      readByCompany: true,
      createdAt: serverTimestamp(),
    });
    batch.set(doc(db, 'appointments', appointment.id, 'events', `evt_rem30m_${ts}`), {
      appointmentId: appointment.id,
      actorUid: clientUid,
      actorRole: 'ai',
      action: 'Rappel messagerie 30 min envoyé',
      detail: clampString(
        `Notification de rappel envoyée dans la messagerie 30 minutes avant le rendez-vous (${appointment.companyName}).`,
        400,
      ),
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function recordCompany30mEmailReminderSent(
  appointment: Appointment,
  ownerUid: string,
  sentAtIso: string,
  subject: string,
  deliveryStatus: 'sent_smtp' | 'prepared_no_smtp',
): Promise<void> {
  const path = `appointments/${appointment.id}`;
  const ts = Date.now();
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'appointments', appointment.id), {
      reminder30mEmailSentAt: clampString(sentAtIso, 40),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'appointments', appointment.id, 'events', `evt_mail30_${ts}`), {
      appointmentId: appointment.id,
      actorUid: ownerUid,
      actorRole: 'ai',
      action:
        deliveryStatus === 'sent_smtp'
          ? 'E-mail rappel 30 min envoyé (IA)'
          : 'E-mail rappel 30 min généré (IA)',
      detail: clampString(
        `${deliveryStatus === 'sent_smtp' ? 'Envoyé à' : 'Préparé pour'} ${appointment.clientEmail} — Objet : ${subject}`,
        400,
      ),
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function loadUserProfileDocs(user: User): Promise<UserProfile> {
  const pubPath = `users/${user.uid}`;
  const privPath = `users/${user.uid}/private/contact`;
  try {
    const [pubSnap, privSnap] = await Promise.all([
      getDoc(doc(db, 'users', user.uid)),
      getDoc(doc(db, 'users', user.uid, 'private', 'contact')),
    ]);

    const pub = pubSnap.exists() ? (pubSnap.data() as Partial<UserProfile>) : {};
    const priv = privSnap.exists() ? (privSnap.data() as Partial<UserProfile>) : {};
    const fallbackEmail = user.email ?? '';
    const primaryEmail = priv.email ?? priv.personalEmail ?? fallbackEmail;

    return {
      uid: user.uid,
      displayName: pub.displayName ?? user.displayName ?? 'Utilisateur RDV Pro',
      profession: pub.profession ?? 'Particulier',
      city: pub.city ?? 'Libreville',
      country: pub.country ?? 'Gabon',
      email: primaryEmail,
      personalEmail: priv.personalEmail ?? primaryEmail,
      companyEmail: priv.companyEmail ?? '',
      phone: priv.phone ?? '+241 06 12 34 56',
      photoUrl: sanitizeAvatarImageUrl(pub.photoUrl ?? user.photoURL ?? null),
      accountType:
        pub.accountType === 'company' || pub.accountType === 'client' ? pub.accountType : null,
      onboardingCompleted: Boolean(pub.onboardingCompleted),
      activeCompanyId: pub.activeCompanyId ?? null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${pubPath} / ${privPath}`);
  }
}

export async function saveUserProfileDocs(profile: UserProfile): Promise<void> {
  const pubRef = doc(db, 'users', profile.uid);
  const privRef = doc(db, 'users', profile.uid, 'private', 'contact');
  const safeDisplayName = clampString(profile.displayName || 'Utilisateur RDV Pro', 100);
  const safeProfession = clampString(profile.profession || 'Particulier', 80);
  const safeCity = clampString(profile.city || 'Libreville', 80);
  const safePersonalEmail = clampString(profile.personalEmail ?? '', 120);
  const safeCompanyEmail = clampString(profile.companyEmail ?? '', 120);
  const resolvedEmail = clampString(
    profile.email || safePersonalEmail || safeCompanyEmail || 'utilisateur@rdvpro.fr',
    120,
  );
  const safePhone = clampString(profile.phone || '+241 06 12 34 56', 40);

  try {
    const batch = writeBatch(db);
    batch.set(pubRef, {
      uid: profile.uid,
      displayName: safeDisplayName.length >= 1 ? safeDisplayName : 'Utilisateur RDV Pro',
      profession: safeProfession.length >= 1 ? safeProfession : 'Particulier',
      city: safeCity.length >= 1 ? safeCity : 'Libreville',
      country: clampString(profile.country || 'Gabon', 80),
      photoUrl: sanitizeAvatarImageUrl(profile.photoUrl),
      accountType:
        profile.accountType === 'company' || profile.accountType === 'client'
          ? profile.accountType
          : null,
      onboardingCompleted: Boolean(profile.onboardingCompleted),
      activeCompanyId: profile.activeCompanyId ? clampString(profile.activeCompanyId, 128) : null,
      updatedAt: serverTimestamp(),
    });
    batch.set(privRef, {
      uid: profile.uid,
      email: resolvedEmail.length >= 3 ? resolvedEmail : 'utilisateur@rdvpro.fr',
      personalEmail: safePersonalEmail,
      companyEmail: safeCompanyEmail,
      phone: safePhone.length >= 4 ? safePhone : '+241 06 12 34 56',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${profile.uid}`);
  }
}

export async function syncClientPhotoOnActiveAppointments(
  clientUid: string,
  photoUrl: string | null,
): Promise<void> {
  const path = 'appointments';
  const cleanPhoto = sanitizeAvatarImageUrl(photoUrl);
  try {
    const snap = await getDocs(
      query(collection(db, path), where('clientUid', '==', clientUid)),
    );
    const activeDocs = snap.docs.filter((d) => {
      const data = d.data() as { status?: string; clientPhotoUrl?: string | null };
      return (
        (data.status === 'pending' ||
          data.status === 'proposed' ||
          data.status === 'confirmed') &&
        (data.clientPhotoUrl ?? null) !== cleanPhoto
      );
    });
    if (activeDocs.length === 0) return;

    for (let i = 0; i < activeDocs.length; i += 400) {
      const batch = writeBatch(db);
      for (const d of activeDocs.slice(i, i + 400)) {
        batch.update(doc(db, path, d.id), {
          clientPhotoUrl: cleanPhoto,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function seedInitialFirestoreIfEmpty(user: User): Promise<boolean> {
  try {
    const existingCompanies = await getDocs(collection(db, 'companies'));
    if (!existingCompanies.empty) {
      return false;
    }

    const today = addDaysIso(0);
    const tomorrow = addDaysIso(1);
    const inTwoDays = addDaysIso(2);

    const companiesSeed = [
      {
        id: 'comp_autorapide',
        name: 'Garage AutoRapide',
        sector: 'Automobile · Réparation',
        city: 'Libreville',
        address: 'Boulevard du Bord de Mer, Libreville',
        publicPhone: '+241 01 23 45 67 89',
        contactEmail: 'contact@autorapide.fr',
        latitude: 0.4162,
        longitude: 9.4673,
        openingDays: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'],
        openingTime: '08:00',
        closingTime: '18:00',
        averageDuration: 45,
        rating: 4.8,
        reviewCount: 124,
        aiInstructions:
          'Privilégier les diagnostics de sécurité (freinage, pneus) le matin dès 08:30.',
        services: [
          {
            id: 'srv_auto_diag',
            title: 'Diagnostic freinage & sécurité',
            category: 'Sécurité',
            durationMinutes: 45,
            priceAmount: 25000,
            currency: 'FCFA',
          },
          {
            id: 'srv_auto_vidange',
            title: 'Vidange complète & filtres',
            category: 'Entretien',
            durationMinutes: 60,
            priceAmount: 45000,
            currency: 'FCFA',
          },
          {
            id: 'srv_auto_ctrl',
            title: 'Préparation contrôle technique',
            category: 'Contrôle',
            durationMinutes: 45,
            priceAmount: 30000,
            currency: 'FCFA',
          },
        ],
        staff: [
          {
            id: 'stf_auto_1',
            displayName: 'Marc Essono',
            roleTitle: 'Chef d’atelier',
            specialty: 'Freinage & moteurs',
          },
          {
            id: 'stf_auto_2',
            displayName: 'Kevin Nzamba',
            roleTitle: 'Technicien diagnostic',
            specialty: 'Électronique & entretien',
          },
        ],
      },
      {
        id: 'comp_dubois',
        name: 'Cabinet Dentaire Dubois',
        sector: 'Santé · Dentaire',
        city: 'Libreville',
        address: 'Rue de la Pédiatrie, Libreville',
        publicPhone: '+241 01 98 76 54 32',
        contactEmail: 'bonjour@cabinetdubois.fr',
        latitude: 0.3924,
        longitude: 9.4536,
        openingDays: ['Lundi', 'Mardi', 'Jeudi', 'Vendredi'],
        openingTime: '08:30',
        closingTime: '17:30',
        averageDuration: 30,
        rating: 4.9,
        reviewCount: 208,
        aiInstructions: 'Réserver les créneaux de 14:00 pour les urgences dentaires.',
        services: [
          {
            id: 'srv_dent_bilan',
            title: 'Bilan bucco-dentaire & détartrage',
            category: 'Prévention',
            durationMinutes: 30,
            priceAmount: 35000,
            currency: 'FCFA',
          },
          {
            id: 'srv_dent_urg',
            title: 'Consultation urgence dentaire',
            category: 'Urgence',
            durationMinutes: 30,
            priceAmount: 40000,
            currency: 'FCFA',
          },
        ],
        staff: [
          {
            id: 'stf_dent_1',
            displayName: 'Dr. Claire Dubois',
            roleTitle: 'Chirurgien-dentiste',
            specialty: 'Soins conservateurs',
          },
        ],
      },
      {
        id: 'comp_coiffure',
        name: 'Atelier Coiffure Chic',
        sector: 'Beauté · Coiffure',
        city: 'Libreville',
        address: 'Quartier Louis, Libreville',
        publicPhone: '+241 01 44 55 66 77',
        contactEmail: 'hello@coiffurechic.fr',
        latitude: 0.3991,
        longitude: 9.4872,
        openingDays: ['Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'],
        openingTime: '09:00',
        closingTime: '19:00',
        averageDuration: 60,
        rating: 4.7,
        reviewCount: 95,
        aiInstructions: null,
        services: [
          {
            id: 'srv_coif_coupe',
            title: 'Coupe & soin coiffant',
            category: 'Coiffure',
            durationMinutes: 60,
            priceAmount: 20000,
            currency: 'FCFA',
          },
        ],
        staff: [
          {
            id: 'stf_coif_1',
            displayName: 'Inès Bongo',
            roleTitle: 'Styliste principale',
            specialty: 'Coupes & soins',
          },
        ],
      },
      {
        id: 'comp_rivoli',
        name: 'Cabinet Médical Rivoli',
        sector: 'Santé · Médecine générale',
        city: 'Paris',
        address: '18 rue de Rivoli, Paris',
        publicPhone: '+33 1 44 20 18 20',
        contactEmail: 'bonjour@cabinet-rivoli.fr',
        latitude: 48.8566,
        longitude: 2.3522,
        openingDays: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'],
        openingTime: '08:30',
        closingTime: '18:30',
        averageDuration: 30,
        rating: 4.8,
        reviewCount: 184,
        aiInstructions: null,
        services: [
          {
            id: 'srv_med_cons',
            title: 'Consultation médecine générale',
            category: 'Consultation',
            durationMinutes: 30,
            priceAmount: 30,
            currency: 'EUR',
          },
        ],
        staff: [
          {
            id: 'stf_med_1',
            displayName: 'Dr. Thomas Garnier',
            roleTitle: 'Médecin généraliste',
            specialty: 'Suivi annuel',
          },
        ],
      },
    ];

    for (const comp of companiesSeed) {
      const compBatch = writeBatch(db);
      compBatch.set(doc(db, 'companies', comp.id), {
        ownerId: user.uid,
        name: comp.name,
        sector: comp.sector,
        city: comp.city,
        address: comp.address,
        publicPhone: comp.publicPhone,
        contactEmail: comp.contactEmail,
        latitude: comp.latitude,
        longitude: comp.longitude,
        openingDays: comp.openingDays,
        openingTime: comp.openingTime,
        closingTime: comp.closingTime,
        averageDuration: comp.averageDuration,
        rating: comp.rating,
        reviewCount: comp.reviewCount,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      compBatch.set(doc(db, 'companies', comp.id, 'settings', 'default'), {
        companyId: comp.id,
        ownerId: user.uid,
        reminder24h: true,
        reminder2h: true,
        reminder30m: true,
        followUpMessage: false,
        calendarSyncStatus: 'not_connected',
        aiEnabled: true,
        aiInstructions: comp.aiInstructions,
        bufferMinutes: 10,
        updatedAt: serverTimestamp(),
      });

      for (const srv of comp.services) {
        compBatch.set(doc(db, 'companies', comp.id, 'services', srv.id), {
          companyId: comp.id,
          ownerId: user.uid,
          title: srv.title,
          category: srv.category,
          durationMinutes: srv.durationMinutes,
          priceAmount: srv.priceAmount,
          currency: srv.currency,
          active: true,
          createdAt: serverTimestamp(),
        });
      }

      for (const stf of comp.staff) {
        compBatch.set(doc(db, 'companies', comp.id, 'staff', stf.id), {
          companyId: comp.id,
          ownerId: user.uid,
          displayName: stf.displayName,
          roleTitle: stf.roleTitle,
          specialty: stf.specialty,
          active: true,
          createdAt: serverTimestamp(),
        });
      }

      compBatch.set(doc(db, 'companies', comp.id, 'slots', `slot_${comp.id}_1`), {
        companyId: comp.id,
        ownerId: user.uid,
        date: today,
        startTime: '09:00',
        endTime: '12:00',
        label: 'Matinée ouverte',
        active: true,
        createdAt: serverTimestamp(),
      });

      compBatch.set(doc(db, 'companies', comp.id, 'slots', `slot_${comp.id}_2`), {
        companyId: comp.id,
        ownerId: user.uid,
        date: tomorrow,
        startTime: '14:00',
        endTime: '18:00',
        label: 'Après-midi disponible',
        active: true,
        createdAt: serverTimestamp(),
      });

      await compBatch.commit();
    }

    // Seed sample appointments owned by the signed-in user for immediate end-to-end testing
    const seedAppointments = [
      {
        id: 'apt_seed_1',
        companyId: 'comp_autorapide',
        companyOwnerId: user.uid,
        companyName: 'Garage AutoRapide',
        clientUid: user.uid,
        clientName: 'Jean Dupont',
        clientEmail: user.email ?? 'client@rdvpro.fr',
        clientPhone: '+241 06 11 22 33',
        clientProfession: 'Commerçant',
        serviceId: 'srv_auto_ctrl',
        serviceName: 'Préparation contrôle technique',
        staffId: 'stf_auto_1',
        staffName: 'Marc Essono',
        estimatedDurationMinutes: 45,
        priceAmount: 30000,
        requestedDate: today,
        requestedTime: '14:00',
        proposedDate: null,
        proposedTime: null,
        reason: 'Révision complète et préparation au contrôle technique.',
        status: 'confirmed',
        urgency: 'high',
        seedMsg: 'OK pour 14:00 aujourd’hui, merci !',
      },
      {
        id: 'apt_seed_2',
        companyId: 'comp_autorapide',
        companyOwnerId: user.uid,
        companyName: 'Garage AutoRapide',
        clientUid: user.uid,
        clientName: 'Marie Martin',
        clientEmail: user.email ?? 'client@rdvpro.fr',
        clientPhone: '+241 06 22 33 44',
        clientProfession: 'Architecte',
        serviceId: 'srv_auto_diag',
        serviceName: 'Diagnostic freinage & sécurité',
        staffId: 'stf_auto_1',
        staffName: 'Marc Essono',
        estimatedDurationMinutes: 45,
        priceAmount: 25000,
        requestedDate: tomorrow,
        requestedTime: '10:00',
        proposedDate: tomorrow,
        proposedTime: '10:30',
        reason: 'Bruit inhabituel au freinage avant un déplacement professionnel.',
        status: 'proposed',
        urgency: 'normal',
        seedMsg: 'Confirmons la visite pour demain matin si possible.',
      },
      {
        id: 'apt_seed_3',
        companyId: 'comp_autorapide',
        companyOwnerId: user.uid,
        companyName: 'Garage AutoRapide',
        clientUid: user.uid,
        clientName: 'Sophie Petit',
        clientEmail: user.email ?? 'client@rdvpro.fr',
        clientPhone: '+241 07 54 12 88',
        clientProfession: 'Consultante',
        serviceId: 'srv_auto_vidange',
        serviceName: 'Vidange complète & filtres',
        staffId: 'stf_auto_2',
        staffName: 'Kevin Nzamba',
        estimatedDurationMinutes: 60,
        priceAmount: 45000,
        requestedDate: inTwoDays,
        requestedTime: '09:00',
        proposedDate: null,
        proposedTime: null,
        reason: 'Vidange annuelle, remplacement des filtres et vérification des niveaux.',
        status: 'pending',
        urgency: 'normal',
        seedMsg: 'Bonjour, le créneau de 09:00 est-il toujours libre ?',
      },
      {
        id: 'apt_seed_dubois_1',
        companyId: 'comp_dubois',
        companyOwnerId: user.uid,
        companyName: 'Cabinet Dentaire Dubois',
        clientUid: user.uid,
        clientName: 'Paul Nze',
        clientEmail: user.email ?? 'client@rdvpro.fr',
        clientPhone: '+241 06 44 11 22',
        clientProfession: 'Ingénieur',
        serviceId: 'srv_dent_bilan',
        serviceName: 'Bilan bucco-dentaire & détartrage',
        staffId: 'stf_dent_1',
        staffName: 'Dr. Claire Dubois',
        estimatedDurationMinutes: 30,
        priceAmount: 35000,
        requestedDate: today,
        requestedTime: '11:00',
        proposedDate: null,
        proposedTime: null,
        reason: 'Contrôle annuel et détartrage complet.',
        status: 'confirmed',
        urgency: 'normal',
        seedMsg: 'Parfait, je serai présent à 11:00.',
      },
      {
        id: 'apt_seed_coiffure_1',
        companyId: 'comp_coiffure',
        companyOwnerId: user.uid,
        companyName: 'Atelier Coiffure Chic',
        clientUid: user.uid,
        clientName: 'Léa Ondo',
        clientEmail: user.email ?? 'client@rdvpro.fr',
        clientPhone: '+241 07 88 99 00',
        clientProfession: 'Styliste',
        serviceId: 'srv_coif_coupe',
        serviceName: 'Coupe & soin coiffant',
        staffId: 'stf_coif_1',
        staffName: 'Inès Bongo',
        estimatedDurationMinutes: 60,
        priceAmount: 20000,
        requestedDate: tomorrow,
        requestedTime: '15:00',
        proposedDate: null,
        proposedTime: null,
        reason: 'Coupe dégradée et soin hydratant.',
        status: 'pending',
        urgency: 'normal',
        seedMsg: 'Souhaitez-vous que j’arrive 10 minutes avant ?',
      },
      {
        id: 'apt_seed_rivoli_1',
        companyId: 'comp_rivoli',
        companyOwnerId: user.uid,
        companyName: 'Cabinet Médical Rivoli',
        clientUid: user.uid,
        clientName: 'Marc Garnier',
        clientEmail: user.email ?? 'client@rdvpro.fr',
        clientPhone: '+33 6 12 34 56 78',
        clientProfession: 'Enseignant',
        serviceId: 'srv_med_cons',
        serviceName: 'Consultation médecine générale',
        staffId: 'stf_med_1',
        staffName: 'Dr. Thomas Garnier',
        estimatedDurationMinutes: 30,
        priceAmount: 30,
        requestedDate: today,
        requestedTime: '16:00',
        proposedDate: null,
        proposedTime: null,
        reason: 'Certificat médical et bilan tension.',
        status: 'confirmed',
        urgency: 'normal',
        seedMsg: 'Dossier médical transmis avant la consultation.',
      },
    ];

    for (const apt of seedAppointments) {
      const aptBatch = writeBatch(db);
      const { seedMsg, ...aptFields } = apt;
      aptBatch.set(doc(db, 'appointments', apt.id), {
        ...aptFields,
        aiSummary: null,
        aiConfidence: null,
        aiReason: null,
        suggestedReply: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      aptBatch.set(doc(db, 'appointments', apt.id, 'events', `evt_${apt.id}`), {
        appointmentId: apt.id,
        actorUid: user.uid,
        actorRole: 'system',
        action: 'Dossier initialisé',
        detail: `Rendez-vous enregistré pour ${apt.companyName}.`,
        createdAt: serverTimestamp(),
      });
      aptBatch.set(doc(db, 'appointments', apt.id, 'messages', `msg_${apt.id}_1`), {
        appointmentId: apt.id,
        senderUid: user.uid,
        senderName: apt.clientName,
        senderRole: 'client',
        body: seedMsg,
        readByClient: true,
        readByCompany: false,
        createdAt: serverTimestamp(),
      });
      await aptBatch.commit();
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'companies');
  }
}

export function subscribeCompanyEmailTemplates(
  companyId: string,
  ownerId: string,
  onData: (templates: EmailTemplate[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const path = `companies/${companyId}/emailTemplates`;
  const q = query(collection(db, 'companies', companyId, 'emailTemplates'), where('ownerId', '==', ownerId));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: EmailTemplate[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<EmailTemplate, 'id'>),
      }));
      const eventOrder: Record<EmailTemplateEventType, number> = {
        confirmation: 0,
        reminder: 1,
        cancellation: 2,
      };
      items.sort((a, b) => {
        if (a.eventType !== b.eventType) {
          return eventOrder[a.eventType] - eventOrder[b.eventType];
        }
        if (a.isDefault !== b.isDefault) return a.isDefault ? -1 : 1;
        return a.name.localeCompare(b.name, 'fr');
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function createEmailTemplate(
  companyId: string,
  ownerId: string,
  draft: EmailTemplateDraft,
  existingTemplates: EmailTemplate[],
): Promise<string> {
  const issues = validateEmailTemplateInput(draft);
  if (issues.length > 0) {
    throw new Error(issues[0]);
  }
  const templateId = `tpl_${Date.now()}`;
  const path = `companies/${companyId}/emailTemplates/${templateId}`;
  try {
    const batch = writeBatch(db);
    if (draft.isDefault) {
      for (const sibling of existingTemplates) {
        if (sibling.eventType === draft.eventType && sibling.isDefault) {
          batch.update(doc(db, 'companies', companyId, 'emailTemplates', sibling.id), {
            isDefault: false,
            updatedAt: serverTimestamp(),
          });
        }
      }
    }
    batch.set(doc(db, 'companies', companyId, 'emailTemplates', templateId), {
      companyId,
      ownerId,
      name: clampString(draft.name, 80),
      eventType: draft.eventType,
      subject: clampString(draft.subject, 160),
      body: clampString(draft.body, 2000),
      active: Boolean(draft.active),
      isDefault: Boolean(draft.isDefault),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return templateId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateEmailTemplate(
  companyId: string,
  templateId: string,
  draft: EmailTemplateDraft,
  existingTemplates: EmailTemplate[],
): Promise<void> {
  const issues = validateEmailTemplateInput(draft);
  if (issues.length > 0) {
    throw new Error(issues[0]);
  }
  const path = `companies/${companyId}/emailTemplates/${templateId}`;
  try {
    const batch = writeBatch(db);
    if (draft.isDefault) {
      for (const sibling of existingTemplates) {
        if (sibling.id !== templateId && sibling.eventType === draft.eventType && sibling.isDefault) {
          batch.update(doc(db, 'companies', companyId, 'emailTemplates', sibling.id), {
            isDefault: false,
            updatedAt: serverTimestamp(),
          });
        }
      }
    }
    batch.update(doc(db, 'companies', companyId, 'emailTemplates', templateId), {
      name: clampString(draft.name, 80),
      eventType: draft.eventType,
      subject: clampString(draft.subject, 160),
      body: clampString(draft.body, 2000),
      active: Boolean(draft.active),
      isDefault: Boolean(draft.isDefault),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function seedDefaultEmailTemplates(
  companyId: string,
  ownerId: string,
): Promise<void> {
  const path = `companies/${companyId}/emailTemplates`;
  try {
    const batch = writeBatch(db);
    const ts = Date.now();
    DEFAULT_EMAIL_TEMPLATES.forEach((tpl, idx) => {
      const id = `tpl_def_${tpl.eventType}_${ts}_${idx}`;
      batch.set(doc(db, 'companies', companyId, 'emailTemplates', id), {
        companyId,
        ownerId,
        name: clampString(tpl.name, 80),
        eventType: tpl.eventType,
        subject: clampString(tpl.subject, 160),
        body: clampString(tpl.body, 2000),
        active: tpl.active,
        isDefault: tpl.isDefault,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeEmailTemplate(companyId: string, templateId: string): Promise<void> {
  const path = `companies/${companyId}/emailTemplates/${templateId}`;
  try {
    await deleteDoc(doc(db, 'companies', companyId, 'emailTemplates', templateId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

async function deleteSubcollectionDocs(collectionSegments: string[]): Promise<void> {
  const colRef = collection(db, collectionSegments[0], ...collectionSegments.slice(1));
  const snap = await getDocs(colRef);
  for (let i = 0; i < snap.docs.length; i += 400) {
    const batch = writeBatch(db);
    for (const d of snap.docs.slice(i, i + 400)) {
      batch.delete(d.ref);
    }
    await batch.commit();
  }
}

export async function deleteAppointmentMessage(
  appointmentId: string,
  messageId: string,
): Promise<void> {
  const path = `appointments/${appointmentId}/messages/${messageId}`;
  try {
    await deleteDoc(doc(db, 'appointments', appointmentId, 'messages', messageId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearAppointmentMessages(appointmentId: string): Promise<void> {
  const path = `appointments/${appointmentId}/messages`;
  try {
    await deleteSubcollectionDocs(['appointments', appointmentId, 'messages']);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteAppointmentCascade(appointmentId: string): Promise<void> {
  const path = `appointments/${appointmentId}`;
  try {
    await deleteSubcollectionDocs(['appointments', appointmentId, 'events']);
    await deleteSubcollectionDocs(['appointments', appointmentId, 'messages']);
    await deleteDoc(doc(db, 'appointments', appointmentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteAppointmentWithSlotCleanup(
  apt: Pick<Appointment, 'id' | 'companyId'>,
): Promise<void> {
  if (apt.companyId) {
    try {
      await deleteDoc(
        doc(db, 'companies', apt.companyId, 'slots', buildAppointmentSlotId(apt.id)),
      );
    } catch {
      // Ignore if no reserved calendar slot existed or caller is client without slot write access
    }
  }
  await deleteAppointmentCascade(apt.id);
}

export async function deleteCompanyCascade(companyId: string): Promise<void> {
  const path = `companies/${companyId}`;
  try {
    await deleteSubcollectionDocs(['companies', companyId, 'services']);
    await deleteSubcollectionDocs(['companies', companyId, 'staff']);
    await deleteSubcollectionDocs(['companies', companyId, 'slots']);
    try {
      await deleteSubcollectionDocs(['companies', companyId, 'emailTemplates']);
    } catch {
      // Ignore if emailTemplates collection is empty or inaccessible
    }
    try {
      await deleteDoc(doc(db, 'companies', companyId, 'settings', 'default'));
    } catch {
      // Ignore if default settings doc does not exist
    }
    await deleteDoc(doc(db, 'companies', companyId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteOwnUserAccount(uid: string): Promise<void> {
  try {
    const clientApts = await getDocs(
      query(collection(db, 'appointments'), where('clientUid', '==', uid)),
    );
    const companyApts = await getDocs(
      query(collection(db, 'appointments'), where('companyOwnerId', '==', uid)),
    );
    const aptIds = new Set<string>([
      ...clientApts.docs.map((d) => d.id),
      ...companyApts.docs.map((d) => d.id),
    ]);
    for (const aptId of aptIds) {
      await deleteAppointmentCascade(aptId);
    }

    const ownedComps = await getDocs(
      query(collection(db, 'companies'), where('ownerId', '==', uid)),
    );
    for (const compDoc of ownedComps.docs) {
      await deleteCompanyCascade(compDoc.id);
    }

    try {
      await deleteDoc(doc(db, 'users', uid, 'private', 'contact'));
    } catch {
      // Ignore if contact doc absent
    }
    try {
      await deleteDoc(doc(db, 'users', uid));
    } catch {
      // Ignore if user doc absent
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
  }
}

export async function purgeAllAccountsForTesting(): Promise<{
  deletedUsers: number;
  deletedCompanies: number;
  deletedAppointments: number;
}> {
  let deletedAppointments = 0;
  let deletedCompanies = 0;
  let deletedUsers = 0;

  try {
    const aptsSnap = await getDocs(collection(db, 'appointments'));
    for (const d of aptsSnap.docs) {
      await deleteAppointmentCascade(d.id);
      deletedAppointments += 1;
    }

    const compsSnap = await getDocs(collection(db, 'companies'));
    for (const d of compsSnap.docs) {
      await deleteCompanyCascade(d.id);
      deletedCompanies += 1;
    }

    const usersSnap = await getDocs(collection(db, 'users'));
    for (const d of usersSnap.docs) {
      try {
        await deleteDoc(doc(db, 'users', d.id, 'private', 'contact'));
      } catch {
        // Private contact doc is readable/deletable by user or admin when accessible
      }
      await deleteDoc(d.ref);
      deletedUsers += 1;
    }

    return { deletedUsers, deletedCompanies, deletedAppointments };
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'users');
  }
}
