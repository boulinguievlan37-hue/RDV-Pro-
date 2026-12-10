import { useEffect, useRef, useState } from 'react';
import type { Appointment, Company, CompanySettings, EmailTemplate } from '../types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { sendCompany30mReminderEmailAi } from '../lib/api.ts';
import { renderEmailTemplate } from '../lib/emailTemplates.ts';
import {
  getCompanySettingsDoc,
  markClientReminder30mSent,
  recordCompany30mEmailReminderSent,
  subscribeClientAppointments,
  subscribeCompanies,
  subscribeCompanyEmailTemplates,
  subscribeOwnerAppointments,
} from '../lib/firestoreStore.ts';
import {
  loadNotificationPreferences,
  playNotificationSound,
  sendClient30mReminderBrowserNotification,
} from '../lib/realtimeAlerts.ts';
import {
  buildClient30mReminderMessage,
  findAppointmentsDueForClient30mMessage,
  findAppointmentsDueForCompany30mEmail,
  getMinutesUntilAppointment,
} from '../lib/reminders30m.ts';

export function ReminderScheduler({ navigate }: { navigate: (path: string) => void }) {
  const { user } = useAuth();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [clientAppointments, setClientAppointments] = useState<Appointment[]>([]);
  const [ownerAppointments, setOwnerAppointments] = useState<Appointment[]>([]);

  const settingsCacheRef = useRef<Record<string, CompanySettings | null>>({});
  const templatesCacheRef = useRef<Record<string, EmailTemplate[]>>({});
  const inFlightClientRef = useRef<Set<string>>(new Set());
  const inFlightCompanyRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!user) {
      setCompanies([]);
      setClientAppointments([]);
      setOwnerAppointments([]);
      return;
    }

    const unsubCompanies = subscribeCompanies(setCompanies, () => setCompanies([]));
    const unsubClient = subscribeClientAppointments(
      user.uid,
      setClientAppointments,
      () => setClientAppointments([]),
    );
    const unsubOwner = subscribeOwnerAppointments(
      user.uid,
      null,
      setOwnerAppointments,
      () => setOwnerAppointments([]),
    );

    return () => {
      unsubCompanies();
      unsubClient();
      unsubOwner();
    };
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const owned = companies.filter((c) => c.ownerId === user.uid);
    if (owned.length === 0) return;

    const unsubs: Array<() => void> = [];
    for (const comp of owned) {
      void getCompanySettingsDoc(comp.id)
        .then((s) => {
          settingsCacheRef.current[comp.id] = s;
        })
        .catch(() => {
          settingsCacheRef.current[comp.id] = null;
        });

      unsubs.push(
        subscribeCompanyEmailTemplates(
          comp.id,
          user.uid,
          (list) => {
            templatesCacheRef.current[comp.id] = list;
          },
          () => undefined,
        ),
      );
    }

    return () => {
      for (const unsub of unsubs) unsub();
    };
  }, [companies, user]);

  useEffect(() => {
    if (!user) return;

    const runSchedulerTick = async () => {
      const now = new Date();

      // 1. Client AI 30-minute messaging reminders
      const dueClient = findAppointmentsDueForClient30mMessage(clientAppointments, now);
      for (const apt of dueClient) {
        if (inFlightClientRef.current.has(apt.id)) continue;
        inFlightClientRef.current.add(apt.id);
        try {
          const minsLeft = getMinutesUntilAppointment(apt, now) ?? 30;
          const messageBody = buildClient30mReminderMessage(apt, minsLeft);
          await markClientReminder30mSent(apt, user.uid, messageBody);

          const prefs = loadNotificationPreferences();
          if (prefs.soundEnabled) {
            playNotificationSound(prefs.soundPreset, prefs.volume);
          }
          if (prefs.browserPushEnabled) {
            sendClient30mReminderBrowserNotification(apt, minsLeft, () =>
              navigate('/client/messages'),
            );
          }
        } catch {
          // Will retry on next tick if transient
        } finally {
          inFlightClientRef.current.delete(apt.id);
        }
      }

      // 2. Company AI 30-minute pre-appointment reminder emails
      const ownedById = new Map(
        companies.filter((c) => c.ownerId === user.uid).map((c) => [c.id, c]),
      );

      for (const [compId, comp] of ownedById.entries()) {
        let settings = settingsCacheRef.current[compId];
        if (settings === undefined) {
          try {
            settings = await getCompanySettingsDoc(compId);
            settingsCacheRef.current[compId] = settings;
          } catch {
            settings = null;
          }
        }
        if (settings && settings.aiEnabled === false) continue;

        const compApts = ownerAppointments.filter((a) => a.companyId === compId);
        const dueCompany = findAppointmentsDueForCompany30mEmail(compApts, settings, now);

        for (const apt of dueCompany) {
          if (inFlightCompanyRef.current.has(apt.id)) continue;
          inFlightCompanyRef.current.add(apt.id);
          try {
            const templates = templatesCacheRef.current[compId] ?? [];
            const activeReminderTpl =
              templates.find((t) => t.eventType === 'reminder' && t.active && t.isDefault) ??
              templates.find((t) => t.eventType === 'reminder' && t.active) ??
              null;

            const renderedTemplate = activeReminderTpl
              ? renderEmailTemplate(activeReminderTpl, {
                  clientName: apt.clientName,
                  companyName: comp.name,
                  serviceName: apt.serviceName || 'Rendez-vous',
                  date: apt.proposedDate ?? apt.requestedDate,
                  time: apt.proposedTime ?? apt.requestedTime ?? '09:00',
                  staffName: apt.staffName || 'Équipe',
                  address: [comp.address, comp.city].filter(Boolean).join(', '),
                  phone: comp.publicPhone || '',
                  reason: apt.reason || '',
                })
              : null;

            const dispatch = await sendCompany30mReminderEmailAi({
              company: {
                id: comp.id,
                name: comp.name,
                sector: comp.sector,
                city: comp.city,
                address: comp.address,
                publicPhone: comp.publicPhone,
                contactEmail: comp.contactEmail,
              },
              appointment: {
                id: apt.id,
                clientName: apt.clientName,
                clientEmail: apt.clientEmail,
                serviceName: apt.serviceName ?? null,
                staffName: apt.staffName ?? null,
                date: apt.proposedDate ?? apt.requestedDate,
                time: apt.proposedTime ?? apt.requestedTime ?? '09:00',
                reason: apt.reason,
              },
              reminderTemplate: renderedTemplate,
              aiInstructions: settings?.aiInstructions ?? null,
              aiEnabled: settings?.aiEnabled ?? true,
            });

            await recordCompany30mEmailReminderSent(
              apt,
              user.uid,
              dispatch.sentAtIso,
              dispatch.subject,
              dispatch.deliveryStatus,
            );
          } catch {
            // Will retry cleanly on next interval if transient
          } finally {
            inFlightCompanyRef.current.delete(apt.id);
          }
        }
      }
    };

    void runSchedulerTick();
    const timer = window.setInterval(() => {
      void runSchedulerTick();
    }, 20_000);

    return () => {
      window.clearInterval(timer);
    };
  }, [user, companies, clientAppointments, ownerAppointments, navigate]);

  return null;
}
