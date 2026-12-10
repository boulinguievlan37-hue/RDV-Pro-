import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { Appointment, Company, ServiceItem, StaffMember, TimeSlot } from '../src/types.ts';
import {
  ALLOWED_STATUS_TRANSITIONS,
  buildDefaultServiceForSector,
  canTransitionAppointmentStatus,
  clampString,
  computeCompanyBiMetrics,
  nonEmptyOrNull,
  normalizeDateIso,
  normalizeTimeHHMM,
  validateCompanyAccountBundle,
} from '../src/lib/siValidation.ts';
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  detectNewPendingAppointments,
  NOTIFICATION_SOUND_PRESETS,
  resolveSoundPresetForUrgency,
  sanitizeNotificationPreferences,
  shouldSendBrowserPushForAppointment,
} from '../src/lib/realtimeAlerts.ts';
import { computeAvailabilitySnapshot } from '../src/lib/availabilityMetrics.ts';
import {
  buildIcalFilename,
  escapeIcalText,
  filterAppointmentsForIcal,
  foldIcalLine,
  generateIcalCalendar,
} from '../src/lib/icalExport.ts';
import {
  buildSampleTemplateContext,
  DEFAULT_EMAIL_TEMPLATES,
  renderEmailTemplate,
  validateEmailTemplateInput,
} from '../src/lib/emailTemplates.ts';
import {
  buildMonthlyReportFilename,
  buildMonthlyReportPdf,
  computeMonthlyPerformanceReport,
  listAvailableReportMonths,
} from '../src/lib/monthlyReport.ts';
import {
  extractAvailableSectors,
  filterAndSortCompanies,
} from '../src/lib/companySearch.ts';
import {
  buildClient30mReminderMessage,
  findAppointmentsDueForClient30mMessage,
  findAppointmentsDueForCompany30mEmail,
  getMinutesUntilAppointment,
} from '../src/lib/reminders30m.ts';
import {
  clearPendingRegistrationDraft,
  formatFirebaseAuthError,
  isValidEmailAddress,
  loadPendingRegistrationDraft,
  mergeEmailsIntoProfile,
  resolveOnboardingTransition,
  resolvePostAuthDestination,
  sanitizePendingEmails,
  savePendingRegistrationDraft,
  validatePasswordStrength,
} from '../src/lib/onboarding.ts';
import {
  isValidAvatarImageUrl,
  MAX_IMAGE_DATA_URL_LENGTH,
  sanitizeAvatarImageUrl,
} from '../src/lib/imageUpload.ts';
import {
  buildAppointmentSlotId,
  buildAppointmentSlotPayload,
  buildDailyTimeSlotsGrid,
  buildTimeSlotsGrid,
  countFreeSlotsForDate,
  DEFAULT_CLOSING_TIME,
  DEFAULT_OPENING_TIME,
  DEFAULT_SLOT_DURATION_MINUTES,
  extractStaffNameFromSlotLabel,
  findMissingOrOutdatedAppointmentSlots,
  findNextWorkingDateIso,
  getAppointmentsForCalendarRow,
  getFreeStaffForCalendarRow,
  getOutOfRangeAppointments,
  getWeekdayNameFromIso,
  isAppointmentSlotId,
  isBlockedSlotLabel,
  isHourAvailableForClientBooking,
  isLegacyDefaultSeedSlot,
  isWorkingDay,
  normalizeOpeningDays,
  toggleWorkingDayInList,
} from '../src/lib/scheduleSlots.ts';
import {
  formatMonthLabel,
  formatPhoneWithDialCode,
  formatTpl,
  getCountryDisplayName,
  getCountryPreset,
  getCurrencyForCountry,
  getLocaleForLanguage,
  getMapsLanguageCode,
  getSortedCountryPresets,
  hasCompleteTranslations,
  INTERNATIONAL_COUNTRIES,
  INTERNATIONAL_CURRENCIES,
  isRtlLanguage,
  resolveCountryPreset,
  splitPhoneWithDialCode,
  SUPPORTED_LANGUAGES,
  translate,
  translateActorRole,
  translateEmailTemplateEvent,
  translateEmailTemplateVar,
  translateSoundPreset,
  translateStatus,
  translateUrgency,
  translateWeekday,
} from '../src/lib/i18n.ts';
import {
  getDefaultAppPreferences,
  isValidAppTheme,
  isValidCurrencyCode,
  loadAppPreferences,
  resolveEffectiveTheme,
  saveAppPreferences,
} from '../src/lib/appPreferences.ts';
import {
  clearGeolocationPromptDismissal,
  dismissGeolocationPrompt,
  isGeolocationPromptDismissed,
  loadSavedClientCoords,
  requestDeviceGeolocation,
  requestDeviceGeolocationOnce,
  resetGeolocationSessionGuardForTests,
  saveClientCoords,
} from '../src/lib/geolocationPermission.ts';

const BASE_URL = process.env.TEST_BASE_URL ?? 'http://localhost:3000';

let passed = 0;
let failed = 0;

async function runTest(name: string, fn: () => void | Promise<void>) {
  try {
    await fn();
    passed += 1;
    console.log(`PASS: ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`FAIL: ${name}`);
    console.error(err instanceof Error ? err.stack ?? err.message : String(err));
  }
}

async function main() {
  console.log('=== 1. TESTS SYSTEME D’INFORMATION (SI) & CYCLE DE VIE RDV ===');

  await runTest('Normalisation des champs temps/date/chaînes pour règles Firestore', () => {
    assert.equal(normalizeTimeHHMM('9:30'), '09:30');
    assert.equal(normalizeTimeHHMM('14:05:00'), '14:05');
    assert.equal(normalizeTimeHHMM('25:99'), null);
    assert.equal(normalizeTimeHHMM(''), null);

    assert.equal(normalizeDateIso('2026-11-20T10:00:00Z'), '2026-11-20');
    assert.equal(normalizeDateIso('20-11-2026'), null);

    assert.equal(nonEmptyOrNull('   ', 50), null);
    assert.equal(nonEmptyOrNull('  Diagnostic  ', 50), 'Diagnostic');
    assert.equal(clampString('  Bonjour  ', 4), 'Bonj');
  });

  await runTest('Machine à états : prise de RDV, réception société, proposition et accord client', () => {
    // Société reçoit une demande (pending) et soit accepte directement (confirmed), soit propose un créneau (proposed)
    assert.equal(canTransitionAppointmentStatus('pending', 'confirmed', 'company'), true);
    assert.equal(canTransitionAppointmentStatus('pending', 'proposed', 'company'), true);
    assert.equal(canTransitionAppointmentStatus('pending', 'cancelled', 'company'), true);

    // Client ne peut pas s'auto-confirmer ni proposer un créneau à la place de la société
    assert.equal(canTransitionAppointmentStatus('pending', 'confirmed', 'client'), false);
    assert.equal(canTransitionAppointmentStatus('pending', 'proposed', 'client'), false);
    assert.equal(canTransitionAppointmentStatus('pending', 'cancelled', 'client'), true);

    // Accord client sur une proposition (proposed -> confirmed)
    assert.equal(canTransitionAppointmentStatus('proposed', 'confirmed', 'client'), true);
    assert.equal(canTransitionAppointmentStatus('proposed', 'confirmed', 'company'), true);

    // Clôture réservée à l'entreprise
    assert.equal(canTransitionAppointmentStatus('confirmed', 'completed', 'company'), true);
    assert.equal(canTransitionAppointmentStatus('confirmed', 'completed', 'client'), false);

    // États terminaux verrouillés
    assert.deepEqual(ALLOWED_STATUS_TRANSITIONS.completed, []);
    assert.deepEqual(ALLOWED_STATUS_TRANSITIONS.cancelled, []);
    assert.equal(canTransitionAppointmentStatus('completed', 'confirmed', 'company'), false);
    assert.equal(canTransitionAppointmentStatus('cancelled', 'pending', 'company'), false);
  });

  await runTest('Génération automatique du catalogue par secteur pour toute société créée', () => {
    const auto = buildDefaultServiceForSector('Automobile · Garage');
    const health = buildDefaultServiceForSector('Santé · Clinique');
    const beauty = buildDefaultServiceForSector('Beauté · Coiffure');
    const legal = buildDefaultServiceForSector('Conseil juridique');

    assert.equal(auto.category, 'Diagnostic');
    assert.equal(health.category, 'Consultation');
    assert.equal(beauty.category, 'Beauté');
    assert.equal(legal.category, 'Prestation');
  });

  await runTest('Validation du compte entreprise & métriques Data BI', () => {
    const validCompany: Company = {
      id: 'comp_test_1',
      ownerId: 'uid_owner_1',
      name: 'Clinique Saint-Jean',
      sector: 'Santé · Cabinet',
      city: 'Libreville',
      address: 'Quartier Batterie IV',
      publicPhone: '+241 01 23 45 67',
      contactEmail: 'contact@clinique-sj.ga',
      latitude: 0.41,
      longitude: 9.45,
      openingDays: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'],
      openingTime: '08:30',
      closingTime: '18:00',
      averageDuration: 30,
      rating: 4.8,
      reviewCount: 1,
    };
    assert.deepEqual(validateCompanyAccountBundle(validCompany), []);

    const invalidCompany: Company = {
      ...validCompany,
      ownerId: '',
      name: 'A',
      openingTime: '8h30',
      averageDuration: 5,
    };
    const issues = validateCompanyAccountBundle(invalidCompany);
    assert.ok(issues.length >= 4);

    const sampleAppointments: Appointment[] = [
      {
        id: 'apt_1',
        companyId: 'comp_test_1',
        companyOwnerId: 'uid_owner_1',
        companyName: 'Clinique Saint-Jean',
        clientUid: 'uid_client_1',
        clientName: 'Alice',
        clientEmail: 'alice@example.com',
        clientPhone: '+241 06 00 00 01',
        clientProfession: 'Ingénieure',
        serviceId: 'srv_1',
        serviceName: 'Consultation',
        staffId: 'stf_1',
        staffName: 'Dr. Mba',
        estimatedDurationMinutes: 30,
        priceAmount: 30000,
        requestedDate: '2026-11-20',
        requestedTime: '09:00',
        proposedDate: null,
        proposedTime: null,
        reason: 'Bilan général',
        status: 'confirmed',
        urgency: 'high',
        aiSummary: 'Consultation prioritaire',
        aiConfidence: 0.92,
        aiReason: 'Créneau libre',
        suggestedReply: 'Confirmé pour 09:00.',
      },
      {
        id: 'apt_2',
        companyId: 'comp_test_1',
        companyOwnerId: 'uid_owner_1',
        companyName: 'Clinique Saint-Jean',
        clientUid: 'uid_client_2',
        clientName: 'Bob',
        clientEmail: 'bob@example.com',
        clientPhone: '+241 06 00 00 02',
        clientProfession: 'Commerçant',
        serviceId: 'srv_1',
        serviceName: 'Consultation',
        staffId: null,
        staffName: null,
        estimatedDurationMinutes: 30,
        priceAmount: 30000,
        requestedDate: '2026-11-20',
        requestedTime: '10:00',
        proposedDate: '2026-11-20',
        proposedTime: '11:00',
        reason: 'Suivi dossier',
        status: 'proposed',
        urgency: 'normal',
        aiSummary: null,
        aiConfidence: null,
        aiReason: null,
        suggestedReply: null,
      },
      {
        id: 'apt_3',
        companyId: 'comp_test_1',
        companyOwnerId: 'uid_owner_1',
        companyName: 'Clinique Saint-Jean',
        clientUid: 'uid_client_3',
        clientName: 'Chloé',
        clientEmail: 'chloe@example.com',
        clientPhone: '+241 06 00 00 03',
        clientProfession: 'Étudiante',
        serviceId: 'srv_1',
        serviceName: 'Consultation',
        staffId: null,
        staffName: null,
        estimatedDurationMinutes: 30,
        priceAmount: 30000,
        requestedDate: '2026-11-20',
        requestedTime: '14:00',
        proposedDate: null,
        proposedTime: null,
        reason: 'Annulation client',
        status: 'cancelled',
        urgency: 'low',
        aiSummary: null,
        aiConfidence: null,
        aiReason: null,
        suggestedReply: null,
      },
    ];

    const metrics = computeCompanyBiMetrics(sampleAppointments);
    assert.equal(metrics.total, 3);
    assert.equal(metrics.confirmedOrDone, 1);
    assert.equal(metrics.proposed, 1);
    assert.equal(metrics.cancelled, 1);
    assert.equal(metrics.confirmationRate, 50); // 1 / (3 - 1) = 50%
    assert.equal(metrics.estimatedRevenue, 60000);
    assert.equal(metrics.priorityCount, 1);
    assert.equal(metrics.aiTriagedCount, 1);
  });

  await runTest('Détection temps réel des nouvelles demandes de RDV (baseline, arrivée, idempotence)', () => {
    const mkApt = (id: string, status: Appointment['status']): Appointment => ({
      id,
      companyId: 'comp_1',
      companyOwnerId: 'owner_1',
      companyName: 'Clinique Test',
      clientUid: 'cli_1',
      clientName: `Client ${id}`,
      clientEmail: 'cli@example.com',
      clientPhone: '+241 06 00 00 00',
      clientProfession: 'Particulier',
      serviceId: null,
      serviceName: null,
      staffId: null,
      staffName: null,
      estimatedDurationMinutes: 30,
      priceAmount: null,
      requestedDate: '2026-11-20',
      requestedTime: '09:00',
      proposedDate: null,
      proposedTime: null,
      reason: 'Consultation',
      status,
      urgency: 'high',
      aiSummary: null,
      aiConfidence: null,
      aiReason: null,
      suggestedReply: null,
    });

    // 1. Chargement initial : enregistre les IDs existants sans déclencher de fausses alertes
    const initDiff = detectNewPendingAppointments({
      companyId: 'comp_1',
      rows: [mkApt('apt_old_1', 'pending'), mkApt('apt_old_2', 'confirmed')],
      initializedCompanyId: null,
      seenIds: new Set(),
    });
    assert.equal(initDiff.nextInitializedCompanyId, 'comp_1');
    assert.equal(initDiff.newlyArrived.length, 0);
    assert.equal(initDiff.nextSeenIds.size, 2);

    // 2. Arrivée en temps réel d'une nouvelle demande pending + un RDV déjà confirmé
    const arrivalDiff = detectNewPendingAppointments({
      companyId: 'comp_1',
      rows: [
        mkApt('apt_new_pending', 'pending'),
        mkApt('apt_new_confirmed', 'confirmed'),
        mkApt('apt_old_1', 'pending'),
        mkApt('apt_old_2', 'confirmed'),
      ],
      initializedCompanyId: initDiff.nextInitializedCompanyId,
      seenIds: initDiff.nextSeenIds,
    });
    assert.equal(arrivalDiff.newlyArrived.length, 1);
    assert.equal(arrivalDiff.newlyArrived[0].id, 'apt_new_pending');

    // 3. Rejeu du même snapshot : idempotence, aucune alerte dupliquée
    const replayDiff = detectNewPendingAppointments({
      companyId: 'comp_1',
      rows: [
        mkApt('apt_new_pending', 'pending'),
        mkApt('apt_old_1', 'pending'),
      ],
      initializedCompanyId: arrivalDiff.nextInitializedCompanyId,
      seenIds: arrivalDiff.nextSeenIds,
    });
    assert.equal(replayDiff.newlyArrived.length, 0);

    // 4. Changement d'établissement : réinitialise la baseline sans fausse alerte
    const switchDiff = detectNewPendingAppointments({
      companyId: 'comp_2',
      rows: [mkApt('apt_other_1', 'pending')],
      initializedCompanyId: replayDiff.nextInitializedCompanyId,
      seenIds: replayDiff.nextSeenIds,
    });
    assert.equal(switchDiff.nextInitializedCompanyId, 'comp_2');
    assert.equal(switchDiff.newlyArrived.length, 0);
  });

  await runTest('Calcul de capacité et habitudes historiques (computeAvailabilitySnapshot)', () => {
    const mkHistApt = (
      id: string,
      date: string,
      time: string,
      status: Appointment['status'],
      duration = 45,
    ): Appointment => ({
      id,
      companyId: 'comp_cap_1',
      companyOwnerId: 'owner_1',
      companyName: 'Clinique Capacité',
      clientUid: `cli_${id}`,
      clientName: `Client ${id}`,
      clientEmail: 'cli@example.com',
      clientPhone: '+241 06 00 00 00',
      clientProfession: 'Particulier',
      serviceId: 'srv_1',
      serviceName: 'Consultation',
      staffId: null,
      staffName: null,
      estimatedDurationMinutes: duration,
      priceAmount: 25000,
      requestedDate: date,
      requestedTime: time,
      proposedDate: null,
      proposedTime: null,
      reason: 'Suivi',
      status,
      urgency: 'normal',
      aiSummary: null,
      aiConfidence: null,
      aiReason: null,
      suggestedReply: null,
    });

    const staffList: StaffMember[] = [
      { id: 's1', companyId: 'comp_cap_1', ownerId: 'owner_1', displayName: 'Dr. A', roleTitle: 'Médecin', specialty: 'Général', active: true },
      { id: 's2', companyId: 'comp_cap_1', ownerId: 'owner_1', displayName: 'Dr. B', roleTitle: 'Médecin', specialty: 'Suivi', active: true },
      { id: 's3', companyId: 'comp_cap_1', ownerId: 'owner_1', displayName: 'Dr. Off', roleTitle: 'Médecin', specialty: 'Pause', active: false },
    ];
    const serviceList: ServiceItem[] = [
      {
        id: 'srv_1',
        companyId: 'comp_cap_1',
        ownerId: 'owner_1',
        title: 'Consultation standard',
        category: 'Soin',
        durationMinutes: 45,
        priceAmount: 25000,
        currency: 'FCFA',
        active: true,
      },
    ];
    const publishedSlots: TimeSlot[] = [
      {
        id: 'slot_pub_1',
        companyId: 'comp_cap_1',
        ownerId: 'owner_1',
        date: '2026-11-25',
        startTime: '14:00',
        endTime: '15:30',
        label: 'Après-midi',
        active: true,
      },
    ];

    const appointments: Appointment[] = [
      // Historique passé (forte demande à 10h, une annulation à 15h)
      mkHistApt('h1', '2026-11-10', '10:00', 'completed'),
      mkHistApt('h2', '2026-11-11', '10:15', 'completed'),
      mkHistApt('h3', '2026-11-12', '10:30', 'confirmed'),
      mkHistApt('h4', '2026-11-13', '15:00', 'cancelled'),
      // Date cible 2026-11-25 : créneau 09:00 saturé pour 2 praticiens actifs
      mkHistApt('t1', '2026-11-25', '09:00', 'confirmed'),
      mkHistApt('t2', '2026-11-25', '09:00', 'confirmed'),
    ];

    const snap = computeAvailabilitySnapshot({
      company: { openingTime: '08:00', closingTime: '17:00', averageDuration: 45 },
      appointments,
      staff: staffList,
      slots: publishedSlots,
      services: serviceList,
      targetDate: '2026-11-25',
    });

    assert.equal(snap.targetDate, '2026-11-25');
    assert.equal(snap.activeStaffCount, 2);
    assert.equal(snap.totalHistoricalAppointments, 6);
    assert.equal(snap.cancellationRatePct, 17); // 1 / 6 = 16.66% -> 17%
    assert.equal(snap.bookedOnTargetDateCount, 2);
    assert.equal(snap.peakHours[0], '10:00');
    assert.ok(snap.quietHours.length > 0);

    const win09 = snap.candidateWindows.find((w) => w.startTime === '09:00');
    const win14 = snap.candidateWindows.find((w) => w.startTime === '14:00');
    assert.ok(win09);
    assert.equal(win09.bookedCount, 2);
    assert.equal(win09.remainingCapacity, 0);
    assert.ok(win14);
    assert.equal(win14.remainingCapacity, 2);
    assert.equal(win14.isPublishedSlot, true);
  });

  await runTest('Génération iCalendar (.ics) RFC 5545 & filtrage jour/semaine/agenda', () => {
    assert.equal(escapeIcalText('Bilan, suivi; test\\ok\nligne2'), 'Bilan\\, suivi\\; test\\\\ok\\nligne2');
    const longLine = `DESCRIPTION:${'A'.repeat(120)}`;
    const folded = foldIcalLine(longLine);
    assert.ok(folded.includes('\r\n '), 'Une ligne > 75 octets doit être repliée selon RFC 5545');
    for (const part of folded.split('\r\n')) {
      assert.ok(new TextEncoder().encode(part).length <= 75);
    }

    const mkApt = (
      id: string,
      date: string,
      time: string,
      status: Appointment['status'],
      duration = 45,
    ): Appointment => ({
      id,
      companyId: 'comp_ical_1',
      companyOwnerId: 'owner_1',
      companyName: 'Clinique Saint-Jean',
      clientUid: `cli_${id}`,
      clientName: `Client ${id}`,
      clientEmail: `${id}@example.com`,
      clientPhone: '+241 06 10 20 30',
      clientProfession: 'Particulier',
      serviceId: 'srv_1',
      serviceName: 'Consultation, Générale',
      staffId: 'stf_1',
      staffName: 'Dr. Mba',
      estimatedDurationMinutes: duration,
      priceAmount: 30000,
      requestedDate: date,
      requestedTime: time,
      proposedDate: status === 'proposed' ? date : null,
      proposedTime: status === 'proposed' ? '15:30' : null,
      reason: 'Contrôle; annuel',
      status,
      urgency: 'normal',
      aiSummary: 'Synthèse rapide',
      aiConfidence: 0.9,
      aiReason: null,
      suggestedReply: null,
    });

    const sampleApts: Appointment[] = [
      mkApt('a1', '2026-11-19', '09:30', 'confirmed', 45),
      mkApt('a2', '2026-11-20', '14:00', 'proposed', 60),
      mkApt('a3', '2026-11-21', '11:00', 'cancelled', 30),
      mkApt('a4', '2026-12-01', '23:30', 'confirmed', 60),
    ];

    const weekDayIsos = ['2026-11-16', '2026-11-17', '2026-11-18', '2026-11-19', '2026-11-20', '2026-11-21', '2026-11-22'];

    assert.equal(
      filterAppointmentsForIcal(sampleApts, {
        scope: 'day',
        selectedDayIso: '2026-11-19',
        weekDayIsos,
      }).length,
      1,
    );
    assert.equal(
      filterAppointmentsForIcal(sampleApts, {
        scope: 'week',
        selectedDayIso: '2026-11-19',
        weekDayIsos,
      }).length,
      2, // exclut a3 (cancelled)
    );
    assert.equal(
      filterAppointmentsForIcal(sampleApts, {
        scope: 'week',
        selectedDayIso: '2026-11-19',
        weekDayIsos,
        confirmedOnly: true,
      }).length,
      1, // uniquement a1 (confirmed)
    );

    const allActive = filterAppointmentsForIcal(sampleApts, {
      scope: 'all',
      selectedDayIso: '2026-11-19',
      weekDayIsos,
    });
    assert.equal(allActive.length, 3);

    const ics = generateIcalCalendar({
      company: {
        name: 'Clinique Saint-Jean',
        sector: 'Santé',
        city: 'Libreville',
        address: 'Batterie IV',
        contactEmail: 'contact@clinique-sj.ga',
        openingTime: '08:00',
        averageDuration: 30,
      },
      appointments: allActive,
      now: new Date('2026-11-19T12:00:00Z'),
    });

    assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n'));
    assert.ok(ics.includes('VERSION:2.0\r\n'));
    assert.ok(ics.includes('METHOD:PUBLISH\r\n'));
    assert.ok(ics.includes('DTSTAMP:20261119T120000Z\r\n'));
    assert.ok(ics.includes('UID:rdvpro-a1@rdvpro.app\r\n'));
    assert.ok(ics.includes('DTSTART:20261119T093000\r\n'));
    assert.ok(ics.includes('DTEND:20261119T101500\r\n'));
    // Vérifie le créneau proposé (15:30 + 60min = 16:30)
    assert.ok(ics.includes('DTSTART:20261120T153000\r\n'));
    assert.ok(ics.includes('DTEND:20261120T163000\r\n'));
    assert.ok(ics.includes('STATUS:TENTATIVE\r\n'));
    // Vérifie le passage minuit (23:30 + 60min -> 00:30 le 2026-12-02)
    assert.ok(ics.includes('DTSTART:20261201T233000\r\n'));
    assert.ok(ics.includes('DTEND:20261202T003000\r\n'));
    assert.ok(ics.includes('BEGIN:VALARM\r\n'));
    assert.ok(ics.includes('ACTION:DISPLAY\r\n'));
    assert.ok(ics.includes('TRIGGER:-PT30M\r\n'));
    assert.ok(ics.endsWith('END:VCALENDAR\r\n'));

    const filename = buildIcalFilename('Clinique Saint-Jean', 'week', 'semaine-47');
    assert.equal(filename, 'rdvpro-clinique-saint-jean-semaine-47.ics');
  });

  await runTest('Modèles d’e-mails personnalisés : validation, variables dynamiques et rendu', () => {
    const types = new Set(DEFAULT_EMAIL_TEMPLATES.map((t) => t.eventType));
    assert.deepEqual([...types].sort(), ['cancellation', 'confirmation', 'reminder']);

    const sampleCtx = buildSampleTemplateContext({
      name: 'Clinique Saint-Jean',
      address: 'Batterie IV',
      city: 'Libreville',
      publicPhone: '+241 01 23 45 67',
    });
    assert.equal(sampleCtx.companyName, 'Clinique Saint-Jean');
    assert.equal(sampleCtx.address, 'Batterie IV, Libreville');

    for (const tpl of DEFAULT_EMAIL_TEMPLATES) {
      assert.deepEqual(validateEmailTemplateInput(tpl), []);
      const rendered = renderEmailTemplate(tpl, sampleCtx);
      assert.ok(rendered.subject.includes('Clinique Saint-Jean'));
      assert.ok(rendered.body.includes('Marie Martin'));
      assert.ok(!rendered.subject.includes('{{'), 'Aucun placeholder non résolu dans le sujet');
      assert.ok(!rendered.body.includes('{{'), 'Aucun placeholder non résolu dans le corps');
    }

    const badIssues = validateEmailTemplateInput({
      name: 'A',
      eventType: 'confirmation',
      subject: 'OK',
      body: 'Court',
    });
    assert.equal(badIssues.length, 3);
  });

  await runTest('Parité firebase-blueprint.json & firestore.rules (toutes les collections SI)', () => {
    const blueprintRaw = fs.readFileSync(path.resolve('firebase-blueprint.json'), 'utf-8');
    const rulesRaw = fs.readFileSync(path.resolve('firestore.rules'), 'utf-8');
    const blueprint = JSON.parse(blueprintRaw) as {
      firestore?: Record<string, unknown>;
    };

    const blueprintPaths = Object.keys(blueprint.firestore ?? {});
    assert.ok(blueprintPaths.length >= 11, 'Le blueprint doit couvrir toutes les collections SI');

    const expectedCollections = [
      'companies',
      'services',
      'staff',
      'slots',
      'settings',
      'emailTemplates',
      'users',
      'private',
      'appointments',
      'events',
      'messages',
    ];
    for (const col of expectedCollections) {
      assert.ok(
        blueprintPaths.some((p) => p.includes(col)),
        `Blueprint manquant pour ${col}`,
      );
      assert.ok(rulesRaw.includes(`match /${col}/`), `Règle Firestore manquante pour ${col}`);
    }

    // Vérifie l'absence de lecture pré-batch dans les règles de création de sous-collections
    assert.ok(
      rulesRaw.includes('existsAfter(/databases/$(database)/documents/companies/$(companyId))'),
      'Les sous-collections doivent utiliser existsAfter() pour supporter les writeBatch',
    );
    assert.ok(
      rulesRaw.includes('getAfter(/databases/$(database)/documents/companies/$(companyId)).data.ownerId'),
      'Les sous-collections doivent utiliser getAfter() pour vérifier ownerId dans un writeBatch',
    );

    // Vérifie la validation du dossier issu du cas réel ("Cabinet médical Nesty")
    const nestyCompany: Company = {
      id: 'comp_nesty',
      ownerId: 'XlpNUHrtztU2UpuVWUNljc17dca2',
      name: 'Cabinet médical Nesty',
      sector: 'Santé · Cabinet',
      city: 'Libreville',
      address: 'Louis',
      publicPhone: '+241 65161529',
      contactEmail: 'boulinguievlan37@gmail.com',
      latitude: 0.405,
      longitude: 9.46,
      openingDays: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'],
      openingTime: '08:30',
      closingTime: '18:00',
      averageDuration: 45,
      rating: 4.8,
      reviewCount: 1,
    };
    assert.deepEqual(validateCompanyAccountBundle(nestyCompany), []);
  });

  await runTest('Rapport mensuel PDF & taux de conversion (monthlyReport.ts)', () => {
    const mkMonthlyApt = (
      id: string,
      date: string,
      status: Appointment['status'],
      priceAmount: number,
      serviceName = 'Consultation générale',
      staffName = 'Dr. Nesty',
    ): Appointment => ({
      id,
      companyId: 'comp_nesty',
      companyOwnerId: 'owner_1',
      companyName: 'Cabinet médical Nesty',
      clientUid: `cli_${id}`,
      clientName: `Client ${id}`,
      clientEmail: `${id}@example.com`,
      clientPhone: '+241 65161529',
      clientProfession: 'Particulier',
      serviceId: 'srv_1',
      serviceName,
      staffId: 'stf_1',
      staffName,
      estimatedDurationMinutes: 30,
      priceAmount,
      requestedDate: date,
      requestedTime: '10:00',
      proposedDate: status === 'proposed' ? date : null,
      proposedTime: status === 'proposed' ? '14:00' : null,
      reason: 'Bilan de santé',
      status,
      urgency: 'normal',
      aiSummary: id === 'm1' ? 'Triage OK' : null,
      aiConfidence: 0.9,
      aiReason: null,
      suggestedReply: null,
    });

    const appts: Appointment[] = [
      mkMonthlyApt('m1', '2026-11-05', 'confirmed', 25000, 'Consultation générale', 'Dr. Nesty'),
      mkMonthlyApt('m2', '2026-11-09', 'completed', 25000, 'Consultation générale', 'Dr. Nesty'),
      mkMonthlyApt('m3', '2026-11-12', 'proposed', 30000, 'Suivi pédiatrique', 'Dr. Mba'),
      mkMonthlyApt('m4', '2026-11-18', 'pending', 20000, 'Suivi pédiatrique', 'Dr. Mba'),
      mkMonthlyApt('m5', '2026-11-21', 'cancelled', 25000, 'Consultation générale', 'Dr. Nesty'),
      mkMonthlyApt('other_month', '2026-10-15', 'confirmed', 40000, 'Bilan annuel', 'Dr. Nesty'),
    ];

    const months = listAvailableReportMonths(appts);
    assert.ok(months.includes('2026-11'));
    assert.ok(months.includes('2026-10'));

    const report = computeMonthlyPerformanceReport(appts, '2026-11');
    assert.equal(report.totalRequests, 5);
    assert.equal(report.confirmedCount, 2); // confirmed + completed
    assert.equal(report.proposedCount, 1);
    assert.equal(report.pendingCount, 1);
    assert.equal(report.cancelledCount, 1);
    assert.equal(report.conversionRatePct, 40); // 2 / 5 = 40%
    assert.equal(report.netConversionRatePct, 50); // 2 / (5 - 1) = 50%
    assert.equal(report.cancellationRatePct, 20); // 1 / 5 = 20%
    assert.equal(report.confirmedRevenue, 50000);
    assert.equal(report.estimatedRevenue, 100000);
    assert.equal(report.aiTriagedCount, 1);

    const consultStat = report.serviceBreakdown.find((s) => s.name === 'Consultation générale');
    assert.ok(consultStat);
    assert.equal(consultStat.total, 3);
    assert.equal(consultStat.confirmed, 2);
    assert.equal(consultStat.conversionRatePct, 67);

    const filename = buildMonthlyReportFilename('Cabinet médical Nesty', '2026-11');
    assert.equal(filename, 'rdvpro-rapport-2026-11-cabinet-medical-nesty.pdf');

    const pdfDoc = buildMonthlyReportPdf(
      {
        name: 'Cabinet médical Nesty',
        sector: 'Santé · Cabinet',
        city: 'Libreville',
        address: 'Louis',
        publicPhone: '+241 65161529',
        contactEmail: 'boulinguievlan37@gmail.com',
      },
      report,
    );
    const pdfBytes = new Uint8Array(pdfDoc.output('arraybuffer'));
    assert.ok(pdfBytes.byteLength > 1000, 'Le PDF généré doit contenir des données valides');
    const header = new TextDecoder().decode(pdfBytes.slice(0, 5));
    assert.equal(header, '%PDF-');
  });

  console.log('\n=== 2. TESTS SERVEUR & INTELLIGENCE ARTIFICIELLE (GEMINI) ===');

  await runTest('GET /api/health & GET /api/maps-config', async () => {
    const healthRes = await fetch(`${BASE_URL}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = (await healthRes.json()) as { status?: string };
    assert.equal(healthJson.status, 'ok');

    const mapsRes = await fetch(`${BASE_URL}/api/maps-config`);
    assert.equal(mapsRes.status, 200);
    const mapsJson = (await mapsRes.json()) as { apiKey?: string };
    assert.equal(typeof mapsJson.apiKey, 'string');
  });

  await runTest('Validation des erreurs API IA (motif invalide & IA désactivée)', async () => {
    const badRecommend = await fetch(`${BASE_URL}/api/ai/recommend-company`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ need: 'ab', companies: [] }),
    });
    assert.equal(badRecommend.status, 400);

    const disabledAi = await fetch(`${BASE_URL}/api/appointments/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ aiEnabled: false }),
    });
    assert.equal(disabledAi.status, 400);

    const shortReason = await fetch(`${BASE_URL}/api/appointments/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        company: {
          id: 'comp_dubois',
          name: 'Cabinet Dentaire Dubois',
          sector: 'Santé · Dentaire',
          openingDays: ['Lundi', 'Mardi'],
          openingTime: '08:30',
          closingTime: '17:30',
          averageDuration: 30,
        },
        reason: 'ok',
        requestedDate: '2026-11-20',
      }),
    });
    assert.equal(shortReason.status, 400);
  });

  await runTest('POST /api/ai/recommend-company — Orientation intelligente multi-sociétés', async () => {
    const res = await fetch(`${BASE_URL}/api/ai/recommend-company`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        need: 'Forte rage de dent depuis ce matin, besoin d’un rendez-vous rapide',
        companies: [
          {
            id: 'comp_autorapide',
            name: 'Garage AutoRapide',
            sector: 'Automobile · Réparation',
            city: 'Libreville',
            address: 'Boulevard du Bord de Mer',
          },
          {
            id: 'comp_dubois',
            name: 'Cabinet Dentaire Dubois',
            sector: 'Santé · Dentaire',
            city: 'Libreville',
            address: 'Rue de la Pédiatrie',
          },
          {
            id: 'comp_coiffure',
            name: 'Atelier Coiffure Chic',
            sector: 'Beauté · Coiffure',
            city: 'Libreville',
            address: 'Quartier Louis',
          },
        ],
      }),
    });

    const data = (await res.json()) as {
      recommendedCompanyId?: string;
      recommendedCompanyName?: string;
      urgency?: string;
      explanation?: string;
      suggestedReason?: string;
      error?: string;
    };

    assert.equal(res.status, 200, `Erreur API IA: ${data.error ?? res.status}`);
    assert.equal(data.recommendedCompanyId, 'comp_dubois');
    assert.ok(['high', 'emergency', 'normal'].includes(data.urgency ?? ''));
    assert.ok((data.explanation ?? '').length > 5);
    assert.ok((data.suggestedReason ?? '').length > 5);
  });

  await runTest('POST /api/appointments/analyze — Qualification SI, praticien et conflit horaire', async () => {
    const res = await fetch(`${BASE_URL}/api/appointments/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        company: {
          id: 'comp_autorapide',
          name: 'Garage AutoRapide',
          sector: 'Automobile · Réparation',
          openingDays: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'],
          openingTime: '08:00',
          closingTime: '18:00',
          averageDuration: 45,
        },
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
        ],
        staff: [
          {
            id: 'stf_auto_1',
            displayName: 'Marc Essono',
            roleTitle: 'Chef d’atelier',
            specialty: 'Freinage & moteurs',
          },
        ],
        existingSlots: [
          {
            date: '2026-11-23',
            time: '10:00',
            status: 'confirmed',
          },
        ],
        aiInstructions: 'Privilégier les diagnostics de sécurité le matin.',
        aiEnabled: true,
        requestedDate: '2026-11-23',
        requestedTime: '10:00',
        reason: 'Bruit métallique au freinage depuis hier soir.',
        clientName: 'Marie Martin',
      }),
    });

    const data = (await res.json()) as {
      service?: string;
      matchedServiceId?: string | null;
      recommendedStaffName?: string | null;
      urgency?: string;
      durationMinutes?: number;
      summary?: string;
      suggestedReply?: string;
      analysisMode?: string;
      recommendation?: {
        date: string;
        time: string;
        endTime: string;
        isRequestedSlot: boolean;
        reason: string;
      };
      error?: string;
    };

    assert.equal(res.status, 200, `Erreur API IA: ${data.error ?? res.status}`);
    assert.equal(data.analysisMode, 'model');
    assert.equal(data.matchedServiceId, 'srv_auto_diag');
    assert.equal(data.recommendedStaffName, 'Marc Essono');
    assert.ok((data.durationMinutes ?? 0) >= 15);
    assert.ok((data.suggestedReply ?? '').length > 10);
    assert.ok(data.recommendation);
    assert.equal(data.recommendation.isRequestedSlot, false);
    assert.notEqual(data.recommendation.time, '10:00');
  });

  await runTest('POST /api/ai/analyze-availability — Validation & analyse IA de capacité (Gemini)', async () => {
    const disabledRes = await fetch(`${BASE_URL}/api/ai/analyze-availability`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ aiEnabled: false }),
    });
    assert.equal(disabledRes.status, 400);

    const missingBodyRes = await fetch(`${BASE_URL}/api/ai/analyze-availability`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ aiEnabled: true }),
    });
    assert.equal(missingBodyRes.status, 400);

    const snapshot = computeAvailabilitySnapshot({
      company: { openingTime: '08:00', closingTime: '18:00', averageDuration: 45 },
      appointments: [
        {
          id: 'hist_1',
          companyId: 'comp_autorapide',
          companyOwnerId: 'owner_1',
          companyName: 'Garage AutoRapide',
          clientUid: 'cli_1',
          clientName: 'Jean',
          clientEmail: 'jean@example.com',
          clientPhone: '+241 06 11 22 33',
          clientProfession: 'Particulier',
          serviceId: 'srv_auto_diag',
          serviceName: 'Diagnostic freinage',
          staffId: 'stf_auto_1',
          staffName: 'Marc Essono',
          estimatedDurationMinutes: 45,
          priceAmount: 25000,
          requestedDate: '2026-11-24',
          requestedTime: '09:00',
          proposedDate: null,
          proposedTime: null,
          reason: 'Révision freins',
          status: 'confirmed',
          urgency: 'normal',
          aiSummary: null,
          aiConfidence: null,
          aiReason: null,
          suggestedReply: null,
        },
      ],
      staff: [
        {
          id: 'stf_auto_1',
          companyId: 'comp_autorapide',
          ownerId: 'owner_1',
          displayName: 'Marc Essono',
          roleTitle: 'Chef d’atelier',
          specialty: 'Freinage & moteurs',
          active: true,
        },
        {
          id: 'stf_auto_2',
          companyId: 'comp_autorapide',
          ownerId: 'owner_1',
          displayName: 'Claire Nzamba',
          roleTitle: 'Technicienne',
          specialty: 'Électronique & clim',
          active: true,
        },
      ],
      slots: [],
      services: [
        {
          id: 'srv_auto_diag',
          companyId: 'comp_autorapide',
          ownerId: 'owner_1',
          title: 'Diagnostic freinage & sécurité',
          category: 'Sécurité',
          durationMinutes: 45,
          priceAmount: 25000,
          currency: 'FCFA',
          active: true,
        },
      ],
      targetDate: '2026-11-24',
    });

    const aiRes = await fetch(`${BASE_URL}/api/ai/analyze-availability`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        company: {
          id: 'comp_autorapide',
          name: 'Garage AutoRapide',
          sector: 'Automobile · Réparation',
          openingDays: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'],
          openingTime: '08:00',
          closingTime: '18:00',
          averageDuration: 45,
        },
        staff: [
          {
            id: 'stf_auto_1',
            displayName: 'Marc Essono',
            roleTitle: 'Chef d’atelier',
            specialty: 'Freinage & moteurs',
          },
          {
            id: 'stf_auto_2',
            displayName: 'Claire Nzamba',
            roleTitle: 'Technicienne',
            specialty: 'Électronique & clim',
          },
        ],
        services: [
          {
            id: 'srv_auto_diag',
            title: 'Diagnostic freinage & sécurité',
            durationMinutes: 45,
          },
        ],
        snapshot,
        aiInstructions: 'Lisser les créneaux sur l’après-midi lorsque le matin charge.',
        aiEnabled: true,
      }),
    });

    const aiData = (await aiRes.json()) as {
      targetDate?: string;
      analysisMode?: string;
      occupancyRatePercent?: number;
      capacitySummary?: string;
      historicalInsight?: string;
      recommendedSlots?: Array<{
        date: string;
        startTime: string;
        endTime: string;
        score: number;
        recommendedStaffName: string | null;
        label: string;
        rationale: string;
      }>;
      error?: string;
    };

    assert.equal(aiRes.status, 200, `Erreur API IA disponibilité: ${aiData.error ?? aiRes.status}`);
    assert.equal(aiData.analysisMode, 'model');
    assert.equal(aiData.targetDate, '2026-11-24');
    assert.ok(typeof aiData.occupancyRatePercent === 'number');
    assert.ok((aiData.capacitySummary ?? '').length > 5);
    assert.ok((aiData.historicalInsight ?? '').length > 5);
    assert.ok(Array.isArray(aiData.recommendedSlots) && aiData.recommendedSlots.length > 0);
    for (const slot of aiData.recommendedSlots) {
      assert.match(slot.startTime, /^\d{2}:\d{2}$/);
      assert.match(slot.endTime, /^\d{2}:\d{2}$/);
      assert.ok(slot.score >= 50 && slot.score <= 99);
    }
  });

  await runTest('Sonneries personnalisables, escalade urgence, push navigateur & nav Client sans Entreprise', () => {
    assert.ok(NOTIFICATION_SOUND_PRESETS.length >= 4);
    const cleaned = sanitizeNotificationPreferences({
      soundPreset: 'clinical_bell',
      volume: 1.5,
      urgentOnlyPush: true,
    });
    assert.equal(cleaned.soundPreset, 'clinical_bell');
    assert.equal(cleaned.volume, 1);
    assert.equal(cleaned.urgentOnlyPush, true);

    const invalidPreset = sanitizeNotificationPreferences({
      soundPreset: 'unknown' as never,
      volume: 0.01,
    });
    assert.equal(invalidPreset.soundPreset, DEFAULT_NOTIFICATION_PREFERENCES.soundPreset);
    assert.equal(invalidPreset.volume, 0.2);

    // Escalade automatique des urgences
    const prefsEscalate = {
      ...DEFAULT_NOTIFICATION_PREFERENCES,
      soundPreset: 'chime' as const,
      escalateUrgentSound: true,
      urgentOnlyPush: true,
    };
    assert.equal(resolveSoundPresetForUrgency(prefsEscalate, 'normal'), 'chime');
    assert.equal(resolveSoundPresetForUrgency(prefsEscalate, 'high'), 'urgent_pulse');
    assert.equal(resolveSoundPresetForUrgency(prefsEscalate, 'emergency'), 'urgent_pulse');

    assert.equal(shouldSendBrowserPushForAppointment(prefsEscalate, { urgency: 'normal' }), false);
    assert.equal(shouldSendBrowserPushForAppointment(prefsEscalate, { urgency: 'emergency' }), true);

    // Vérifie que la navigation Client n'affiche plus "Entreprise" mais bien "Assistant IA"
    const layoutSource = fs.readFileSync(path.resolve('src/components/Layout.tsx'), 'utf-8');
    const clientNavBlockMatch = layoutSource.match(/const clientNav[\s\S]*?\];/);
    assert.ok(clientNavBlockMatch, 'clientNav introuvable dans Layout.tsx');
    assert.ok(!clientNavBlockMatch[0].includes("label: 'Entreprise'"), 'Entreprise doit être retiré de clientNav');
    assert.ok(!clientNavBlockMatch[0].includes("href: '/company'"), '/company ne doit plus être dans clientNav');
    assert.ok(clientNavBlockMatch[0].includes('/client/assistant'), '/client/assistant doit remplacer Entreprise');
  });

  await runTest('POST /api/ai/client-assistant — Conseiller IA client complet (Gemini)', async () => {
    const invalidRes = await fetch(`${BASE_URL}/api/ai/client-assistant`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'a' }),
    });
    assert.equal(invalidRes.status, 400);

    const res = await fetch(`${BASE_URL}/api/ai/client-assistant`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message:
          'J ai mal à une molaire depuis ce matin, quelle structure qualifiée choisir et quel créneau horaire prendre ?',
        history: [],
        currentDateIso: '2026-11-20',
        clientName: 'Marie Martin',
        companies: [
          {
            id: 'comp_dubois',
            name: 'Cabinet Dentaire Dubois',
            sector: 'Santé · Dentaire',
            city: 'Libreville',
            address: 'Rue de la Pédiatrie',
            openingDays: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'],
            openingTime: '08:30',
            closingTime: '17:30',
            averageDuration: 30,
            rating: 4.9,
            reviewCount: 42,
          },
          {
            id: 'comp_autorapide',
            name: 'Garage AutoRapide',
            sector: 'Automobile · Réparation',
            city: 'Libreville',
            address: 'Boulevard du Bord de Mer',
            openingDays: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'],
            openingTime: '08:00',
            closingTime: '18:00',
            averageDuration: 45,
            rating: 4.6,
            reviewCount: 18,
          },
        ],
        catalogByCompany: [
          {
            companyId: 'comp_dubois',
            services: [
              {
                id: 'srv_dent_urg',
                title: 'Consultation urgence dentaire',
                category: 'Urgence',
                durationMinutes: 30,
                priceAmount: 30000,
                currency: 'FCFA',
              },
            ],
            slots: [
              {
                date: '2026-11-21',
                startTime: '09:30',
                endTime: '12:00',
                label: 'Urgences dentaires matin',
              },
            ],
          },
        ],
        clientAppointments: [],
      }),
    });

    const data = (await res.json()) as {
      reply?: string;
      intent?: string;
      recommendedCompanies?: Array<{ companyId: string; companyName: string }>;
      suggestedSlots?: Array<{ companyId: string; date: string; time: string }>;
      quickReplies?: string[];
      error?: string;
    };

    assert.equal(res.status, 200, `Erreur API Assistant IA: ${data.error ?? res.status}`);
    assert.ok((data.reply ?? '').length > 15);
    assert.ok(Array.isArray(data.recommendedCompanies) && data.recommendedCompanies.length > 0);
    assert.equal(data.recommendedCompanies[0].companyId, 'comp_dubois');
    assert.ok(Array.isArray(data.quickReplies) && data.quickReplies.length > 0);
  });

  await runTest('Suppression panneau latéral IA client & visibilité de toutes les entreprises dans la recherche', () => {
    const assistantSrc = fs.readFileSync(path.resolve('src/pages/ClientAssistantPage.tsx'), 'utf-8');
    assert.ok(
      !assistantSrc.includes('Structures les mieux notées'),
      'La section "Structures les mieux notées" doit être supprimée de ClientAssistantPage',
    );
    assert.ok(
      !assistantSrc.includes('Ce que l’IA fait pour vous'),
      'La section "Ce que l’IA fait pour vous" doit être supprimée de ClientAssistantPage',
    );
    assert.ok(
      !assistantSrc.includes('companies.slice('),
      'Toutes les entreprises enregistrées doivent être transmises à l’IA client sans troncature',
    );

    const registeredCompanies: Company[] = [
      {
        id: 'comp_1',
        ownerId: 'u1',
        name: 'Cabinet Dentaire Dubois',
        sector: 'Santé · Dentaire',
        city: 'Libreville',
        address: 'Rue de la Pédiatrie',
        publicPhone: '+241 01 00 00 01',
        contactEmail: 'a@example.com',
        latitude: 0.4,
        longitude: 9.45,
        openingDays: ['Lundi'],
        openingTime: '08:30',
        closingTime: '17:30',
        averageDuration: 30,
        rating: 4.9,
        reviewCount: 20,
      },
      {
        id: 'comp_new_custom',
        ownerId: 'u2',
        name: 'Studio Éclair Tech',
        sector: 'Informatique · Dépannage',
        city: 'Port-Gentil',
        address: 'Avenue du Port',
        publicPhone: '+241 01 00 00 02',
        contactEmail: 'b@example.com',
        latitude: -0.71,
        longitude: 8.78,
        openingDays: ['Lundi'],
        openingTime: '09:00',
        closingTime: '18:00',
        averageDuration: 45,
        rating: undefined as unknown as number,
        reviewCount: 1,
      },
    ];

    const allListed = filterAndSortCompanies(registeredCompanies);
    assert.equal(allListed.length, 2);
    assert.ok(allListed.some((c) => c.id === 'comp_new_custom'));

    const sectors = extractAvailableSectors(registeredCompanies);
    assert.ok(sectors.includes('Informatique'), 'Le secteur personnalisé d’une nouvelle entreprise doit être proposé');

    const byAccentlessSearch = filterAndSortCompanies(registeredCompanies, { search: 'eclair port-gentil' });
    assert.equal(byAccentlessSearch.length, 1);
    assert.equal(byAccentlessSearch[0].id, 'comp_new_custom');

    const byCustomSector = filterAndSortCompanies(registeredCompanies, { sectorFilter: 'Informatique' });
    assert.equal(byCustomSector.length, 1);
    assert.equal(byCustomSector[0].id, 'comp_new_custom');
  });

  await runTest('POST /api/ai/suggest-company-replies — Plusieurs types de réponses IA pour l’entreprise (Gemini)', async () => {
    const disabledRes = await fetch(`${BASE_URL}/api/ai/suggest-company-replies`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ aiEnabled: false }),
    });
    assert.equal(disabledRes.status, 400);

    const missingRes = await fetch(`${BASE_URL}/api/ai/suggest-company-replies`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ aiEnabled: true }),
    });
    assert.equal(missingRes.status, 400);

    const res = await fetch(`${BASE_URL}/api/ai/suggest-company-replies`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        company: {
          id: 'comp_dubois',
          name: 'Cabinet Dentaire Dubois',
          sector: 'Santé · Dentaire',
          openingTime: '08:30',
          closingTime: '17:30',
          averageDuration: 30,
        },
        appointment: {
          id: 'apt_msg_1',
          clientName: 'Marie Martin',
          reason: 'Douleur molaire droite et sensibilité au chaud',
          status: 'pending',
          urgency: 'high',
          requestedDate: '2026-11-23',
          requestedTime: '10:00',
          serviceName: 'Consultation urgence dentaire',
        },
        messages: [
          {
            senderRole: 'client',
            senderName: 'Marie Martin',
            body: 'Bonjour, dois-je apporter une ancienne radio panoramique et est-ce possible de passer plus tôt si un créneau se libère ?',
          },
        ],
        aiInstructions: 'Toujours rassurer les patients anxieux et rappeler d’apporter les examens récents.',
        aiEnabled: true,
      }),
    });

    const data = (await res.json()) as {
      detectedClientIntent?: string;
      suggestions?: Array<{
        id: string;
        typeLabel: string;
        tone: string;
        message: string;
      }>;
      error?: string;
    };

    assert.equal(res.status, 200, `Erreur API suggest-company-replies: ${data.error ?? res.status}`);
    assert.ok((data.detectedClientIntent ?? '').length > 5);
    assert.ok(Array.isArray(data.suggestions) && data.suggestions.length >= 3);
    const tones = new Set(data.suggestions.map((s) => s.tone));
    assert.ok(tones.size >= 3, 'Plusieurs types/tons de réponses distincts doivent être proposés');
    for (const s of data.suggestions) {
      assert.ok(s.typeLabel.length > 2);
      assert.ok(s.message.length > 15);
    }
  });

  await runTest('Déplacement des réglages de sonnerie & push du Tableau de Bord vers Paramètres', () => {
    const dashboardSrc = fs.readFileSync(path.resolve('src/pages/CompanyDashboardPage.tsx'), 'utf-8');
    const settingsSrc = fs.readFileSync(path.resolve('src/pages/CompanySettingsPage.tsx'), 'utf-8');
    const messagesSrc = fs.readFileSync(path.resolve('src/pages/MessagesPage.tsx'), 'utf-8');

    assert.ok(
      !dashboardSrc.includes('panel-sound-push-config'),
      'Le panneau de réglage sonnerie/push ne doit plus s’afficher sur le Tableau de Bord',
    );
    assert.ok(
      !dashboardSrc.includes('button-customize-alert-sound'),
      'Le bouton Son & Push ne doit plus s’afficher sur le Tableau de Bord',
    );
    assert.ok(
      settingsSrc.includes('panel-sound-push-config'),
      'Le panneau de réglage sonnerie/push doit s’afficher dans Paramètres',
    );
    assert.ok(
      settingsSrc.includes('input-reminder-30m'),
      'L’activation de l’e-mail IA 30 min avant le RDV doit être dans Paramètres',
    );
    assert.ok(
      messagesSrc.includes('loadNotificationPreferences'),
      'MessagesPage doit lire la configuration sonore enregistrée dans Paramètres',
    );
  });

  await runTest('Logique fenêtre 30 min avant RDV (E-mail IA Entreprise & Messagerie IA Client)', () => {
    const now = new Date(2026, 10, 20, 10, 0, 0); // 2026-11-20 10:00 local

    const mkApt = (
      id: string,
      time: string,
      status: Appointment['status'],
      extra: Partial<Appointment> = {},
    ): Appointment => ({
      id,
      companyId: 'comp_1',
      companyOwnerId: 'owner_1',
      companyName: 'Cabinet Médical Nesty',
      clientUid: 'cli_1',
      clientName: 'Jean Dupont',
      clientEmail: 'jean@example.com',
      clientPhone: '+241 06 11 22 33',
      clientProfession: 'Particulier',
      serviceId: 'srv_1',
      serviceName: 'Consultation générale',
      staffId: 'stf_1',
      staffName: 'Dr. Nesty',
      estimatedDurationMinutes: 30,
      priceAmount: 25000,
      requestedDate: '2026-11-20',
      requestedTime: time,
      proposedDate: null,
      proposedTime: null,
      reason: 'Contrôle annuel',
      status,
      urgency: 'normal',
      aiSummary: null,
      aiConfidence: null,
      aiReason: null,
      suggestedReply: null,
      ...extra,
    });

    const appts: Appointment[] = [
      mkApt('due_20m', '10:20', 'confirmed', { clientReminder30mEnabled: true }),
      mkApt('already_sent', '10:15', 'confirmed', {
        reminder30mEmailSentAt: '2026-11-20T09:45:00.000Z',
        clientReminder30mEnabled: true,
        clientReminder30mSentAt: '2026-11-20T09:45:00.000Z',
      }),
      mkApt('too_far_45m', '10:45', 'confirmed', { clientReminder30mEnabled: true }),
      mkApt('past_5m', '09:55', 'confirmed', { clientReminder30mEnabled: true }),
      mkApt('proposed_not_confirmed', '10:25', 'proposed', { clientReminder30mEnabled: true }),
      mkApt('disabled_client', '10:10', 'confirmed', { clientReminder30mEnabled: false }),
    ];

    assert.equal(getMinutesUntilAppointment(appts[0], now), 20);

    // E-mail IA Entreprise (RDV confirmés uniquement, dans [1..30] min, non encore envoyés)
    const dueEmails = findAppointmentsDueForCompany30mEmail(appts, { reminder30m: true }, now);
    assert.deepEqual(
      dueEmails.map((a) => a.id),
      ['due_20m', 'disabled_client'],
    );
    assert.deepEqual(
      findAppointmentsDueForCompany30mEmail(appts, { reminder30m: false }, now),
      [],
    );

    // Rappel messagerie IA Client (clientReminder30mEnabled === true, dans [1..30] min, non encore envoyé)
    const dueClientMsgs = findAppointmentsDueForClient30mMessage(appts, now);
    assert.deepEqual(
      dueClientMsgs.map((a) => a.id),
      ['due_20m', 'proposed_not_confirmed'],
    );

    const msgText = buildClient30mReminderMessage(appts[0], 20);
    assert.ok(msgText.includes('20 min'));
    assert.ok(msgText.includes('Cabinet Médical Nesty'));
    assert.ok(msgText.includes('10:20'));
  });

  await runTest('POST /api/ai/send-30m-reminder-email & rappel messagerie 30m Assistant IA Client (Gemini)', async () => {
    const emailRes = await fetch(`${BASE_URL}/api/ai/send-30m-reminder-email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        company: {
          id: 'comp_nesty',
          name: 'Cabinet médical Nesty',
          sector: 'Santé · Cabinet',
          city: 'Libreville',
          address: 'Louis',
          publicPhone: '+241 65161529',
          contactEmail: 'contact@nesty.ga',
        },
        appointment: {
          id: 'apt_rem_test_1',
          clientName: 'Marie Martin',
          clientEmail: 'marie.martin@example.com',
          serviceName: 'Consultation générale',
          staffName: 'Dr. Nesty',
          date: '2026-11-20',
          time: '14:30',
          reason: 'Bilan général',
        },
        reminderTemplate: {
          subject: 'Rappel RDV — Cabinet médical Nesty aujourd’hui à 14:30',
          body: 'Bonjour Marie Martin, votre rendez-vous débute dans 30 minutes à 14:30.',
        },
        aiEnabled: true,
      }),
    });

    const emailData = (await emailRes.json()) as {
      deliveryStatus?: string;
      recipientEmail?: string;
      subject?: string;
      body?: string;
      sentAtIso?: string;
      error?: string;
    };

    assert.equal(emailRes.status, 200, `Erreur API e-mail 30m: ${emailData.error ?? emailRes.status}`);
    assert.ok(['sent_smtp', 'prepared_no_smtp'].includes(emailData.deliveryStatus ?? ''));
    assert.equal(emailData.recipientEmail, 'marie.martin@example.com');
    assert.ok((emailData.subject ?? '').length > 5);
    assert.ok((emailData.body ?? '').length > 20);
    assert.ok(!emailData.body?.includes('{{'), 'Le corps généré ne doit contenir aucun placeholder brut');

    // Assistant IA Client programmant un rappel par messagerie 30 min avant un RDV
    const clientReminderRes = await fetch(`${BASE_URL}/api/ai/client-assistant`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'Mets-moi un rappel par messagerie notifié 30 minutes avant mon rendez-vous chez Cabinet médical Nesty.',
        history: [],
        currentDateIso: '2026-11-20',
        clientName: 'Marie Martin',
        companies: [
          {
            id: 'comp_nesty',
            name: 'Cabinet médical Nesty',
            sector: 'Santé · Cabinet',
            city: 'Libreville',
            address: 'Louis',
            openingDays: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'],
            openingTime: '08:30',
            closingTime: '18:00',
            averageDuration: 30,
            rating: 4.8,
            reviewCount: 10,
          },
        ],
        catalogByCompany: [],
        clientAppointments: [
          {
            id: 'apt_client_up_1',
            companyName: 'Cabinet médical Nesty',
            status: 'confirmed',
            requestedDate: '2026-11-20',
            requestedTime: '15:00',
            serviceName: 'Consultation générale',
            clientReminder30mEnabled: false,
          },
        ],
      }),
    });

    const clientReminderData = (await clientReminderRes.json()) as {
      reply?: string;
      reminderAction?: {
        appointmentId: string;
        companyName: string;
        enabled: boolean;
      } | null;
      error?: string;
    };

    assert.equal(
      clientReminderRes.status,
      200,
      `Erreur Assistant IA rappel 30m: ${clientReminderData.error ?? clientReminderRes.status}`,
    );
    assert.ok(clientReminderData.reminderAction, 'reminderAction doit être renseigné pour programmer le rappel 30 min');
    assert.equal(clientReminderData.reminderAction.appointmentId, 'apt_client_up_1');
    assert.equal(clientReminderData.reminderAction.enabled, true);
  });

  await runTest('Onboarding double e-mail (personnel + entreprise) & redirection directe vers compte établi', () => {
    assert.equal(isValidEmailAddress('jean.dupont@gmail.com'), true);
    assert.equal(isValidEmailAddress('contact@clinique-nesty.ga'), true);
    assert.equal(isValidEmailAddress('invalide'), false);
    assert.equal(isValidEmailAddress(''), false);

    const sanitized = sanitizePendingEmails({
      personalEmail: '  jean.dupont@gmail.com  ',
      companyEmail: '  contact@nesty.ga  ',
    });
    assert.equal(sanitized.personalEmail, 'jean.dupont@gmail.com');
    assert.equal(sanitized.companyEmail, 'contact@nesty.ga');

    const baseProfile = {
      uid: 'uid_test_1',
      displayName: 'Jean Dupont',
      profession: 'Médecin',
      city: 'Libreville',
      country: 'Gabon',
      email: 'google-user@gmail.com',
      phone: '+241 06 12 34 56',
      accountType: null,
      onboardingCompleted: false,
      activeCompanyId: null,
    };

    const merged = mergeEmailsIntoProfile(baseProfile, sanitized, 'google-user@gmail.com');
    assert.equal(merged.personalEmail, 'jean.dupont@gmail.com');
    assert.equal(merged.companyEmail, 'contact@nesty.ga');
    assert.equal(merged.email, 'jean.dupont@gmail.com');
    assert.equal(resolvePostAuthDestination(merged), '/');

    // Utilisateur ayant établi un compte Entreprise -> redirection directe /company
    assert.equal(
      resolvePostAuthDestination({
        ...merged,
        accountType: 'company',
        onboardingCompleted: true,
        activeCompanyId: 'comp_nesty',
      }),
      '/company',
    );

    // Utilisateur ayant établi un compte Personne physique -> redirection directe /client
    assert.equal(
      resolvePostAuthDestination({
        ...merged,
        accountType: 'client',
        onboardingCompleted: true,
      }),
      '/client',
    );

    // Parité blueprint & firestore.rules pour les champs dual-email et onboarding
    const blueprintRaw = fs.readFileSync(path.resolve('firebase-blueprint.json'), 'utf-8');
    const rulesRaw = fs.readFileSync(path.resolve('firestore.rules'), 'utf-8');
    for (const field of ['personalEmail', 'companyEmail', 'accountType', 'onboardingCompleted', 'activeCompanyId']) {
      assert.ok(blueprintRaw.includes(`"${field}"`), `Blueprint doit contenir ${field}`);
      assert.ok(rulesRaw.includes(`'${field}'`), `firestore.rules doit contenir ${field}`);
    }

    // Flux conditionnel 4 étapes : Étape 1 (Splash) -> Étape 2 (Bienvenue) -> Étape 4 (Connexion) ou Étape 3 (Choix Inscription)
    const homeSource = fs.readFileSync(path.resolve('src/pages/HomePage.tsx'), 'utf-8');
    const firebaseSource = fs.readFileSync(path.resolve('src/lib/firebase.ts'), 'utf-8');
    assert.ok(homeSource.includes("initialStep = 'splash'"), 'HomePage doit démarrer sur l’écran 1 (splash)');
    assert.ok(!homeSource.includes('<Layout'), 'L’écran de connexion/choix doit être présenté seul sans Layout public');
    assert.ok(!homeSource.includes('Vos adresses e-mail enregistrées'), 'L’écran de choix doit être présenté seul sans carte e-mail au-dessus');
    assert.ok(homeSource.includes('data-testid="onboarding-step-1"'), 'HomePage doit rendre l’étape 1 (Splash RDV PRO)');
    assert.ok(homeSource.includes('data-testid="onboarding-step-2"'), 'HomePage doit rendre l’étape 2 (Bienvenue)');
    assert.ok(homeSource.includes('data-testid="onboarding-step-3"'), 'HomePage doit rendre l’étape 3 (Choix Entreprise / Personne physique)');
    assert.ok(homeSource.includes('data-testid="onboarding-step-4"'), 'HomePage doit rendre l’étape 4 (Connexion)');
    assert.ok(homeSource.includes('savePendingRegistrationDraft'), 'Étape 3 doit sauvegarder le brouillon pré-auth avant création du compte');
    assert.ok(!homeSource.includes('input-onboarding-company-personal-email'), 'Étape 3 Entreprise ne doit plus afficher E-mail personnel (optionnel)');
    assert.ok(!homeSource.includes('input-login-email') && !homeSource.includes('input-login-password'), 'Étape 4 Connexion ne doit plus afficher les champs e-mail/mot de passe');
    assert.ok(
      homeSource.includes('data-testid="button-facebook-signin"') &&
        (homeSource.includes('Se connecter avec Facebook') ||
          (homeSource.includes("t('login.facebook')") &&
            translate('fr', 'login.facebook') === 'Se connecter avec Facebook')),
      'Étape 4 Connexion doit proposer Se connecter avec Facebook',
    );
    assert.ok(
      homeSource.includes('data-testid="button-google-signin"') &&
        (homeSource.includes('Se connecter avec Google') ||
          (homeSource.includes("t('login.google')") &&
            translate('fr', 'login.google') === 'Se connecter avec Google')),
      'Étape 4 Connexion doit proposer Se connecter avec Google',
    );
    assert.ok(firebaseSource.includes('FacebookAuthProvider') && firebaseSource.includes('facebookProvider'), 'firebase.ts doit configurer FacebookAuthProvider');
    assert.ok(!/lorem ipsum/i.test(homeSource), 'HomePage ne doit contenir aucun texte Lorem ipsum');

    // Accueil entreprise nettoyé & déconnexion dans Paramètres & pas d'auto-seed démo
    const authCtxSource = fs.readFileSync(path.resolve('src/context/AuthContext.tsx'), 'utf-8');
    assert.ok(authCtxSource.includes('signInWithFacebook'), 'AuthContext doit implémenter signInWithFacebook');
    assert.ok(!authCtxSource.includes('seedInitialFirestoreIfEmpty('), 'AuthContext ne doit plus créer de comptes/entreprises démo automatiquement');

    const layoutSource = fs.readFileSync(path.resolve('src/components/Layout.tsx'), 'utf-8');
    assert.ok(!layoutSource.includes('Système d’information'), 'Layout ne doit plus afficher Système d’information');
    assert.ok(!layoutSource.includes('Secrétaire IA Gemini'), 'Layout ne doit plus afficher Secrétaire IA Gemini');
    assert.ok(!layoutSource.includes('Basculer en Espace Client'), 'Layout ne doit plus permettre de basculer sans déconnexion');

    const dashboardSource = fs.readFileSync(path.resolve('src/pages/CompanyDashboardPage.tsx'), 'utf-8');
    assert.ok(!dashboardSource.includes('Secrétaire IA Gemini'), 'CompanyDashboardPage ne doit plus afficher Secrétaire IA Gemini');
    assert.ok(!dashboardSource.includes('Nouvel établissement'), 'CompanyDashboardPage ne doit plus afficher Nouvel établissement');
    assert.ok(!dashboardSource.includes('Choisir l’établissement'), 'CompanyDashboardPage ne doit plus afficher le sélecteur d’entreprise');

    const settingsSource = fs.readFileSync(path.resolve('src/pages/CompanySettingsPage.tsx'), 'utf-8');
    assert.ok(settingsSource.includes('data-testid="button-settings-logout"'), 'CompanySettingsPage doit contenir la fonction Se déconnecter');
    assert.ok(settingsSource.includes('data-testid="button-delete-own-account"'), 'CompanySettingsPage doit contenir la suppression définitive du compte');
    assert.ok(
      settingsSource.includes('Supprimer le compte définitivement') ||
        (settingsSource.includes("t('settings.deleteAccount')") &&
          translate('fr', 'settings.deleteAccount') === 'Supprimer le compte définitivement'),
      'CompanySettingsPage doit proposer la suppression définitive du compte',
    );
    assert.ok(!settingsSource.includes('button-purge-all-accounts') && !settingsSource.includes('Supprimer tous les comptes'), 'CompanySettingsPage ne doit contenir que 2 options (Se déconnecter ou Supprimer définitivement)');

    const clientProfileSource = fs.readFileSync(path.resolve('src/pages/ClientProfilePage.tsx'), 'utf-8');
    assert.ok(!clientProfileSource.includes('Supprimer tous les comptes'), 'ClientProfilePage ne doit contenir que 2 options (Se déconnecter ou Supprimer définitivement)');
    assert.ok(authCtxSource.includes('deleteUser('), 'AuthContext.deleteMyAccount doit supprimer définitivement l’utilisateur dans Firebase Auth');
  });

  await runTest('Machine à états 4 étapes (Si/Alors), validation mot de passe & erreurs Firebase Auth', () => {
    // Étape 1 -> Étape 2 (auto_advance ou clic)
    assert.equal(resolveOnboardingTransition('splash', 'auto_advance'), 'welcome');
    assert.equal(resolveOnboardingTransition('splash', 'continue'), 'welcome');

    // Si Se connecter (étape 2), alors Connexion (étape 4)
    assert.equal(resolveOnboardingTransition('welcome', 'choose_login'), 'login');
    // Si S'inscrire (étape 2), alors Création de compte (étape 3)
    assert.equal(resolveOnboardingTransition('welcome', 'choose_register'), 'register_choice');

    // Retours flèche arrière (←)
    assert.equal(resolveOnboardingTransition('welcome', 'back'), 'splash');
    assert.equal(resolveOnboardingTransition('login', 'back'), 'welcome');
    assert.equal(resolveOnboardingTransition('register_choice', 'back'), 'welcome');
    assert.equal(resolveOnboardingTransition('login', 'choose_register'), 'register_choice');
    assert.equal(resolveOnboardingTransition('register_choice', 'choose_login'), 'login');

    // Validation force du mot de passe
    assert.ok(validatePasswordStrength('') !== null);
    assert.ok(validatePasswordStrength('12345') !== null);
    assert.equal(validatePasswordStrength('MonMotDePasse2026'), null);

    // Formatage erreurs Firebase Auth (dont guide d'activation E-mail/Mot de passe et Facebook)
    const opNotAllowed = formatFirebaseAuthError({ code: 'auth/operation-not-allowed' });
    assert.equal(opNotAllowed.needsEmailProviderSetup, true);
    assert.equal(opNotAllowed.needsFacebookProviderSetup, false);
    assert.ok(opNotAllowed.message.includes('Sign-in method'));

    const fbNotAllowed = formatFirebaseAuthError({ code: 'auth/operation-not-allowed' }, 'facebook');
    assert.equal(fbNotAllowed.needsFacebookProviderSetup, true);
    assert.equal(fbNotAllowed.needsEmailProviderSetup, false);
    assert.ok(fbNotAllowed.message.includes('Facebook'));

    const invalidCred = formatFirebaseAuthError({ code: 'auth/invalid-credential' });
    assert.equal(invalidCred.needsEmailProviderSetup, false);
    assert.ok(invalidCred.message.toLowerCase().includes('incorrect'));

    const alreadyInUse = formatFirebaseAuthError({ code: 'auth/email-already-in-use' });
    assert.equal(alreadyInUse.needsEmailProviderSetup, false);
    assert.ok(alreadyInUse.message.toLowerCase().includes('existe déjà'));

    const weakPwd = formatFirebaseAuthError({ code: 'auth/weak-password' });
    assert.equal(weakPwd.needsEmailProviderSetup, false);
    assert.ok(weakPwd.message.includes('6 caractères'));

    const closedPopup = formatFirebaseAuthError({ code: 'auth/popup-closed-by-user' });
    assert.equal(closedPopup.needsEmailProviderSetup, false);
    assert.ok(closedPopup.message.toLowerCase().includes('google'));

    const closedFbPopup = formatFirebaseAuthError({ code: 'auth/popup-closed-by-user' }, 'facebook');
    assert.equal(closedFbPopup.needsFacebookProviderSetup, false);
    assert.ok(closedFbPopup.message.toLowerCase().includes('facebook'));

    // Les helpers de brouillon pré-auth fonctionnent proprement en environnement Node sans window
    savePendingRegistrationDraft({
      kind: 'client',
      data: {
        displayName: 'Test Client',
        personalEmail: 'test@rdvpro.fr',
        phone: '+241 06 00 00 00',
        country: 'Gabon',
        city: 'Libreville',
        profession: 'Particulier',
        photoUrl: null,
      },
    });
    assert.equal(loadPendingRegistrationDraft(), null);
    clearPendingRegistrationDraft();
  });

  await runTest('Audit global de la palette Lime-Mint / Sauge / Anthracite, typographie 07 (Roboto Slab + Open Sans), icônes line-art & design IA sur RDV Pro', () => {
    const cssSource = fs.readFileSync(path.resolve('src/index.css'), 'utf-8');
    const htmlSource = fs.readFileSync(path.resolve('index.html'), 'utf-8');
    assert.ok(cssSource.includes('--color-primary: #a3eb58'), 'src/index.css doit définir --color-primary: #a3eb58');
    assert.ok(cssSource.includes('--color-background: #f3f7f2'), 'src/index.css doit définir --color-background: #f3f7f2');
    assert.ok(cssSource.includes('"Roboto Slab"') && cssSource.includes('"Open Sans"'), 'src/index.css doit appliquer Roboto Slab + Open Sans (Combinaison 07)');
    assert.ok(htmlSource.includes('Roboto+Slab') && htmlSource.includes('Open+Sans'), 'index.html doit charger Google Fonts Roboto Slab et Open Sans');
    assert.ok(cssSource.includes('stroke-linecap: round') && cssSource.includes('.line-icon-badge'), 'src/index.css doit uniformiser les icônes line-art et les pastilles circulaires');

    const aiAssistantSource = fs.readFileSync(path.resolve('src/pages/ClientAssistantPage.tsx'), 'utf-8');
    assert.ok(
      aiAssistantSource.includes('RdvProAiBotOrb'),
      'ClientAssistantPage.tsx doit afficher le compagnon IA RdvProAiBotOrb',
    );

    const appSource = fs.readFileSync(path.resolve('src/App.tsx'), 'utf-8');
    assert.ok(appSource.includes('initialStep="splash"'), 'Route "/" doit lancer l’onboarding à l’étape 1 (splash)');
    assert.ok(appSource.includes('initialStep="login"'), 'Route "/login" doit ouvrir directement l’étape 4 (login)');

    const legacyPalettePattern =
      /#(1b3554|105b78|154275|123d6f|2f80ed|3b6e9c|e07a2f|c96218|e39b4f|2a5c6a|367a69|27a85f|52CF86|3CC778|46C97D|2EB366|1B7A44|ECF9F1|F5FAF7)\b|\b(sky|blue|emerald)-\d{2,3}\b/i;

    const srcRoot = path.resolve('src');
    const collectedFiles: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walk(full);
        } else if (/\.(ts|tsx|css)$/.test(entry.name)) {
          collectedFiles.push(full);
        }
      }
    };
    walk(srcRoot);

    assert.ok(collectedFiles.length >= 20, 'Audit doit analyser les fichiers source sous src/');
    for (const filePath of collectedFiles) {
      const content = fs.readFileSync(filePath, 'utf-8');
      const match = content.match(legacyPalettePattern);
      assert.equal(
        match,
        null,
        `Couleur historique (${match?.[0]}) trouvée dans ${path.relative(process.cwd(), filePath)} — toute l’app doit utiliser la palette de référence`,
      );
    }
  });

  await runTest('Photos utilisateur & logos entreprise (validation, taille & parité Firestore)', () => {
    const validJpegDataUrl = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/';
    const validPngDataUrl = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    const validHttpsUrl = 'https://lh3.googleusercontent.com/a/ACg8ocKtest=s96-c';

    assert.equal(isValidAvatarImageUrl(validJpegDataUrl), true);
    assert.equal(isValidAvatarImageUrl(validPngDataUrl), true);
    assert.equal(isValidAvatarImageUrl(validHttpsUrl), true);

    assert.equal(isValidAvatarImageUrl(''), false);
    assert.equal(isValidAvatarImageUrl('http://insecure.example.com/logo.png'), false);
    assert.equal(isValidAvatarImageUrl('data:image/svg+xml;base64,PHN2Zz4='), false);
    assert.equal(isValidAvatarImageUrl('javascript:alert(1)'), false);

    const oversized = `data:image/jpeg;base64,${'A'.repeat(MAX_IMAGE_DATA_URL_LENGTH)}`;
    assert.equal(isValidAvatarImageUrl(oversized), false);
    assert.equal(sanitizeAvatarImageUrl(oversized), null);
    assert.equal(sanitizeAvatarImageUrl(`  ${validJpegDataUrl}  `), validJpegDataUrl);

    const blueprintRaw = fs.readFileSync(path.resolve('firebase-blueprint.json'), 'utf-8');
    const rulesRaw = fs.readFileSync(path.resolve('firestore.rules'), 'utf-8');
    for (const field of ['logoUrl', 'photoUrl', 'clientPhotoUrl', 'senderPhotoUrl']) {
      assert.ok(blueprintRaw.includes(`"${field}"`), `Blueprint doit contenir ${field}`);
      assert.ok(rulesRaw.includes(`'${field}'`), `firestore.rules doit contenir ${field}`);
    }
    assert.ok(rulesRaw.includes('function isValidImageUrl(val)'), 'firestore.rules doit valider les URLs/data URLs d’image');
  });

  await runTest('IA Client placée avant Mon profil, messagerie agrandie & suppression des explications IA inutiles', () => {
    const layoutSource = fs.readFileSync(path.resolve('src/components/Layout.tsx'), 'utf-8');
    const idxAssistant = layoutSource.indexOf("href: '/client/assistant'");
    const idxProfile = layoutSource.indexOf("href: '/client/profile'");
    assert.ok(idxAssistant !== -1, "Layout.tsx doit contenir '/client/assistant'");
    assert.ok(idxProfile !== -1, "Layout.tsx doit contenir '/client/profile'");
    assert.ok(
      idxAssistant < idxProfile,
      "Layout.tsx doit placer l’Assistant IA ('/client/assistant') devant Mon profil ('/client/profile')",
    );

    const messagesSource = fs.readFileSync(path.resolve('src/pages/MessagesPage.tsx'), 'utf-8');
    assert.ok(
      messagesSource.includes('max-w-[1380px]') && messagesSource.includes('100dvh'),
      'MessagesPage.tsx doit proposer un espace messagerie agrandi sur la hauteur viewport',
    );
    assert.ok(
      messagesSource.includes('threadSearch'),
      'MessagesPage.tsx doit inclure un filtre de recherche dans les conversations',
    );

    const assistantSource = fs.readFileSync(
      path.resolve('src/pages/ClientAssistantPage.tsx'),
      'utf-8',
    );
    assert.ok(
      assistantSource.includes('RdvProAiBotOrb'),
      'ClientAssistantPage.tsx doit conserver le compagnon visuel RdvProAiBotOrb',
    );
    assert.equal(
      assistantSource.includes('showTipsBanner'),
      false,
      'ClientAssistantPage.tsx ne doit plus afficher la bannière de conseils superflue',
    );
    assert.equal(
      assistantSource.includes('appUsageTip'),
      false,
      'ClientAssistantPage.tsx ne doit plus afficher le bloc appUsageTip inutile',
    );
    assert.equal(
      assistantSource.includes("id: 'welcome'"),
      false,
      'ClientAssistantPage.tsx ne doit plus démarrer avec une bulle de bienvenue bavarde',
    );
    assert.equal(
      assistantSource.includes('companies.slice('),
      false,
      'ClientAssistantPage.tsx ne doit pas contenir de limite companies.slice(',
    );
    assert.ok(
      assistantSource.includes('transcribeAudioAi') &&
        assistantSource.includes('synthesizeSpeechAi') &&
        assistantSource.includes('button-ai-voice-mode') &&
        assistantSource.includes('button-ai-voice-record') &&
        assistantSource.includes('button-ai-play-audio'),
      'ClientAssistantPage.tsx doit intégrer la communication audio (enregistrement micro + synthèse vocale)',
    );
    assert.equal(
      assistantSource.includes('<span className="hidden md:inline">Planifier</span>'),
      false,
      'ClientAssistantPage.tsx ne doit plus afficher le bouton calendrier en haut à droite',
    );

    const clientHomeSource = fs.readFileSync(path.resolve('src/pages/ClientHomePage.tsx'), 'utf-8');
    assert.equal(
      clientHomeSource.includes('Orientation rapide par IA'),
      false,
      'ClientHomePage.tsx ne doit plus afficher Orientation rapide par IA',
    );
    assert.equal(
      clientHomeSource.includes('Annuaire des structures'),
      false,
      'ClientHomePage.tsx ne doit plus afficher Annuaire des structures',
    );
    assert.equal(
      clientHomeSource.includes('Mes rendez-vous'),
      false,
      'ClientHomePage.tsx ne doit plus afficher le bloc Mes rendez-vous',
    );

    const clientProfileSource = fs.readFileSync(
      path.resolve('src/pages/ClientProfilePage.tsx'),
      'utf-8',
    );
    assert.equal(
      clientProfileSource.includes('Profile Bento Summary Banner'),
      false,
      'ClientProfilePage.tsx ne doit plus afficher la bannière résumé en haut',
    );
    assert.equal(
      clientProfileSource.includes('Mes demandes'),
      false,
      'ClientProfilePage.tsx ne doit plus afficher la carte Mes demandes',
    );

    const companyDashSource = fs.readFileSync(
      path.resolve('src/pages/CompanyDashboardPage.tsx'),
      'utf-8',
    );
    assert.ok(
      companyDashSource.includes('grid grid-cols-3 gap-2'),
      'CompanyDashboardPage.tsx doit aligner les 3 KPIs horizontalement sur une seule ligne compacte',
    );
    assert.equal(
      companyDashSource.includes('Gestion des Plages Horaires'),
      false,
      'CompanyDashboardPage.tsx ne doit plus afficher Gestion des Plages Horaires',
    );
    assert.equal(
      companyDashSource.includes('AvailabilityAnalyzerCard'),
      false,
      'CompanyDashboardPage.tsx ne doit plus afficher Analyseur IA de Disponibilités',
    );
    assert.equal(
      companyDashSource.includes('Votre Établissement'),
      false,
      'CompanyDashboardPage.tsx ne doit plus afficher la carte Votre Établissement',
    );

    const homeSource = fs.readFileSync(path.resolve('src/pages/HomePage.tsx'), 'utf-8');
    assert.equal(
      homeSource.includes('button-splash-continue'),
      false,
      'HomePage.tsx ne doit plus afficher le bouton Continuer sur l’écran d’entrée',
    );
    assert.ok(
      homeSource.includes('AppCompanyBuildingIcon') &&
        homeSource.includes('AppUserSettingsIcon') &&
        homeSource.includes('AppEnvelopeIcon'),
      'HomePage.tsx doit utiliser les nouvelles icônes personnalisées',
    );

    const appIconsSource = fs.readFileSync(path.resolve('src/components/AppIcons.tsx'), 'utf-8');
    for (const iconName of [
      'AppHomeHeartIcon',
      'AppCalendarIcon',
      'AppEnvelopeIcon',
      'AppCompanyBuildingIcon',
      'AppUserSettingsIcon',
      'AppFinancialPlanningIcon',
    ]) {
      assert.ok(
        appIconsSource.includes(`export function ${iconName}`),
        `AppIcons.tsx doit exporter ${iconName}`,
      );
    }
    assert.ok(
      appIconsSource.includes('--icon-accent') && appIconsSource.includes('#2f6f1d'),
      'AppIcons.tsx doit appliquer le design bicolore aux couleurs de l’application (--icon-accent)',
    );

    assert.ok(
      layoutSource.includes('AppHomeHeartIcon') &&
        layoutSource.includes('AppCalendarIcon') &&
        layoutSource.includes('AppEnvelopeIcon') &&
        layoutSource.includes('AppFinancialPlanningIcon') &&
        layoutSource.includes('AppUserSettingsIcon') &&
        !layoutSource.includes('BarChart3') &&
        layoutSource.includes('[--icon-accent:#a3eb58]'),
      'Layout.tsx doit utiliser les 5 icônes personnalisées bicolores dont AppFinancialPlanningIcon',
    );

    const avatarSource = fs.readFileSync(path.resolve('src/components/AvatarMedia.tsx'), 'utf-8');
    assert.ok(
      avatarSource.includes('AppCompanyBuildingIcon') &&
        avatarSource.includes('AppUserSettingsIcon'),
      'AvatarMedia.tsx doit utiliser AppCompanyBuildingIcon et AppUserSettingsIcon',
    );

    assert.ok(
      messagesSource.includes('AppEnvelopeIcon'),
      'MessagesPage.tsx doit utiliser AppEnvelopeIcon',
    );
  });

  await runTest('API Audio IA : validation STT (/api/ai/transcribe-audio) & synthèse vocale TTS (/api/ai/text-to-speech)', async () => {
    const emptyStt = await fetch(`${BASE_URL}/api/ai/transcribe-audio`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ audioBase64: '', mimeType: 'audio/webm' }),
    });
    assert.equal(emptyStt.status, 400, 'STT doit refuser un enregistrement vide (400)');

    const badMimeStt = await fetch(`${BASE_URL}/api/ai/transcribe-audio`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        audioBase64: 'A'.repeat(64),
        mimeType: 'text/plain',
      }),
    });
    assert.equal(badMimeStt.status, 400, 'STT doit refuser un MIME type non-audio (400)');

    const emptyTts = await fetch(`${BASE_URL}/api/ai/text-to-speech`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: ' ', voiceName: 'Kore' }),
    });
    assert.equal(emptyTts.status, 400, 'TTS doit refuser un texte vide (400)');

    const liveTts = await fetch(`${BASE_URL}/api/ai/text-to-speech`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: 'Bonjour, votre rendez-vous est confirmé.',
        voiceName: 'Kore',
      }),
    });
    if (liveTts.status === 503) {
      // GEMINI_API_KEY absente dans l'environnement local sans secret : validation déjà couverte
      const errBody = (await liveTts.json()) as { error?: string };
      assert.ok(errBody.error?.includes('GEMINI_API_KEY'));
    } else {
      assert.equal(liveTts.status, 200, 'TTS doit répondre 200 avec GEMINI_API_KEY active');
      const ttsData = (await liveTts.json()) as {
        audioBase64: string;
        mimeType: string;
        voiceName: string;
      };
      assert.ok(ttsData.audioBase64 && ttsData.audioBase64.length > 100);
      assert.ok(ttsData.mimeType.startsWith('audio/'));
      assert.equal(ttsData.voiceName, 'Kore');
      assert.equal(
        Buffer.from(ttsData.audioBase64, 'base64').toString('ascii', 0, 4),
        'RIFF',
        'TTS doit retourner un fichier WAV valide (entête RIFF)',
      );

      const liveStt = await fetch(`${BASE_URL}/api/ai/transcribe-audio`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64: ttsData.audioBase64,
          mimeType: ttsData.mimeType,
        }),
      });
      assert.equal(liveStt.status, 200, 'STT doit transcrire l’audio WAV généré (200)');
      const sttData = (await liveStt.json()) as { text?: string };
      assert.ok(
        sttData.text && sttData.text.toLowerCase().includes('rendez'),
        `STT doit reconnaître le texte français transcrit (reçu: "${sttData.text}")`,
      );
    }
  });

  await runTest('Plages horaires libres dynamiques (08:00–18:30 par pas de durée configuré)', () => {
    assert.equal(DEFAULT_OPENING_TIME, '08:00');
    assert.equal(DEFAULT_CLOSING_TIME, '18:30');
    assert.equal(DEFAULT_SLOT_DURATION_MINUTES, 30);

    const defaultGrid = buildTimeSlotsGrid(DEFAULT_OPENING_TIME, DEFAULT_CLOSING_TIME, 30);
    assert.equal(defaultGrid.length, 22);
    assert.equal(defaultGrid[0], '08:00');
    assert.equal(defaultGrid[1], '08:30');
    assert.equal(defaultGrid[defaultGrid.length - 1], '18:30');

    const customGrid = buildTimeSlotsGrid('09:00', '12:00', 45);
    assert.deepEqual(customGrid, ['09:00', '09:45', '10:30', '11:15', '12:00']);

    const apt45: Appointment = {
      id: 'apt_slot_45',
      companyId: 'comp_1',
      companyOwnerId: 'owner_1',
      companyName: 'Cabinet Test',
      clientUid: 'cli_1',
      clientName: 'Evlan Boulingui',
      clientEmail: 'evlan@example.com',
      clientPhone: '+241 06 00 00 00',
      clientProfession: 'Particulier',
      serviceId: 'srv_1',
      serviceName: 'Rendez-vous conseil',
      staffId: null,
      staffName: null,
      estimatedDurationMinutes: 45,
      priceAmount: null,
      requestedDate: '2026-11-29',
      requestedTime: '10:00',
      proposedDate: null,
      proposedTime: null,
      reason: 'Conseil',
      status: 'confirmed',
      urgency: 'normal',
      aiSummary: null,
      aiConfidence: null,
      aiReason: null,
      suggestedReply: null,
    };

    const row1000 = getAppointmentsForCalendarRow('10:00', 30, [apt45], 30);
    assert.equal(row1000.startingHere.length, 1);
    assert.equal(row1000.continuingHere.length, 0);

    const row1030 = getAppointmentsForCalendarRow('10:30', 30, [apt45], 30);
    assert.equal(row1030.startingHere.length, 0);
    assert.equal(row1030.continuingHere.length, 1);
    assert.equal(row1030.continuingHere[0].endTime, '10:45');

    const row1100 = getAppointmentsForCalendarRow('11:00', 30, [apt45], 30);
    assert.equal(row1100.startingHere.length, 0);
    assert.equal(row1100.continuingHere.length, 0);

    const apt30: Appointment = { ...apt45, id: 'apt_slot_30', estimatedDurationMinutes: 30 };
    const row1030After30 = getAppointmentsForCalendarRow('10:30', 30, [apt30], 30);
    assert.equal(row1030After30.startingHere.length, 0);
    assert.equal(row1030After30.continuingHere.length, 0);

    assert.equal(isLegacyDefaultSeedSlot({ id: 'slot_123', label: 'Matinée ouverte' }), true);
    assert.equal(isLegacyDefaultSeedSlot({ id: 'slot_456', label: 'Après-midi disponible' }), true);
    assert.equal(isLegacyDefaultSeedSlot({ id: 'slot_789', label: 'Pause déjeuner' }), false);

    assert.equal(isBlockedSlotLabel('Indisponible · Pause'), true);
    assert.equal(isBlockedSlotLabel('Matinée ouverte'), false);

    const calendarSource = fs.readFileSync(path.resolve('src/pages/CompanyCalendarPage.tsx'), 'utf-8');
    assert.ok(
      calendarSource.includes('buildDailyTimeSlotsGrid') || calendarSource.includes('buildTimeSlotsGrid'),
      'CompanyCalendarPage.tsx doit utiliser buildDailyTimeSlotsGrid / buildTimeSlotsGrid',
    );
    assert.equal(calendarSource.includes('const HOURS ='), false, 'CompanyCalendarPage.tsx ne doit plus coder en dur une liste HOURS fixe');

    const settingsSource = fs.readFileSync(path.resolve('src/pages/CompanySettingsPage.tsx'), 'utf-8');
    assert.ok(settingsSource.includes("close: '18:30'") && settingsSource.includes("duration: '30'"), 'CompanySettingsPage.tsx doit utiliser 18:30 et 30 min par défaut');
  });

  await runTest('Enregistrement automatique des tâches acceptées dans les créneaux horaires convenus', () => {
    const confirmedApt: Appointment = {
      id: 'apt_acc_1',
      companyId: 'comp_1',
      companyOwnerId: 'owner_1',
      companyName: 'Cabinet Test',
      clientUid: 'cli_1',
      clientName: 'Evlan Boulingui',
      clientEmail: 'evlan@example.com',
      clientPhone: '+241 06 00 00 00',
      clientProfession: 'Particulier',
      serviceId: 'srv_1',
      serviceName: 'Rendez-vous conseil & accompagnement',
      staffId: null,
      staffName: null,
      estimatedDurationMinutes: 30,
      priceAmount: 25000,
      requestedDate: '2026-11-30',
      requestedTime: '09:30',
      proposedDate: null,
      proposedTime: null,
      reason: 'Farine',
      status: 'confirmed',
      urgency: 'normal',
      aiSummary: null,
      aiConfidence: null,
      aiReason: null,
      suggestedReply: null,
    };

    const slotPayload = buildAppointmentSlotPayload(confirmedApt, 30);
    assert.equal(slotPayload.slotId, buildAppointmentSlotId('apt_acc_1'));
    assert.equal(isAppointmentSlotId(slotPayload.slotId), true);
    assert.equal(slotPayload.date, '2026-11-30');
    assert.equal(slotPayload.startTime, '09:30');
    assert.equal(slotPayload.endTime, '10:00');
    assert.ok(isBlockedSlotLabel(slotPayload.label), 'Un créneau réservé par RDV doit bloquer la plage horaire côté client');

    // Si une proposition d'horaire a été convenue, c'est elle qui fait foi
    const rescheduledPayload = buildAppointmentSlotPayload({
      ...confirmedApt,
      proposedDate: '2026-12-01',
      proposedTime: '14:00',
      estimatedDurationMinutes: 45,
    });
    assert.equal(rescheduledPayload.date, '2026-12-01');
    assert.equal(rescheduledPayload.startTime, '14:00');
    assert.equal(rescheduledPayload.endTime, '14:45');

    // Détection de synchronisation (création si absent, mise à jour si horaire changé, suppression si annulé)
    const missingSync = findMissingOrOutdatedAppointmentSlots([confirmedApt], [], 30);
    assert.equal(missingSync.toUpsert.length, 1);
    assert.equal(missingSync.toUpsert[0].exists, false);

    const existingSlot: TimeSlot = {
      id: slotPayload.slotId,
      companyId: 'comp_1',
      ownerId: 'owner_1',
      date: slotPayload.date,
      startTime: slotPayload.startTime,
      endTime: slotPayload.endTime,
      label: slotPayload.label,
      active: true,
    };
    const noOpSync = findMissingOrOutdatedAppointmentSlots([confirmedApt], [existingSlot], 30);
    assert.equal(noOpSync.toUpsert.length, 0);
    assert.equal(noOpSync.toRemoveSlotIds.length, 0);

    const cancelSync = findMissingOrOutdatedAppointmentSlots(
      [{ ...confirmedApt, status: 'cancelled' }],
      [existingSlot],
      30,
    );
    assert.deepEqual(cancelSync.toRemoveSlotIds, [slotPayload.slotId]);

    // Comptage des plages libres restantes après 1 RDV accepté (22 - 1 = 21)
    assert.equal(
      countFreeSlotsForDate({
        openingTime: '08:00',
        closingTime: '18:30',
        averageDuration: 30,
        dayAppointments: [confirmedApt],
        daySlots: [existingSlot],
      }),
      21,
    );

    // Détection des rendez-vous hors plage d'ouverture standard
    const grid = buildTimeSlotsGrid('08:00', '18:30', 30);
    const outOfRange = getOutOfRangeAppointments(grid, 30, [
      confirmedApt,
      { ...confirmedApt, id: 'apt_early', requestedTime: '07:00' },
    ]);
    assert.equal(outOfRange.length, 1);
    assert.equal(outOfRange[0].id, 'apt_early');

    // L'entreprise peut modifier un créneau déjà confirmé, le client non
    assert.equal(canTransitionAppointmentStatus('confirmed', 'confirmed', 'company'), true);
    assert.equal(canTransitionAppointmentStatus('confirmed', 'confirmed', 'client'), false);

    const storeSource = fs.readFileSync(path.resolve('src/lib/firestoreStore.ts'), 'utf-8');
    assert.ok(storeSource.includes('syncCompanyAcceptedSlots') && storeSource.includes('buildAppointmentSlotId'));
  });

  await runTest('Aucun créneau horaire sur les jours exclus des jours de travail (openingDays)', () => {
    const workDays = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'];

    assert.equal(getWeekdayNameFromIso('2026-11-29'), 'Dimanche');
    assert.equal(getWeekdayNameFromIso('2026-11-30'), 'Lundi');
    assert.equal(getWeekdayNameFromIso('2026-12-05'), 'Samedi');

    assert.equal(isWorkingDay('2026-11-29', workDays), false);
    assert.equal(isWorkingDay('2026-12-05', workDays), false);
    assert.equal(isWorkingDay('2026-11-30', workDays), true);
    assert.equal(isWorkingDay('2026-11-29', []), false);

    assert.deepEqual(
      buildDailyTimeSlotsGrid({
        dateIso: '2026-11-29',
        openingDays: workDays,
        openingTime: '08:00',
        closingTime: '18:30',
        durationMinutes: 30,
      }),
      [],
    );
    const mondayGrid = buildDailyTimeSlotsGrid({
      dateIso: '2026-11-30',
      openingDays: workDays,
      openingTime: '08:00',
      closingTime: '18:30',
      durationMinutes: 30,
    });
    assert.equal(mondayGrid.length, 22);
    assert.equal(mondayGrid[0], '08:00');
    assert.equal(mondayGrid[mondayGrid.length - 1], '18:30');

    assert.equal(findNextWorkingDateIso('2026-11-28', workDays), '2026-11-30');

    assert.equal(
      countFreeSlotsForDate({
        dateIso: '2026-11-29',
        openingDays: workDays,
        openingTime: '08:00',
        closingTime: '18:30',
        averageDuration: 30,
        dayAppointments: [],
        daySlots: [],
      }),
      0,
    );

    const closedSnapshot = computeAvailabilitySnapshot({
      company: {
        openingTime: '08:00',
        closingTime: '18:30',
        averageDuration: 30,
        openingDays: workDays,
      },
      appointments: [],
      staff: [],
      slots: [],
      services: [],
      targetDate: '2026-11-29',
    });
    assert.equal(closedSnapshot.candidateWindows.length, 0);

    const calendarSource = fs.readFileSync(path.resolve('src/pages/CompanyCalendarPage.tsx'), 'utf-8');
    assert.ok(calendarSource.includes('buildDailyTimeSlotsGrid'));
    assert.ok(calendarSource.includes('isWorkingDay'));
    assert.ok(calendarSource.includes('calendar-non-working-day'));

    const clientHomeSource = fs.readFileSync(path.resolve('src/pages/ClientHomePage.tsx'), 'utf-8');
    assert.ok(clientHomeSource.includes('buildDailyTimeSlotsGrid'));
    assert.ok(clientHomeSource.includes('isWorkingDay'));

    const dashboardSource = fs.readFileSync(path.resolve('src/pages/CompanyDashboardPage.tsx'), 'utf-8');
    assert.ok(dashboardSource.includes('openingDays: activeCompany.openingDays'));

    const assistantSource = fs.readFileSync(path.resolve('src/pages/ClientAssistantPage.tsx'), 'utf-8');
    assert.ok(assistantSource.includes('isWorkingDay'));
  });

  await runTest('Modification libre des jours de travail en temps réel & RDV acceptés dans les créneaux calendrier', () => {
    assert.deepEqual(
      normalizeOpeningDays(['Vendredi', 'lundi', 'Lundi', 'Samedi', 'Invalide']),
      ['Lundi', 'Vendredi', 'Samedi'],
    );
    assert.deepEqual(
      toggleWorkingDayInList(['Lundi', 'Mardi'], 'Samedi'),
      ['Lundi', 'Mardi', 'Samedi'],
    );
    assert.deepEqual(
      toggleWorkingDayInList(['Lundi', 'Mardi'], 'Lundi'),
      ['Mardi'],
    );
    assert.deepEqual(
      toggleWorkingDayInList(['Lundi'], 'Lundi'),
      [],
    );

    const calendarSource = fs.readFileSync(path.resolve('src/pages/CompanyCalendarPage.tsx'), 'utf-8');
    assert.ok(calendarSource.includes('calendar-workdays-editor'));
    assert.ok(calendarSource.includes('button-toggle-workdays-editor'));
    assert.ok(calendarSource.includes('workday-chip-'));
    assert.ok(calendarSource.includes('updateCompanyScheduleConfig'));
    assert.ok(calendarSource.includes('minmax(0,1fr)'));
    assert.ok(calendarSource.includes('button-calendar-accept-'));

    const settingsSource = fs.readFileSync(path.resolve('src/pages/CompanySettingsPage.tsx'), 'utf-8');
    assert.ok(settingsSource.includes('updateCompanyScheduleConfig'));

    const rulesSource = fs.readFileSync(path.resolve('firestore.rules'), 'utf-8');
    assert.ok(rulesSource.includes('data.openingDays.size() >= 0'));
  });

  await runTest('Rendez-vous simultanés à la même heure avec différents consultants & présentation carte', () => {
    const staffList: StaffMember[] = [
      {
        id: 'stf_evlan',
        companyId: 'comp_1',
        ownerId: 'owner_1',
        displayName: 'Evlan Boulingui',
        roleTitle: 'Consultant Senior',
        specialty: 'Conseil',
        active: true,
      },
      {
        id: 'stf_claire',
        companyId: 'comp_1',
        ownerId: 'owner_1',
        displayName: 'Claire Nzamba',
        roleTitle: 'Consultante',
        specialty: 'Accompagnement',
        active: true,
      },
    ];

    const aptEvlan: Appointment = {
      id: 'apt_evlan_10',
      companyId: 'comp_1',
      companyOwnerId: 'owner_1',
      companyName: 'Cabinet Test',
      clientUid: 'cli_1',
      clientName: 'Fourniké',
      clientEmail: 'fournike@example.com',
      clientPhone: '+241 06 00 00 01',
      clientProfession: 'Particulier',
      serviceId: 'srv_1',
      serviceName: 'Rendez-vous conseil & accompagnement',
      staffId: 'stf_evlan',
      staffName: 'Evlan Boulingui',
      estimatedDurationMinutes: 45,
      priceAmount: 25000,
      requestedDate: '2026-11-30',
      requestedTime: '10:00',
      proposedDate: null,
      proposedTime: null,
      reason: 'Conseil stratégique',
      status: 'confirmed',
      urgency: 'normal',
      aiSummary: null,
      aiConfidence: null,
      aiReason: null,
      suggestedReply: null,
    };

    const slotPayload1 = buildAppointmentSlotPayload(aptEvlan, 30);
    assert.ok(slotPayload1.label.includes('[Evlan Boulingui]'));
    assert.equal(extractStaffNameFromSlotLabel(slotPayload1.label), 'Evlan Boulingui');
    assert.equal(slotPayload1.startTime, '10:00');
    assert.equal(slotPayload1.endTime, '10:45');

    const slot1: TimeSlot = {
      id: slotPayload1.slotId,
      companyId: 'comp_1',
      ownerId: 'owner_1',
      date: slotPayload1.date,
      startTime: slotPayload1.startTime,
      endTime: slotPayload1.endTime,
      label: slotPayload1.label,
      active: true,
    };

    // À 10:00 et 10:30, Evlan Boulingui est occupé mais Claire Nzamba reste libre
    const capAt1000 = getFreeStaffForCalendarRow({
      activeStaff: staffList,
      slotTime: '10:00',
      stepMinutes: 30,
      dayAppointments: [aptEvlan],
      fallbackDurationMinutes: 30,
    });
    assert.equal(capAt1000.remainingCapacity, 1);
    assert.deepEqual(
      capAt1000.freeStaff.map((s) => s.id),
      ['stf_claire'],
    );

    const capAt1030 = getFreeStaffForCalendarRow({
      activeStaff: staffList,
      slotTime: '10:30',
      stepMinutes: 30,
      dayAppointments: [aptEvlan],
      fallbackDurationMinutes: 30,
    });
    assert.equal(capAt1030.remainingCapacity, 1);
    assert.deepEqual(
      capAt1030.freeStaff.map((s) => s.id),
      ['stf_claire'],
    );

    // Côté client : 10:00 reste disponible pour Claire Nzamba ou en mode Indifférent, mais pas pour Evlan Boulingui
    const clientIndiff = isHourAvailableForClientBooking({
      slotTime: '10:00',
      stepMinutes: 30,
      slotsForDate: [slot1],
      activeStaff: staffList,
      selectedStaffName: null,
    });
    assert.equal(clientIndiff.available, true);
    assert.equal(clientIndiff.remainingCapacity, 1);

    const clientForEvlan = isHourAvailableForClientBooking({
      slotTime: '10:00',
      stepMinutes: 30,
      slotsForDate: [slot1],
      activeStaff: staffList,
      selectedStaffName: 'Evlan Boulingui',
    });
    assert.equal(clientForEvlan.available, false);

    const clientForClaire = isHourAvailableForClientBooking({
      slotTime: '10:00',
      stepMinutes: 30,
      slotsForDate: [slot1],
      activeStaff: staffList,
      selectedStaffName: 'Claire Nzamba',
    });
    assert.equal(clientForClaire.available, true);

    // Deuxième RDV confirmé à 10:00 avec Claire Nzamba
    const aptClaire: Appointment = {
      ...aptEvlan,
      id: 'apt_claire_10',
      clientName: 'Marie',
      staffId: 'stf_claire',
      staffName: 'Claire Nzamba',
      estimatedDurationMinutes: 30,
    };
    const slotPayload2 = buildAppointmentSlotPayload(aptClaire, 30);
    const slot2: TimeSlot = {
      id: slotPayload2.slotId,
      companyId: 'comp_1',
      ownerId: 'owner_1',
      date: slotPayload2.date,
      startTime: slotPayload2.startTime,
      endTime: slotPayload2.endTime,
      label: slotPayload2.label,
      active: true,
    };

    const row1000Both = getAppointmentsForCalendarRow('10:00', 30, [aptEvlan, aptClaire], 30);
    assert.equal(row1000Both.startingHere.length, 2);

    const capBothAt1000 = getFreeStaffForCalendarRow({
      activeStaff: staffList,
      slotTime: '10:00',
      stepMinutes: 30,
      dayAppointments: [aptEvlan, aptClaire],
      fallbackDurationMinutes: 30,
    });
    assert.equal(capBothAt1000.remainingCapacity, 0);

    const clientFullAt1000 = isHourAvailableForClientBooking({
      slotTime: '10:00',
      stepMinutes: 30,
      slotsForDate: [slot1, slot2],
      activeStaff: staffList,
      selectedStaffName: null,
    });
    assert.equal(clientFullAt1000.available, false);
    assert.equal(clientFullAt1000.remainingCapacity, 0);

    const calendarSource = fs.readFileSync(path.resolve('src/pages/CompanyCalendarPage.tsx'), 'utf-8');
    assert.ok(calendarSource.includes('calendar-staff-filter-bar'));
    assert.ok(calendarSource.includes('calendar-book-slot-'));
    assert.ok(calendarSource.includes('getFreeStaffForCalendarRow'));
    assert.ok(calendarSource.includes('bg-[#a3eb58]'));

    const clientHomeSource = fs.readFileSync(path.resolve('src/pages/ClientHomePage.tsx'), 'utf-8');
    assert.ok(clientHomeSource.includes('select-booking-staff'));
    assert.ok(clientHomeSource.includes('isHourAvailableForClientBooking'));

    const proposalSource = fs.readFileSync(path.resolve('src/components/ProposalModal.tsx'), 'utf-8');
    assert.ok(proposalSource.includes('select-proposal-staff'));
  });

  await runTest('Suppression des notifications (Tableau de bord, Cloche, Messages) & activation unique du micro', async () => {
    const {
      getAppointmentNotificationKey,
      getMessageThreadDismissKey,
    } = await import('../src/lib/realtimeAlerts.ts');
    const {
      acquireMicrophoneStreamOnce,
      hasLiveAudioTrack,
      isMicrophoneActivatedInSession,
      pauseMicrophoneStream,
      releaseMicrophoneStream,
    } = await import('../src/lib/microphoneSession.ts');

    // 1. Clés de notification & de fil de discussion
    assert.equal(
      getAppointmentNotificationKey({ id: 'apt_100', status: 'pending' }),
      'apt_100:pending',
    );
    assert.equal(
      getAppointmentNotificationKey({ id: 'apt_100', status: 'confirmed' }),
      'apt_100:confirmed',
    );
    assert.equal(getMessageThreadDismissKey('apt_100', null), 'apt_100:empty');
    assert.equal(getMessageThreadDismissKey('apt_100', 'msg_55'), 'apt_100:msg_55');

    // 2. Micro activé une seule fois (réutilisation du MediaStream sans re-prompt)
    let getUserMediaCalls = 0;
    const fakeTrack = {
      kind: 'audio',
      enabled: true,
      readyState: 'live' as MediaStreamTrackState,
      onended: null as null | (() => void),
      stop() {
        this.readyState = 'ended';
      },
    };
    const fakeStream = {
      getAudioTracks: () => [fakeTrack],
      getTracks: () => [fakeTrack],
    } as unknown as MediaStream;

    const originalNavigator = globalThis.navigator;
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: {
        mediaDevices: {
          getUserMedia: async () => {
            getUserMediaCalls += 1;
            return fakeStream;
          },
        },
      },
    });

    try {
      const firstStream = await acquireMicrophoneStreamOnce();
      assert.equal(firstStream, fakeStream);
      assert.equal(getUserMediaCalls, 1);
      assert.equal(isMicrophoneActivatedInSession(), true);
      assert.equal(hasLiveAudioTrack(firstStream), true);

      // Pause entre deux enregistrements : garde le flux actif sans stopper la piste
      pauseMicrophoneStream();
      assert.equal(fakeTrack.enabled, false);
      assert.equal(fakeTrack.readyState, 'live');

      // Deuxième enregistrement : réutilise le même flux sans rappeler getUserMedia
      const secondStream = await acquireMicrophoneStreamOnce();
      assert.equal(secondStream, fakeStream);
      assert.equal(getUserMediaCalls, 1);
      assert.equal(fakeTrack.enabled, true);

      // Libération explicite
      releaseMicrophoneStream();
      assert.equal(isMicrophoneActivatedInSession(), false);
    } finally {
      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: originalNavigator,
      });
    }

    // 3. Vérification des contrôles UI dans Layout, Dashboard, Messages & Assistant
    const layoutSource = fs.readFileSync(path.resolve('src/components/Layout.tsx'), 'utf-8');
    assert.ok(layoutSource.includes('button-clear-all-notifications'));
    assert.ok(layoutSource.includes('button-delete-notification-'));
    assert.ok(layoutSource.includes('dismissNotificationKeys'));

    const dashboardSource = fs.readFileSync(path.resolve('src/pages/CompanyDashboardPage.tsx'), 'utf-8');
    assert.ok(dashboardSource.includes('button-clear-dashboard-alerts'));
    assert.ok(dashboardSource.includes('button-delete-dashboard-alert-'));
    assert.ok(dashboardSource.includes('button-clean-completed-appointments'));
    assert.ok(dashboardSource.includes('button-delete-appointment-'));
    assert.ok(dashboardSource.includes('deleteAppointmentWithSlotCleanup'));

    const messagesSource = fs.readFileSync(path.resolve('src/pages/MessagesPage.tsx'), 'utf-8');
    assert.ok(messagesSource.includes('button-mark-all-messages-read'));
    assert.ok(messagesSource.includes('button-clear-all-threads'));
    assert.ok(messagesSource.includes('button-delete-thread-'));
    assert.ok(messagesSource.includes('button-delete-active-thread'));
    assert.ok(messagesSource.includes('button-delete-message-'));
    assert.ok(messagesSource.includes('deleteAppointmentMessage'));
    assert.ok(messagesSource.includes('clearAppointmentMessages'));

    const assistantSource = fs.readFileSync(path.resolve('src/pages/ClientAssistantPage.tsx'), 'utf-8');
    assert.ok(assistantSource.includes('acquireMicrophoneStreamOnce'));
    assert.ok(assistantSource.includes('pauseMicrophoneStream'));
    assert.ok(assistantSource.includes('button-ai-voice-release'));
  });

  await runTest('Localité, pays, géolocalisation entreprise, accès client & Google Maps Grounding', async () => {
    const {
      buildGoogleMapsDirectionsUrl,
      buildGoogleMapsPlaceUrl,
    } = await import('../src/lib/api.ts');

    // 1. Validation SI avec country, locality & coordonnées GPS
    const baseCompany: Company = {
      id: 'comp_geo_1',
      ownerId: 'owner_geo_1',
      name: 'Clinique Akanda Santé',
      sector: 'Santé · Clinique',
      city: 'Akanda',
      locality: 'Angondjé',
      country: 'Gabon',
      address: 'Carrefour Château',
      publicPhone: '+241 01 44 55 66',
      contactEmail: 'contact@akanda-sante.ga',
      latitude: 0.5112,
      longitude: 9.4018,
      openingDays: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'],
      openingTime: '08:00',
      closingTime: '18:30',
      averageDuration: 30,
      rating: 4.9,
      reviewCount: 12,
    };
    assert.deepEqual(validateCompanyAccountBundle(baseCompany), []);

    const badGeoIssues = validateCompanyAccountBundle({
      ...baseCompany,
      country: 'G',
      locality: 'A',
      latitude: 125,
      longitude: -240,
    });
    assert.ok(badGeoIssues.includes('country invalide'));
    assert.ok(badGeoIssues.includes('locality invalide'));
    assert.ok(badGeoIssues.includes('géolocalisation invalide'));

    // 2. Recherche client par pays / localité & tri GPS par proximité
    const otherCountryCompany: Company = {
      ...baseCompany,
      id: 'comp_geo_2',
      name: 'Cabinet Plateau Dakar',
      city: 'Dakar',
      locality: 'Plateau',
      country: 'Sénégal',
      address: 'Avenue Léopold Sédar Senghor',
      latitude: 14.6681,
      longitude: -17.4316,
      rating: 5.0,
    };

    const senegalMatches = filterAndSortCompanies([baseCompany, otherCountryCompany], {
      search: 'Sénégal Plateau',
    });
    assert.equal(senegalMatches.length, 1);
    assert.equal(senegalMatches[0].id, 'comp_geo_2');

    const sortedNearGabon = filterAndSortCompanies([otherCountryCompany, baseCompany], {
      near: true,
      userCoords: { lat: 0.4162, lon: 9.4673 },
    });
    assert.equal(sortedNearGabon[0].id, 'comp_geo_1');
    assert.ok((sortedNearGabon[0].distanceKm ?? 999) < 20);
    assert.ok((sortedNearGabon[1].distanceKm ?? 0) > 3000);

    // 3. URLs Google Maps Place & Directions
    const placeUrl = buildGoogleMapsPlaceUrl(0.5112, 9.4018);
    assert.ok(placeUrl.includes('https://www.google.com/maps/search/?api=1'));
    assert.ok(placeUrl.includes('0.511200%2C9.401800'));

    const dirUrl = buildGoogleMapsDirectionsUrl(0.5112, 9.4018, {
      lat: 0.4162,
      lon: 9.4673,
    });
    assert.ok(dirUrl.includes('https://www.google.com/maps/dir/'));
    assert.ok(dirUrl.includes('destination=0.511200%2C9.401800'));
    assert.ok(dirUrl.includes('origin=0.416200%2C9.467300'));

    // 4. Parité blueprint & firestore.rules pour locality et country
    const blueprintRaw = fs.readFileSync(path.resolve('firebase-blueprint.json'), 'utf-8');
    const rulesRaw = fs.readFileSync(path.resolve('firestore.rules'), 'utf-8');
    assert.ok(blueprintRaw.includes('"locality"'));
    assert.ok(blueprintRaw.includes('"country"'));
    assert.ok(rulesRaw.includes("'locality'"));
    assert.ok(rulesRaw.includes("'country'"));

    // 5. Intégration UI création/modification entreprise & accès client
    const pickerSource = fs.readFileSync(path.resolve('src/components/CompanyGeolocationPicker.tsx'), 'utf-8');
    assert.ok(pickerSource.includes('geocodeLocation'));
    assert.ok(pickerSource.includes('gmp_git_agentskills_v1'));

    const homeSource = fs.readFileSync(path.resolve('src/pages/HomePage.tsx'), 'utf-8');
    assert.ok(homeSource.includes('CompanyGeolocationPicker'));
    assert.ok(homeSource.includes('onboarding-company-geo'));

    const dashboardSource = fs.readFileSync(path.resolve('src/pages/CompanyDashboardPage.tsx'), 'utf-8');
    assert.ok(dashboardSource.includes('CompanyGeolocationPicker'));
    assert.ok(dashboardSource.includes('dashboard-create-company-geo'));

    const settingsSource = fs.readFileSync(path.resolve('src/pages/CompanySettingsPage.tsx'), 'utf-8');
    assert.ok(settingsSource.includes('CompanyGeolocationPicker'));
    assert.ok(settingsSource.includes('settings-company-geo'));

    const mapSource = fs.readFileSync(path.resolve('src/components/CompanyLocationMap.tsx'), 'utf-8');
    assert.ok(mapSource.includes('getCompanyMapsGrounding'));
    assert.ok(mapSource.includes('link-company-directions'));
    assert.ok(mapSource.includes('gmp_git_agentskills_v1'));

    const clientHomeSource = fs.readFileSync(path.resolve('src/pages/ClientHomePage.tsx'), 'utf-8');
    assert.ok(!clientHomeSource.includes('button-client-near-me'));
    assert.ok(!clientHomeSource.includes('requestDeviceGeolocation'));
    assert.ok(clientHomeSource.includes('CompanyLocationMap'));

    const aptDetailSource = fs.readFileSync(path.resolve('src/pages/AppointmentDetailPage.tsx'), 'utf-8');
    assert.ok(aptDetailSource.includes('appointment-company-geolocation'));
    assert.ok(aptDetailSource.includes('CompanyLocationMap'));

    // 6. Endpoints serveur Geocoding & Maps Grounding (validation + appel réel si configuré)
    const badReverse = await fetch(`${BASE_URL}/api/maps/geocode`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'reverse', latitude: 999, longitude: 9.4 }),
    });
    assert.equal(badReverse.status, 400);

    const badForward = await fetch(`${BASE_URL}/api/maps/geocode`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'forward', address: '' }),
    });
    assert.equal(badForward.status, 400);

    const badGrounding = await fetch(`${BASE_URL}/api/ai/maps-grounding`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(badGrounding.status, 400);

    const geocodeRes = await fetch(`${BASE_URL}/api/maps/geocode`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'forward',
        address: 'Quartier Louis',
        locality: 'Libreville',
        country: 'Gabon',
      }),
    });
    if (geocodeRes.status === 200) {
      const geoData = (await geocodeRes.json()) as {
        latitude?: number;
        longitude?: number;
        country?: string;
      };
      assert.ok(typeof geoData.latitude === 'number' && Number.isFinite(geoData.latitude));
      assert.ok(typeof geoData.longitude === 'number' && Number.isFinite(geoData.longitude));
    } else {
      assert.ok([404, 429, 502, 503].includes(geocodeRes.status));
    }

    const groundingRes = await fetch(`${BASE_URL}/api/ai/maps-grounding`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        companyName: 'Cabinet Médical Nesty',
        address: 'Quartier Louis',
        locality: 'Libreville',
        city: 'Libreville',
        country: 'Gabon',
        latitude: 0.4162,
        longitude: 9.4673,
      }),
    });
    if (groundingRes.status === 200) {
      const gData = (await groundingRes.json()) as {
        text?: string;
        sources?: Array<{ title?: string; uri?: string }>;
        model?: string;
      };
      assert.equal(gData.model, 'gemini-4-hydrogen');
      assert.ok((gData.text ?? '').length > 5);
      assert.ok(Array.isArray(gData.sources));
    } else {
      assert.ok([429, 502, 503].includes(groundingRes.status));
    }
  });

  await runTest('Cache local planning & consultabilité hors ligne (entreprise + client + Firestore)', async () => {
    const cacheMod = await import('../src/lib/planningCache.ts');

    // Mock localStorage en mémoire pour Node.js
    const originalStorage = (globalThis as { localStorage?: Storage }).localStorage;
    const originalNavigator = globalThis.navigator;
    const store = new Map<string, string>();
    let throwQuotaOnce = false;

    const mockStorage: Storage = {
      get length() {
        return store.size;
      },
      clear() {
        store.clear();
      },
      getItem(key: string) {
        return store.get(key) ?? null;
      },
      key(index: number) {
        return Array.from(store.keys())[index] ?? null;
      },
      removeItem(key: string) {
        store.delete(key);
      },
      setItem(key: string, value: string) {
        if (throwQuotaOnce) {
          throwQuotaOnce = false;
          throw new Error('QuotaExceededError');
        }
        store.set(key, value);
      },
    };

    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: mockStorage,
    });

    try {
      const sampleCompany: Company = {
        id: 'comp_cache_1',
        ownerId: 'owner_cache_1',
        name: 'Cabinet Horizon',
        sector: 'Conseil · Finance',
        city: 'Libreville',
        locality: 'Louis',
        country: 'Gabon',
        address: 'Rue du Marché',
        publicPhone: '+241 01 11 22 33',
        contactEmail: 'contact@horizon.ga',
        latitude: 0.4162,
        longitude: 9.4673,
        openingDays: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'],
        openingTime: '08:00',
        closingTime: '18:30',
        averageDuration: 30,
        rating: 4.9,
        reviewCount: 4,
      };
      const sampleStaff: StaffMember[] = [
        {
          id: 'stf_cache_1',
          companyId: 'comp_cache_1',
          ownerId: 'owner_cache_1',
          displayName: 'Mme Koumba',
          roleTitle: 'Consultante senior',
          specialty: 'Audit',
          active: true,
        },
      ];
      const sampleSlots: TimeSlot[] = [
        {
          id: 'slot_cache_1',
          companyId: 'comp_cache_1',
          ownerId: 'owner_cache_1',
          date: '2026-12-01',
          startTime: '12:00',
          endTime: '12:30',
          label: 'Indisponible · Pause',
          active: true,
        },
      ];
      const sampleAppointment: Appointment = {
        id: 'apt_cache_1',
        companyId: 'comp_cache_1',
        companyOwnerId: 'owner_cache_1',
        companyName: 'Cabinet Horizon',
        clientUid: 'cli_cache_1',
        clientName: 'Jean Mbadinga',
        clientEmail: 'jean@example.com',
        clientPhone: '+241 06 55 44 33',
        clientProfession: 'Entrepreneur',
        clientPhotoUrl: `data:image/png;base64,${'A'.repeat(3000)}`,
        serviceId: 'srv_1',
        serviceName: 'Audit stratégique',
        staffId: 'stf_cache_1',
        staffName: 'Mme Koumba',
        estimatedDurationMinutes: 60,
        priceAmount: 45000,
        requestedDate: '2026-12-01',
        requestedTime: '09:00',
        proposedDate: null,
        proposedTime: null,
        reason: 'Revue annuelle',
        status: 'confirmed',
        urgency: 'high',
      };

      // 1. Sauvegarde et restauration planning entreprise + profil
      cacheMod.saveCachedUserProfile({
        uid: 'owner_cache_1',
        displayName: 'Directeur Horizon',
        profession: 'Gérant',
        city: 'Libreville',
        country: 'Gabon',
        email: 'contact@horizon.ga',
        phone: '+241 01 11 22 33',
        accountType: 'company',
        onboardingCompleted: true,
        activeCompanyId: 'comp_cache_1',
      });
      assert.equal(cacheMod.loadLastPlanningCompanyId(), 'comp_cache_1');
      assert.equal(cacheMod.loadCachedUserProfile('owner_cache_1')?.activeCompanyId, 'comp_cache_1');

      cacheMod.saveOwnedCompaniesCache('owner_cache_1', [sampleCompany]);
      assert.equal(cacheMod.loadOwnedCompaniesCache('owner_cache_1').length, 1);

      // Simule un dépassement de quota au premier essai : doit compacter les images data-URL et sauvegarder les RDV
      throwQuotaOnce = true;
      const savedPlanning = cacheMod.saveCompanyPlanningCache({
        company: sampleCompany,
        appointments: [sampleAppointment],
        staff: sampleStaff,
        slots: sampleSlots,
        cachedAtIso: '2026-11-30T10:15:00.000Z',
      });
      assert.ok(savedPlanning);
      const loadedPlanning = cacheMod.loadCompanyPlanningCache('comp_cache_1');
      assert.ok(loadedPlanning);
      assert.equal(loadedPlanning.appointments.length, 1);
      assert.equal(loadedPlanning.appointments[0].clientName, 'Jean Mbadinga');
      assert.equal(loadedPlanning.appointments[0].clientPhotoUrl, null);
      assert.equal(loadedPlanning.staff.length, 1);
      assert.equal(loadedPlanning.slots.length, 1);
      assert.ok(cacheMod.formatCacheSyncLabel(loadedPlanning.cachedAtIso).length > 4);

      // 2. Recherche d'un rendez-vous en cache pour la fiche détaillée hors ligne
      const foundForOwner = cacheMod.findCachedAppointmentById('apt_cache_1', 'owner_cache_1');
      assert.equal(foundForOwner?.appointment.id, 'apt_cache_1');
      const blockedForOtherUser = cacheMod.findCachedAppointmentById('apt_cache_1', 'stranger_uid');
      assert.equal(blockedForOtherUser, null);

      // 3. Cache planning client (annuaire + prestations/équipe/créneaux + RDV client)
      cacheMod.saveClientDirectoryCache([sampleCompany], 'comp_cache_1');
      assert.equal(cacheMod.loadClientDirectoryCache()?.companies.length, 1);
      assert.equal(cacheMod.loadClientDirectoryCache()?.selectedCompanyId, 'comp_cache_1');

      const sampleServices: ServiceItem[] = [
        {
          id: 'srv_1',
          companyId: 'comp_cache_1',
          ownerId: 'owner_cache_1',
          title: 'Audit stratégique',
          category: 'Conseil',
          durationMinutes: 60,
          priceAmount: 45000,
          currency: 'XAF',
          active: true,
        },
      ];
      cacheMod.saveClientCompanyDetailCache({
        companyId: 'comp_cache_1',
        services: sampleServices,
        staff: sampleStaff,
        slots: sampleSlots,
      });
      const loadedClientDetail = cacheMod.loadClientCompanyDetailCache('comp_cache_1');
      assert.equal(loadedClientDetail?.services.length, 1);
      assert.equal(loadedClientDetail?.slots[0].startTime, '12:00');

      cacheMod.saveClientAppointmentsCache('cli_cache_1', [sampleAppointment]);
      assert.equal(cacheMod.loadClientAppointmentsCache('cli_cache_1')?.appointments.length, 1);

      // 4. Résilience face au JSON corrompu
      mockStorage.setItem('rdvpro_planning_cache_v1:company:comp_corrupt', '{invalid-json');
      assert.equal(cacheMod.loadCompanyPlanningCache('comp_corrupt'), null);

      // 5. Détection statut hors ligne & bannière
      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: { onLine: false },
      });
      assert.equal(cacheMod.isBrowserOnline(), false);
      assert.equal(
        cacheMod.shouldShowCachedOfflineBanner({ isOnline: false, hasCachedData: true }),
        true,
      );
      assert.equal(
        cacheMod.shouldShowCachedOfflineBanner({ isOnline: true, hasCachedData: true }),
        false,
      );

      // 6. Nettoyage complet des caches privés à la déconnexion
      cacheMod.clearPrivatePlanningCaches('owner_cache_1');
      assert.equal(cacheMod.loadCompanyPlanningCache('comp_cache_1'), null);
      assert.equal(cacheMod.loadOwnedCompaniesCache('owner_cache_1').length, 0);
      assert.equal(cacheMod.loadCachedUserProfile('owner_cache_1'), null);
    } finally {
      Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: originalStorage,
      });
      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: originalNavigator,
      });
    }

    // 7. Vérification intégration Firestore persistentLocalCache & pages planning
    const firebaseSource = fs.readFileSync(path.resolve('src/lib/firebase.ts'), 'utf-8');
    assert.ok(firebaseSource.includes('persistentLocalCache'));
    assert.ok(firebaseSource.includes('persistentMultipleTabManager'));
    assert.ok(firebaseSource.includes('firebaseConfig.firestoreDatabaseId'));

    const calendarSource = fs.readFileSync(path.resolve('src/pages/CompanyCalendarPage.tsx'), 'utf-8');
    assert.ok(calendarSource.includes('loadCompanyPlanningCache'));
    assert.ok(calendarSource.includes('saveCompanyPlanningCache'));
    assert.ok(calendarSource.includes('calendar-offline-cache-banner'));
    assert.ok(calendarSource.includes('useOnlineStatus'));

    const clientHomeSource = fs.readFileSync(path.resolve('src/pages/ClientHomePage.tsx'), 'utf-8');
    assert.ok(clientHomeSource.includes('loadClientDirectoryCache'));
    assert.ok(clientHomeSource.includes('loadClientCompanyDetailCache'));
    assert.ok(clientHomeSource.includes('client-offline-cache-banner'));
    assert.ok(clientHomeSource.includes('useOnlineStatus'));

    const authSource = fs.readFileSync(path.resolve('src/context/AuthContext.tsx'), 'utf-8');
    assert.ok(authSource.includes('loadCachedUserProfile'));
    assert.ok(authSource.includes('saveCachedUserProfile'));
    assert.ok(authSource.includes('clearPrivatePlanningCaches'));
  });

  await runTest('i18n 5 langues (FR/EN/AR/ZH/ES), RTL arabe et devises internationales', async () => {
    const langs = SUPPORTED_LANGUAGES.map((l) => l.code);
    assert.deepEqual(langs, ['fr', 'en', 'ar', 'zh', 'es']);
    for (const lang of langs) {
      assert.equal(hasCompleteTranslations(lang), true, `Traductions incomplètes pour ${lang}`);
      assert.ok(getLocaleForLanguage(lang).length >= 2);
      assert.ok(getMapsLanguageCode(lang).length >= 2);
    }

    assert.equal(isRtlLanguage('ar'), true);
    assert.equal(isRtlLanguage('fr'), false);
    assert.equal(isRtlLanguage('en'), false);
    assert.equal(isRtlLanguage('zh'), false);
    assert.equal(isRtlLanguage('es'), false);

    assert.equal(translate('en', 'settings.title'), 'Settings');
    assert.equal(translate('es', 'settings.title'), 'Configuración');
    assert.equal(translate('zh', 'settings.title'), '设置');
    assert.equal(translate('ar', 'settings.title'), 'الإعدادات');

    assert.equal(translateWeekday('Lundi', 'en'), 'Monday');
    assert.equal(translateWeekday('Vendredi', 'es'), 'Viernes');
    assert.equal(translateStatus('confirmed', 'en'), 'Confirmed');
    assert.equal(translateUrgency('emergency', 'en'), 'Urgent');

    assert.ok(
      INTERNATIONAL_COUNTRIES.length >= 190,
      `Liste mondiale trop courte (${INTERNATIONAL_COUNTRIES.length})`,
    );
    const isoCodes = new Set(INTERNATIONAL_COUNTRIES.map((c) => c.code));
    assert.equal(isoCodes.size, INTERNATIONAL_COUNTRIES.length, 'Codes ISO pays dupliqués');
    for (const c of INTERNATIONAL_COUNTRIES) {
      assert.equal(
        isValidCurrencyCode(c.defaultCurrency),
        true,
        `Devise manquante ou invalide pour ${c.code}: ${c.defaultCurrency}`,
      );
    }
    assert.equal(getCountryPreset('FR').defaultCurrency, 'EUR');
    assert.equal(getCountryPreset('US').phonePrefix, '+1');
    assert.equal(getCountryPreset('GA').defaultCity, 'Libreville');
    assert.equal(getCountryDisplayName('US', 'fr'), 'États-Unis');
    assert.equal(getCountryDisplayName('GB', 'fr'), 'Royaume-Uni');
    assert.equal(getCountryDisplayName('CD', 'fr'), 'République démocratique du Congo');
    assert.equal(getCountryDisplayName('GA', 'en'), 'Gabon');
    assert.equal(getSortedCountryPresets('fr').length, INTERNATIONAL_COUNTRIES.length);

    for (const cur of INTERNATIONAL_CURRENCIES) {
      assert.ok(
        cur.code.length >= 3 && cur.code.length <= 6,
        `Devise hors contrainte Firestore (3-6 chars) : ${cur.code}`,
      );
      assert.equal(isValidCurrencyCode(cur.code), true);
    }
  });

  await runTest('Préférences App (langue, thème clair/sombre/système, devise) & persistance', async () => {
    assert.equal(resolveEffectiveTheme('light', true), 'light');
    assert.equal(resolveEffectiveTheme('dark', false), 'dark');
    assert.equal(resolveEffectiveTheme('system', true), 'dark');
    assert.equal(resolveEffectiveTheme('system', false), 'light');
    assert.equal(isValidAppTheme('light'), true);
    assert.equal(isValidAppTheme('dark'), true);
    assert.equal(isValidAppTheme('system'), true);
    assert.equal(isValidAppTheme('sepia'), false);

    const store = new Map<string, string>();
    const originalStorage = (globalThis as { localStorage?: Storage }).localStorage;
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        get length() {
          return store.size;
        },
        clear: () => store.clear(),
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v);
        },
        removeItem: (k: string) => {
          store.delete(k);
        },
        key: (i: number) => Array.from(store.keys())[i] ?? null,
      },
    });

    try {
      const def = getDefaultAppPreferences();
      assert.ok(def.language);
      assert.ok(def.countryCode);

      saveAppPreferences({
        language: 'es',
        theme: 'dark',
        countryCode: 'ES',
        defaultCurrency: 'EUR',
      });
      const loaded = loadAppPreferences();
      assert.equal(loaded.language, 'es');
      assert.equal(loaded.theme, 'dark');
      assert.equal(loaded.countryCode, 'ES');
      assert.equal(loaded.defaultCurrency, 'EUR');

      // Résilience JSON corrompu
      store.set('rdvpro_app_preferences_v1', '{broken-json');
      const recovered = loadAppPreferences();
      assert.ok(recovered.language);
    } finally {
      Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: originalStorage,
      });
    }
  });

  await runTest('Autorisation GPS (demande unique par session, cache coords, refus) & metadata.json', async () => {
    const metadataRaw = fs.readFileSync(path.resolve('metadata.json'), 'utf-8');
    const metadataJson = JSON.parse(metadataRaw) as { requestFramePermissions?: string[] };
    assert.ok(Array.isArray(metadataJson.requestFramePermissions));
    assert.ok(metadataJson.requestFramePermissions.includes('geolocation'));
    assert.ok(metadataJson.requestFramePermissions.includes('microphone'));

    const store = new Map<string, string>();
    const originalStorage = (globalThis as { localStorage?: Storage }).localStorage;
    const originalNavigator = (globalThis as { navigator?: Navigator }).navigator;

    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        get length() {
          return store.size;
        },
        clear: () => store.clear(),
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v);
        },
        removeItem: (k: string) => {
          store.delete(k);
        },
        key: (i: number) => Array.from(store.keys())[i] ?? null,
      },
    });

    try {
      resetGeolocationSessionGuardForTests();
      let getPosCalls = 0;

      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: {
          permissions: {
            query: async () => ({ state: 'prompt' }),
          },
          geolocation: {
            getCurrentPosition: (success: (pos: GeolocationPosition) => void) => {
              getPosCalls += 1;
              success({
                coords: {
                  latitude: 48.856614,
                  longitude: 2.352222,
                  accuracy: 18,
                  altitude: null,
                  altitudeAccuracy: null,
                  heading: null,
                  speed: null,
                },
                timestamp: Date.now(),
              } as GeolocationPosition);
            },
          },
        },
      });

      const firstAttempt = await requestDeviceGeolocationOnce();
      assert.equal(firstAttempt.ok, true);
      assert.equal(firstAttempt.permission, 'granted');
      assert.equal(firstAttempt.coords?.lat, 48.856614);
      assert.equal(getPosCalls, 1);

      // Deuxième appel automatique en session avec état prompt ne doit pas re-solliciter le navigateur
      const secondAttempt = await requestDeviceGeolocationOnce();
      assert.equal(secondAttempt.ok, false);
      assert.equal(getPosCalls, 1);
      assert.equal(loadSavedClientCoords()?.lat, 48.856614);

      // Respect du rejet différé (« Plus tard »)
      resetGeolocationSessionGuardForTests();
      dismissGeolocationPrompt();
      assert.equal(isGeolocationPromptDismissed(), true);
      const dismissedAttempt = await requestDeviceGeolocationOnce();
      assert.equal(dismissedAttempt.ok, false);
      assert.equal(getPosCalls, 1);
      clearGeolocationPromptDismissal();

      // Gestion du refus explicite utilisateur (PERMISSION_DENIED)
      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: {
          permissions: {
            query: async () => ({ state: 'prompt' }),
          },
          geolocation: {
            getCurrentPosition: (
              _success: (pos: GeolocationPosition) => void,
              errorCb?: (err: GeolocationPositionError) => void,
            ) => {
              errorCb?.({
                code: 1,
                PERMISSION_DENIED: 1,
                POSITION_UNAVAILABLE: 2,
                TIMEOUT: 3,
                message: 'User denied Geolocation',
              } as GeolocationPositionError);
            },
          },
        },
      });
      const deniedRes = await requestDeviceGeolocation();
      assert.equal(deniedRes.ok, false);
      assert.equal(deniedRes.permission, 'denied');
      assert.equal(deniedRes.errorCode, 'permission_denied');

      saveClientCoords({ lat: 40.7128, lon: -74.006 });
      assert.equal(loadSavedClientCoords()?.lon, -74.006);
    } finally {
      resetGeolocationSessionGuardForTests();
      Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: originalStorage,
      });
      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: originalNavigator,
      });
    }
  });

  await runTest('Intégration UI Paramètres (langue/thème/GPS), International & Endpoints serveur', async () => {
    const settingsSrc = fs.readFileSync(path.resolve('src/pages/CompanySettingsPage.tsx'), 'utf-8');
    assert.ok(settingsSrc.includes('AppPreferencesPanel'));
    assert.ok(!settingsSrc.includes('showGpsSection'));
    assert.ok(!settingsSrc.includes('QuickPreferencesBar'));
    assert.ok(settingsSrc.includes('isCompanyDirty'));
    assert.ok(settingsSrc.includes('isNotificationsDirty'));
    assert.ok(settingsSrc.includes('isAiDirty'));

    const geoPickerSrc = fs.readFileSync(path.resolve('src/components/CompanyGeolocationPicker.tsx'), 'utf-8');
    assert.ok(!geoPickerSrc.includes('coords-badge'));
    assert.ok(!geoPickerSrc.includes('Latitude GPS'));
    assert.ok(!geoPickerSrc.includes('Longitude GPS'));

    const profileSrc = fs.readFileSync(path.resolve('src/pages/ClientProfilePage.tsx'), 'utf-8');
    assert.ok(profileSrc.includes('AppPreferencesPanel'));
    assert.ok(!profileSrc.includes('showGpsSection'));

    const prefsPanelSrc = fs.readFileSync(path.resolve('src/components/AppPreferencesPanel.tsx'), 'utf-8');
    assert.ok(!prefsPanelSrc.includes('select-international-currency'));
    assert.ok(!prefsPanelSrc.includes('select-international-country'));
    assert.ok(prefsPanelSrc.includes('button-save-app-preferences'));

    const mapCompSrc = fs.readFileSync(path.resolve('src/components/CompanyLocationMap.tsx'), 'utf-8');
    assert.ok(!mapCompSrc.includes('button-copy-company-coords'));
    assert.ok(!mapCompSrc.includes('link-company-google-maps'));
    assert.ok(!mapCompSrc.includes('company-location-coords'));
    assert.ok(mapCompSrc.includes('link-company-directions'));
    for (const lang of ['fr', 'en', 'ar', 'zh', 'es'] as const) {
      assert.ok(!/gps/i.test(translate(lang, 'prefs.subtitle')), `prefs.subtitle (${lang}) ne doit plus mentionner GPS`);
    }

    const prefsCtxSrc = fs.readFileSync(path.resolve('src/context/AppPreferencesContext.tsx'), 'utf-8');
    assert.ok(prefsCtxSrc.includes('defaultCurrency: preset.defaultCurrency'));
    assert.ok(prefsCtxSrc.includes('setCountryCode'));

    const catalogSrc = fs.readFileSync(path.resolve('src/pages/CompanyCatalogPage.tsx'), 'utf-8');
    assert.ok(catalogSrc.includes('INTERNATIONAL_CURRENCIES'));

    const clientHomeSrc = fs.readFileSync(path.resolve('src/pages/ClientHomePage.tsx'), 'utf-8');
    assert.ok(!clientHomeSrc.includes('requestDeviceGeolocationOnce'));
    assert.ok(!clientHomeSrc.includes('client-gps-permission-banner'));
    assert.ok(!clientHomeSrc.includes('button-client-near-me'));

    const homeSrc = fs.readFileSync(path.resolve('src/pages/HomePage.tsx'), 'utf-8');
    assert.ok(!homeSrc.includes('QuickPreferencesBar'));
    assert.ok(homeSrc.includes('countryPreset'));

    const serverSrc = fs.readFileSync(path.resolve('server.ts'), 'utf-8');
    assert.ok(serverSrc.includes('resolveMapsLanguageCode'));
    assert.ok(serverSrc.includes('resolveAiLanguageLabel'));

    // Vérification endpoint Maps Geocode & Grounding avec languageCode international
    const geocodeRes = await fetch(`${BASE_URL}/api/maps/geocode`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'forward',
        address: 'Tour Eiffel',
        city: 'Paris',
        country: 'France',
        languageCode: 'en',
      }),
    });
    assert.ok(
      [200, 404, 429, 502, 503].includes(geocodeRes.status),
      `Statut inattendu /api/maps/geocode: ${geocodeRes.status}`,
    );

    const groundingRes = await fetch(`${BASE_URL}/api/ai/maps-grounding`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        companyName: 'Paris Clinic',
        city: 'Paris',
        country: 'France',
        latitude: 48.8566,
        longitude: 2.3522,
        languageCode: 'es',
      }),
    });
    assert.ok(
      [200, 429, 502, 503].includes(groundingRes.status),
      `Statut inattendu /api/ai/maps-grounding: ${groundingRes.status}`,
    );
  });

  await runTest('Correctifs Langues (5/5 complètes), Indicatifs téléphone, Devise auto selon pays & Fallback GPS', async () => {
    for (const lang of ['fr', 'en', 'ar', 'zh', 'es'] as const) {
      assert.equal(hasCompleteTranslations(lang), true, `Traductions incomplètes pour ${lang}`);
    }

    assert.equal(resolveCountryPreset('Gabon')?.code, 'GA');
    assert.equal(resolveCountryPreset('Gabon')?.phonePrefix, '+241');
    assert.equal(getCurrencyForCountry('Gabon'), 'FCFA');

    assert.equal(resolveCountryPreset('المغرب')?.code, 'MA');
    assert.equal(getCurrencyForCountry('Maroc'), 'MAD');

    assert.equal(resolveCountryPreset('United States')?.code, 'US');
    assert.equal(getCurrencyForCountry('United States'), 'USD');

    assert.equal(resolveCountryPreset('中国')?.code, 'CN');
    assert.equal(getCurrencyForCountry('中国'), 'CNY');

    assert.equal(getCurrencyForCountry('France'), 'EUR');

    const splitGa = splitPhoneWithDialCode('+241 65161529', 'FR');
    assert.equal(splitGa.prefix, '+241');
    assert.equal(splitGa.countryCode, 'GA');
    assert.equal(splitGa.localNumber, '65161529');
    assert.equal(formatPhoneWithDialCode('+241', '65161529'), '+241 65161529');
    assert.equal(formatPhoneWithDialCode('+241', '06 '), '+241 06 ');

    // Préfixes partagés (+1 US/CA, +7 RU/KZ) doivent respecter le pays de repli
    const splitCa = splitPhoneWithDialCode('+1 514 555 0100', 'CA');
    assert.equal(splitCa.prefix, '+1');
    assert.equal(splitCa.countryCode, 'CA');
    assert.equal(splitCa.localNumber, '514 555 0100');

    const splitKz = splitPhoneWithDialCode('+7 701 000 0000', 'KZ');
    assert.equal(splitKz.prefix, '+7');
    assert.equal(splitKz.countryCode, 'KZ');

    const splitLocal = splitPhoneWithDialCode('0612345678', 'MA');
    assert.equal(splitLocal.prefix, '+212');
    assert.equal(splitLocal.countryCode, 'MA');

    // Fallback GPS automatique quand high-accuracy timeout/unavailable, et pas de retry sur permission_denied
    const store = new Map<string, string>();
    const originalStorage = (globalThis as { localStorage?: Storage }).localStorage;
    const originalNavigator = (globalThis as { navigator?: Navigator }).navigator;

    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        get length() {
          return store.size;
        },
        clear: () => store.clear(),
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v);
        },
        removeItem: (k: string) => {
          store.delete(k);
        },
        key: (i: number) => Array.from(store.keys())[i] ?? null,
      },
    });

    try {
      resetGeolocationSessionGuardForTests();
      const attemptOptions: boolean[] = [];

      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: {
          permissions: {
            query: async () => ({ state: 'granted' }),
          },
          geolocation: {
            getCurrentPosition: (
              success: (pos: GeolocationPosition) => void,
              errorCb?: (err: GeolocationPositionError) => void,
              options?: PositionOptions,
            ) => {
              const highAcc = Boolean(options?.enableHighAccuracy);
              attemptOptions.push(highAcc);
              if (highAcc) {
                errorCb?.({
                  code: 3,
                  PERMISSION_DENIED: 1,
                  POSITION_UNAVAILABLE: 2,
                  TIMEOUT: 3,
                  message: 'Timeout expired',
                } as GeolocationPositionError);
              } else {
                success({
                  coords: {
                    latitude: 0.4162,
                    longitude: 9.4673,
                    accuracy: 85,
                    altitude: null,
                    altitudeAccuracy: null,
                    heading: null,
                    speed: null,
                  },
                  timestamp: Date.now(),
                } as GeolocationPosition);
              }
            },
          },
        },
      });

      const timeoutFallbackRes = await requestDeviceGeolocation();
      assert.equal(timeoutFallbackRes.ok, true);
      assert.equal(timeoutFallbackRes.coords?.lat, 0.4162);
      assert.deepEqual(attemptOptions, [true, false]);

      // Refus explicite -> pas de fallback low-accuracy
      let deniedCalls = 0;
      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: {
          permissions: {
            query: async () => ({ state: 'prompt' }),
          },
          geolocation: {
            getCurrentPosition: (
              _success: (pos: GeolocationPosition) => void,
              errorCb?: (err: GeolocationPositionError) => void,
            ) => {
              deniedCalls += 1;
              errorCb?.({
                code: 1,
                PERMISSION_DENIED: 1,
                POSITION_UNAVAILABLE: 2,
                TIMEOUT: 3,
                message: 'Permission denied',
              } as GeolocationPositionError);
            },
          },
        },
      });
      const deniedNoRetry = await requestDeviceGeolocation();
      assert.equal(deniedNoRetry.ok, false);
      assert.equal(deniedNoRetry.errorCode, 'permission_denied');
      assert.equal(deniedCalls, 1);
    } finally {
      resetGeolocationSessionGuardForTests();
      Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: originalStorage,
      });
      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: originalNavigator,
      });
    }

    // Vérification statique des composants PhoneNumberInput, devise auto & Maps loader
    for (const filePath of [
      'src/pages/HomePage.tsx',
      'src/pages/CompanySettingsPage.tsx',
      'src/pages/ClientProfilePage.tsx',
      'src/pages/CompanyDashboardPage.tsx',
      'src/components/RequestModal.tsx',
    ]) {
      const content = fs.readFileSync(path.resolve(filePath), 'utf-8');
      assert.ok(content.includes('PhoneNumberInput'), `${filePath} doit intégrer PhoneNumberInput`);
    }

    const phoneInputSrc = fs.readFileSync(path.resolve('src/components/PhoneNumberInput.tsx'), 'utf-8');
    assert.ok(phoneInputSrc.includes('getCountryDisplayName'));
    assert.ok(phoneInputSrc.includes('getSortedCountryPresets'));
    assert.ok(!phoneInputSrc.includes('{c.code} {c.phonePrefix}'));
    assert.ok(phoneInputSrc.includes('manualCountryCodeRef'));

    for (const countrySelectFile of [
      'src/pages/ClientProfilePage.tsx',
      'src/pages/HomePage.tsx',
      'src/components/CompanyGeolocationPicker.tsx',
    ]) {
      const content = fs.readFileSync(path.resolve(countrySelectFile), 'utf-8');
      assert.ok(content.includes('CountrySelect'), `${countrySelectFile} doit utiliser CountrySelect`);
    }

    const catalogSrc = fs.readFileSync(path.resolve('src/pages/CompanyCatalogPage.tsx'), 'utf-8');
    assert.ok(catalogSrc.includes('getCurrencyForCountry'));
    assert.ok(catalogSrc.includes('catalog-auto-currency-hint'));

    for (const mapFile of [
      'src/components/CompanyGeolocationPicker.tsx',
      'src/components/CompanyLocationMap.tsx',
    ]) {
      const src = fs.readFileSync(path.resolve(mapFile), 'utf-8');
      assert.ok(
        src.includes('initialMapsLocaleRef') || src.includes('initialLoaderOptsRef'),
        `${mapFile} doit figer la config initiale APIProvider`,
      );
    }
  });

  await runTest('Traduction intégrale multi-pages, modales, assistant IA & helpers i18n', async () => {
    for (const lang of ['fr', 'en', 'ar', 'zh', 'es'] as const) {
      assert.equal(hasCompleteTranslations(lang), true, `Dictionnaire incomplet pour ${lang}`);
      assert.equal(translate('en', 'assistant.voiceMode'), 'Voice mode');
      assert.equal(translate('en', 'messages.upToDate'), 'Up to date');
      assert.ok(translate(lang, 'assistant.heroLine1').length > 0);
      assert.ok(translate(lang, 'calendar.title').length > 0);
      assert.ok(translate(lang, 'analytics.monthlySummary').length > 0);
    }

    assert.equal(
      formatTpl(translate('en', 'messages.unreadCount'), { count: 3 }),
      '3 unread',
    );
    assert.equal(
      formatTpl(translate('fr', 'messages.unreadCount'), { count: 2 }),
      '2 non lu(s)',
    );
    assert.ok(formatMonthLabel('2026-11', 'en-US').toLowerCase().includes('november'));
    assert.equal(translateActorRole('ai', 'en'), 'Evlan AI');
    assert.equal(translateActorRole('company', 'es'), 'Empresa');
    assert.equal(translateSoundPreset('clinical_bell', 'en').label, 'Reception bell');
    assert.equal(translateEmailTemplateEvent('confirmation', 'en'), 'Confirmation');
    assert.equal(translateEmailTemplateEvent('reminder', 'es'), 'Recordatorio');
    assert.equal(translateEmailTemplateEvent('cancellation', 'zh'), '取消');
    assert.equal(translateEmailTemplateVar('{{clientName}}', 'en'), 'Client name');

    const localizedFiles = [
      'src/components/Layout.tsx',
      'src/pages/ClientAssistantPage.tsx',
      'src/pages/MessagesPage.tsx',
      'src/pages/ClientHomePage.tsx',
      'src/pages/ClientProfilePage.tsx',
      'src/pages/HomePage.tsx',
      'src/pages/AppointmentDetailPage.tsx',
      'src/pages/CompanyDashboardPage.tsx',
      'src/pages/CompanySettingsPage.tsx',
      'src/pages/CompanyCalendarPage.tsx',
      'src/pages/CompanyAnalyticsPage.tsx',
      'src/pages/CompanyCatalogPage.tsx',
      'src/components/ProposalModal.tsx',
      'src/components/RequestModal.tsx',
      'src/components/AnalysisPanel.tsx',
      'src/components/AvailabilityAnalyzerCard.tsx',
      'src/components/EmailTemplatesPanel.tsx',
      'src/components/CompanyLocationMap.tsx',
      'src/components/AuthGateBanner.tsx',
      'src/components/QueryState.tsx',
      'src/components/ImagePickerField.tsx',
    ];

    for (const filePath of localizedFiles) {
      const src = fs.readFileSync(path.resolve(filePath), 'utf-8');
      assert.ok(src.includes('useAppPreferences'), `${filePath} doit consommer useAppPreferences`);
      assert.ok(src.includes('t('), `${filePath} doit traduire son UI via t(...)`);
    }

    const assistantSrc = fs.readFileSync(path.resolve('src/pages/ClientAssistantPage.tsx'), 'utf-8');
    assert.ok(!assistantSrc.includes('const STARTER_PROMPT_ITEMS'), 'Les chips doivent venir de i18n');
    assert.ok(!assistantSrc.includes('URGENCY_LABELS'), 'ClientAssistantPage ne doit plus utiliser URGENCY_LABELS figé');
    assert.ok(!assistantSrc.includes('Comment puis-je'), 'ClientAssistantPage ne doit plus hardcoder le hero en français');

    const analysisSrc = fs.readFileSync(path.resolve('src/components/AnalysisPanel.tsx'), 'utf-8');
    assert.ok(!analysisSrc.includes('URGENCY_LABELS'), 'AnalysisPanel doit utiliser translateUrgency');

    const messagesSrc = fs.readFileSync(path.resolve('src/pages/MessagesPage.tsx'), 'utf-8');
    assert.ok(!messagesSrc.includes('Aucune conversation'), 'MessagesPage doit traduire ses états vides');
    assert.ok(!messagesSrc.includes('À jour'), 'MessagesPage doit traduire le badge À jour');

    const apiSrc = fs.readFileSync(path.resolve('src/lib/api.ts'), 'utf-8');
    assert.ok(apiSrc.includes('getActiveStoredLanguage'), 'api.ts doit injecter languageCode automatiquement');
    assert.ok(apiSrc.includes('looksLikeHtml'), 'api.ts doit intercepter les réponses HTML non-JSON');
  });

  await runTest('ClientProfilePage — Masquage après enregistrement, réapparition si modifié & branding Evlan', async () => {
    const profileSrc = fs.readFileSync(path.resolve('src/pages/ClientProfilePage.tsx'), 'utf-8');
    assert.ok(profileSrc.includes('isRegisteredClient'), 'ClientProfilePage doit calculer isRegisteredClient');
    assert.ok(profileSrc.includes('isDirty'), 'ClientProfilePage doit calculer isDirty');
    assert.ok(
      profileSrc.includes('{(!isRegisteredClient || isDirty) && ('),
      'ClientProfilePage doit masquer Enregistrer & Accéder aux Services une fois enregistré sauf modification',
    );
    assert.ok(
      profileSrc.includes('{!isRegisteredClient && ('),
      'ClientProfilePage doit masquer Aller directement à la Planification une fois enregistré',
    );
    assert.ok(
      profileSrc.includes('if (!wasOnboarded)'),
      'ClientProfilePage doit rester sur le profil lors d’une mise à jour pour masquer le bouton',
    );

    for (const lang of ['fr', 'en', 'zh', 'es'] as const) {
      assert.ok(translate(lang, 'nav.assistant').includes('Evlan'), `nav.assistant (${lang}) doit contenir Evlan`);
      assert.equal(translate(lang, 'nav.assistantShort'), 'Evlan', `nav.assistantShort (${lang}) doit être Evlan`);
      assert.ok(translate(lang, 'assistant.heroLine1').includes('Evlan'), `heroLine1 (${lang}) doit nommer Evlan`);
      assert.ok(translate(lang, 'assistant.thinking').includes('Evlan'), `thinking (${lang}) doit nommer Evlan`);
    }
    assert.ok(translate('ar', 'nav.assistant').includes('Evlan'), 'nav.assistant (ar) doit contenir Evlan');
    assert.equal(translate('ar', 'nav.assistantShort'), 'Evlan', 'nav.assistantShort (ar) doit être Evlan');

    const serverSrc = fs.readFileSync(path.resolve('server.ts'), 'utf-8');
    assert.ok(serverSrc.includes('Tu es Evlan'), 'server.ts doit présenter Evlan dans le prompt assistant');
    assert.ok(serverSrc.includes("app.use('/api'"), 'server.ts doit renvoyer du JSON sur tout endpoint /api inconnu');
    assert.ok(serverSrc.includes('ThinkingLevel.MINIMAL'), 'server.ts doit activer ThinkingLevel.MINIMAL pour flash-lite');

    const storeSrc = fs.readFileSync(path.resolve('src/lib/firestoreStore.ts'), 'utf-8');
    assert.ok(storeSrc.includes('Evlan · Rappel 30 min'), 'firestoreStore.ts doit nommer Evlan sur les rappels');

    const unknownApiRes = await fetch(`${BASE_URL}/api/route-inexistante`, { method: 'POST' });
    assert.equal(unknownApiRes.status, 404);
    const unknownApiJson = (await unknownApiRes.json()) as { error?: string };
    assert.ok(Boolean(unknownApiJson.error), 'Endpoint /api inexistant doit renvoyer du JSON et non du HTML');
  });

  await runTest('Accès complet d’Evlan aux données enregistrées de chaque entreprise (orientation, tarifs, équipe, créneaux)', async () => {
    const {
      buildClientAssistantAiPayloadData,
      buildUpcomingAvailableDaysForCompany,
    } = await import('../src/lib/companyDirectoryAi.ts');

    const compA: Company = {
      id: 'comp_a',
      ownerId: 'owner_a',
      name: 'Clinique Lumière',
      sector: 'Santé · Pédiatrie',
      city: 'Libreville',
      locality: 'Batterie IV',
      country: 'Gabon',
      address: 'Avenue des Cocotiers 14',
      publicPhone: '+241 01 77 88 99',
      contactEmail: 'accueil@lumiere.ga',
      latitude: 0.412,
      longitude: 9.435,
      openingDays: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'],
      openingTime: '08:00',
      closingTime: '12:00',
      averageDuration: 60,
      rating: 4.9,
      reviewCount: 31,
    };

    const compB: Company = {
      id: 'comp_b',
      ownerId: 'owner_b',
      name: 'Studio Horizon Tech',
      sector: 'Informatique · Réparation',
      city: 'Lyon',
      locality: 'Part-Dieu',
      country: 'France',
      address: '22 Rue Garibaldi',
      publicPhone: '+33 4 72 00 11 22',
      contactEmail: 'support@horizon-tech.fr',
      latitude: 45.7602,
      longitude: 4.8594,
      openingDays: ['Mardi', 'Samedi'],
      openingTime: '10:00',
      closingTime: '13:00',
      averageDuration: 60,
      rating: 4.7,
      reviewCount: 15,
    };

    const staffA: StaffMember[] = [
      {
        id: 'stf_a1',
        companyId: 'comp_a',
        ownerId: 'owner_a',
        displayName: 'Dr. Mireille Kassa',
        roleTitle: 'Pédiatre',
        specialty: 'Nourrissons & vaccinations',
        active: true,
      },
      {
        id: 'stf_a_inactive',
        companyId: 'comp_a',
        ownerId: 'owner_a',
        displayName: 'Ancien Collaborateur',
        roleTitle: 'Interne',
        specialty: 'Général',
        active: false,
      },
    ];

    const slotsA: TimeSlot[] = [
      {
        id: 'slot_apt_1',
        companyId: 'comp_a',
        ownerId: 'owner_a',
        date: '2026-11-23', // Lundi
        startTime: '08:00',
        endTime: '09:00',
        label: 'Réservé [Dr. Mireille Kassa] · Bilan (Client)',
        active: true,
      },
      {
        id: 'slot_pause_1',
        companyId: 'comp_a',
        ownerId: 'owner_a',
        date: '2026-11-23',
        startTime: '10:00',
        endTime: '11:00',
        label: 'Pause déjeuner / Indisponible',
        active: true,
      },
    ];

    const upcoming = buildUpcomingAvailableDaysForCompany(
      compA,
      staffA,
      slotsA,
      '2026-11-23',
      2,
      10,
    );
    assert.equal(upcoming[0].date, '2026-11-23');
    assert.ok(!upcoming[0].availableTimes.includes('08:00'), 'Créneau réservé doit être exclu');
    assert.ok(!upcoming[0].availableTimes.includes('10:00'), 'Créneau bloqué doit être exclu');
    assert.ok(upcoming[0].availableTimes.includes('09:00'), 'Créneau libre doit être proposé');

    const { companiesPayload, catalogByCompanyPayload } =
      buildClientAssistantAiPayloadData(
        [compA, compB],
        {
          comp_a: {
            services: [
              {
                id: 'srv_a1',
                companyId: 'comp_a',
                ownerId: 'owner_a',
                title: 'Consultation pédiatrique complète',
                category: 'Pédiatrie',
                durationMinutes: 45,
                priceAmount: 35000,
                currency: 'FCFA',
                active: true,
              },
            ],
            staff: staffA,
            slots: slotsA,
          },
          comp_b: {
            services: [
              {
                id: 'srv_b1',
                companyId: 'comp_b',
                ownerId: 'owner_b',
                title: 'Remplacement écran ordinateur portable',
                category: 'Matériel',
                durationMinutes: 60,
                priceAmount: 140,
                currency: 'EUR',
                active: true,
              },
            ],
            staff: [
              {
                id: 'stf_b1',
                companyId: 'comp_b',
                ownerId: 'owner_b',
                displayName: 'Lucas Moreau',
                roleTitle: 'Technicien Senior',
                specialty: 'Microsoudure & écrans',
                active: true,
              },
            ],
            slots: [],
          },
        },
        '2026-11-23',
      );

    assert.equal(companiesPayload.length, 2);
    assert.equal(companiesPayload[0].publicPhone, '+241 01 77 88 99');
    assert.equal(companiesPayload[0].contactEmail, 'accueil@lumiere.ga');
    assert.equal(catalogByCompanyPayload[0].staff.length, 1);
    assert.equal(catalogByCompanyPayload[0].staff[0].displayName, 'Dr. Mireille Kassa');
    assert.equal(catalogByCompanyPayload[1].upcomingAvailableDays[0]?.date, '2026-11-24'); // Mardi

    // Vérification intégration statique
    const assistantSrc = fs.readFileSync(path.resolve('src/pages/ClientAssistantPage.tsx'), 'utf-8');
    assert.ok(assistantSrc.includes('fetchCompanyPublicCatalog'));
    assert.ok(assistantSrc.includes('buildClientAssistantAiPayloadData'));

    const clientHomeSrc = fs.readFileSync(path.resolve('src/pages/ClientHomePage.tsx'), 'utf-8');
    assert.ok(clientHomeSrc.includes('bookingDraft.staffId'));

    const serverSrc = fs.readFileSync(path.resolve('server.ts'), 'utf-8');
    assert.ok(serverSrc.includes('registeredCompaniesDirectory'));

    // Vérification live Evlan avec données complètes (prestation, tarif, intervenant, téléphone)
    const aiRes = await fetch(`${BASE_URL}/api/ai/client-assistant`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message:
          'Je cherche à réparer lécran de mon ordinateur portable à Lyon. Quelle entreprise choisir, avec quel technicien, à quel tarif et quel est son numéro de téléphone ?',
        history: [],
        currentDateIso: '2026-11-23',
        clientName: 'Paul Durant',
        companies: companiesPayload,
        catalogByCompany: catalogByCompanyPayload,
        clientAppointments: [],
      }),
    });
    const aiData = (await aiRes.json()) as {
      reply?: string;
      recommendedCompanies?: Array<{
        companyId: string;
        matchedServiceId?: string | null;
        matchedStaffId?: string | null;
        matchedStaffName?: string | null;
      }>;
      bookingDraft?: { companyId: string; serviceId?: string | null; staffId?: string | null } | null;
      error?: string;
    };
    assert.equal(aiRes.status, 200, `Erreur Evlan annuaire complet: ${aiData.error ?? aiRes.status}`);
    assert.ok((aiData.reply ?? '').length > 15);
    assert.ok(
      aiData.reply?.includes('140') || aiData.reply?.includes('Horizon'),
      'Evlan doit citer les informations enregistrées (nom ou tarif)',
    );
    assert.ok(
      aiData.recommendedCompanies?.some((c) => c.companyId === 'comp_b'),
      'Evlan doit recommander Studio Horizon Tech (comp_b)',
    );
  });

  await runTest('Renommage Planning financier (5 langues) & restauration interface de début (splash)', () => {
    assert.equal(translate('fr', 'nav.analytics'), 'Planning financier');
    for (const lang of SUPPORTED_LANGUAGES) {
      assert.ok(translate(lang.code, 'nav.analytics').length > 0, `nav.analytics doit être traduit en ${lang.code}`);
      assert.equal(hasCompleteTranslations(lang.code), true, `Traductions complètes requises pour ${lang.code}`);
    }

    const layoutSrc = fs.readFileSync(path.resolve('src/components/Layout.tsx'), 'utf-8');
    assert.ok(
      layoutSrc.includes("mobileLabel: t('nav.analytics')") &&
        layoutSrc.includes('AppFinancialPlanningIcon'),
      'Layout doit afficher Planning financier avec AppFinancialPlanningIcon',
    );

    const brandSrc = fs.readFileSync(path.resolve('src/components/RdvProBrandMark.tsx'), 'utf-8');
    const homeSrc = fs.readFileSync(path.resolve('src/pages/HomePage.tsx'), 'utf-8');
    assert.ok(
      brandSrc.includes('RdvProSplashIcon') &&
        brandSrc.includes("variant === 'splash'") &&
        !brandSrc.includes('line-icon-badge'),
      'RdvProBrandMark doit réintégrer le logo RDV Pro original partout sans pastille line-icon-badge',
    );
    assert.ok(
      homeSrc.includes('variant="splash"') && homeSrc.includes('bg-[#7be328]'),
      'HomePage doit restaurer l’écran d’accueil de début avec le logo et les cercles vert citron',
    );
  });

  console.log(`\n=== RÉSUMÉ DES TESTS : ${passed} réussis, ${failed} échoués ===`);
  if (failed > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
