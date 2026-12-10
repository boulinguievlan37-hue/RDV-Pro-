import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, Loader2, Sparkles, X } from 'lucide-react';
import type {
  Appointment,
  AppointmentAnalysis,
  Company,
  ServiceItem,
  StaffMember,
  UserProfile,
} from '../types.ts';
import { analyzeAppointmentRequest, formatMoney } from '../lib/api.ts';
import {
  createAppointmentRecord,
  subscribeCompanyServices,
  subscribeCompanyStaff,
} from '../lib/firestoreStore.ts';
import { useAppPreferences } from '../context/AppPreferencesContext.tsx';
import { AnalysisPanel } from './AnalysisPanel.tsx';
import { AvatarMedia } from './AvatarMedia.tsx';
import { PhoneNumberInput } from './PhoneNumberInput.tsx';

function getTomorrowIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

export function RequestModal({
  company,
  actorUid,
  defaultProfile,
  initialReason = '',
  initialDate,
  initialTime,
  initialStaffId = '',
  onClose,
  onCreated,
}: {
  company: Company;
  actorUid: string;
  defaultProfile: UserProfile | null;
  initialReason?: string;
  initialDate?: string;
  initialTime?: string;
  initialStaffId?: string;
  onClose: () => void;
  onCreated: (appointment: Appointment) => void;
}) {
  const { locale, countryPreset, t } = useAppPreferences();
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [selectedServiceId, setSelectedServiceId] = useState<string>('');
  const [selectedStaffId, setSelectedStaffId] = useState<string>(initialStaffId);

  const [form, setForm] = useState({
    name: defaultProfile?.displayName || 'Alex Martin',
    email: defaultProfile?.email || 'client@rdvpro.fr',
    phone: defaultProfile?.phone || `${countryPreset.phonePrefix} 06 12 34 56`,
    profession: defaultProfile?.profession || t('clientHome.defaultProfession'),
    date: initialDate || getTomorrowIso(),
    time: initialTime || '09:30',
    reason: initialReason,
  });

  const [analysis, setAnalysis] = useState<AppointmentAnalysis | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    const unsubServices = subscribeCompanyServices(company.id, (items) => {
      setServices(items.filter((s) => s.active));
    });
    const unsubStaff = subscribeCompanyStaff(company.id, (items) => {
      setStaff(items.filter((m) => m.active));
    });
    return () => {
      unsubServices();
      unsubStaff();
    };
  }, [company.id]);

  const selectedService = services.find((s) => s.id === selectedServiceId) ?? null;
  const selectedStaff = staff.find((m) => m.id === selectedStaffId) ?? null;

  const runAnalysis = async () => {
    if (!form.date || form.reason.trim().length < 3) return;
    setAnalyzing(true);
    setAnalyzeError(null);
    try {
      const result = await analyzeAppointmentRequest({
        company: {
          id: company.id,
          name: company.name,
          sector: company.sector,
          openingDays: company.openingDays,
          openingTime: company.openingTime,
          closingTime: company.closingTime,
          averageDuration: company.averageDuration,
        },
        services,
        staff,
        existingSlots: [],
        reason: form.reason.trim(),
        requestedDate: form.date,
        requestedTime: form.time || null,
        clientName: form.name.trim(),
      });
      setAnalysis(result);
      if (result.matchedServiceId && !selectedServiceId) {
        setSelectedServiceId(result.matchedServiceId);
      }
    } catch (err) {
      setAnalyzeError(
        err instanceof Error
          ? err.message
          : t('modals.analyzeErr'),
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);
    try {
      const created = await createAppointmentRecord(actorUid, {
        company,
        clientUid: actorUid,
        clientName: form.name,
        clientEmail: form.email,
        clientPhone: form.phone,
        clientProfession: form.profession,
        clientPhotoUrl: defaultProfile?.photoUrl ?? null,
        service: selectedService,
        staff: selectedStaff,
        requestedDate: form.date,
        requestedTime: form.time || undefined,
        reason: form.reason,
        analysis,
      });
      onCreated(created);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : t('modals.submitErr'),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/35 p-0 backdrop-blur-xs md:items-center md:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="request-modal-title"
    >
      <div className="max-h-[92dvh] w-full max-w-xl overflow-auto rounded-t-2xl border border-border bg-card p-6 shadow-xl md:rounded-2xl md:p-7 animate-rise">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <AvatarMedia
              src={company.logoUrl}
              alt={company.name}
              kind="company"
              sizeClass="size-12"
              roundedClass="rounded-xl"
              iconSize={20}
            />
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#2f6f1d]">{t('modals.newRequestBadge')}</p>
              <h2 id="request-modal-title" className="mt-0.5 display text-2xl font-bold text-foreground">
                {company.name}
              </h2>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {company.sector} · {company.address}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('header.close')}
            data-testid="button-close-request"
            className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mb-5 flex items-start gap-3 rounded-xl border border-[#d6ebc0] bg-[#edf9df]/70 p-3.5 text-xs leading-relaxed text-[#253123]">
          <Sparkles size={16} className="mt-0.5 shrink-0 text-[#2f6f1d]" />
          <span>
            {t('modals.aiBanner')} ({company.openingTime} – {company.closingTime})
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {(services.length > 0 || staff.length > 0) && (
            <div className="grid gap-4 md:grid-cols-2">
              {services.length > 0 && (
                <label className="block text-sm font-semibold text-foreground">
                  {t('modals.desiredService')}
                  <select
                    value={selectedServiceId}
                    onChange={(e) => setSelectedServiceId(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm font-normal outline-none focus:border-[#2f6f1d]"
                  >
                    <option value="">{t('modals.aiIdentifyOpt')}</option>
                    {services.map((srv) => (
                      <option key={srv.id} value={srv.id}>
                        {srv.title} ({srv.durationMinutes} {t('modals.minutesUnit')} ·{' '}
                        {formatMoney(srv.priceAmount, srv.currency, locale)})
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {staff.length > 0 && (
                <label className="block text-sm font-semibold text-foreground">
                  {t('modals.desiredStaff')}
                  <select
                    value={selectedStaffId}
                    onChange={(e) => setSelectedStaffId(e.target.value)}
                    data-testid="select-request-staff"
                    className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm font-normal outline-none focus:border-[#2f6f1d]"
                  >
                    <option value="">{t('modals.anyStaff')}</option>
                    {staff.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.displayName} — {m.roleTitle}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            <label className="block text-sm font-semibold text-foreground">
              {t('clientProfile.fullName')}
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                data-testid="input-client-name"
                className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm font-normal outline-none focus:border-[#2f6f1d] focus:ring-3 focus:ring-[#a3eb58]/25"
              />
            </label>
            <label className="block text-sm font-semibold text-foreground">
              {t('clientProfile.personalEmail')}
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                data-testid="input-client-email"
                className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm font-normal outline-none focus:border-[#2f6f1d] focus:ring-3 focus:ring-[#a3eb58]/25"
              />
            </label>
            <div className="block text-sm font-semibold text-foreground">
              <span>{t('clientProfile.phone')}</span>
              <div className="mt-1.5">
                <PhoneNumberInput
                  value={form.phone}
                  onChange={(nextPhone) => setForm((prev) => ({ ...prev, phone: nextPhone }))}
                  countryName={defaultProfile?.country || company.country || countryPreset.code}
                  required
                  testId="input-client-phone"
                />
              </div>
            </div>
            <label className="block text-sm font-semibold text-foreground">
              {t('clientProfile.profession')}
              <input
                type="text"
                required
                value={form.profession}
                onChange={(e) => setForm({ ...form, profession: e.target.value })}
                data-testid="input-client-profession"
                className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm font-normal outline-none focus:border-[#2f6f1d] focus:ring-3 focus:ring-[#a3eb58]/25"
              />
            </label>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="block text-sm font-semibold text-foreground">
              {t('clientHome.dateLabel')}
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => {
                  setForm({ ...form, date: e.target.value });
                  setAnalysis(null);
                }}
                data-testid="input-request-date"
                className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 font-mono text-sm font-normal tabular-nums outline-none focus:border-[#2f6f1d] focus:ring-3 focus:ring-[#a3eb58]/25"
              />
            </label>
            <label className="block text-sm font-semibold text-foreground">
              {t('clientHome.timeLabel')}
              <input
                type="time"
                value={form.time}
                onChange={(e) => {
                  setForm({ ...form, time: e.target.value });
                  setAnalysis(null);
                }}
                data-testid="input-request-time"
                className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 font-mono text-sm font-normal tabular-nums outline-none focus:border-[#2f6f1d] focus:ring-3 focus:ring-[#a3eb58]/25"
              />
            </label>
          </div>

          <label className="block text-sm font-semibold text-foreground">
            {t('modals.reasonLabel')}
            <textarea
              required
              value={form.reason}
              onChange={(e) => {
                setForm({ ...form, reason: e.target.value });
                setAnalysis(null);
              }}
              placeholder={t('modals.reasonPh')}
              data-testid="input-request-reason"
              className="mt-1.5 min-h-24 w-full resize-y rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm font-normal outline-none focus:border-[#2f6f1d] focus:ring-3 focus:ring-[#a3eb58]/25"
            />
          </label>

          <button
            type="button"
            onClick={() => void runAnalysis()}
            disabled={analyzing || !form.date || form.reason.trim().length < 3}
            data-testid="button-analyze-request"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#cbe8a6] bg-[#edf9df]/70 px-4 py-2.5 text-sm font-semibold text-[#181b18] transition-colors hover:bg-[#edf9df] disabled:cursor-not-allowed disabled:opacity-55"
          >
            {analyzing ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>{t('modals.analyzingAi')}</span>
              </>
            ) : (
              <>
                <Sparkles size={16} className="text-[#2f6f1d]" />
                <span>{t('modals.analyzeMyRequest')}</span>
              </>
            )}
          </button>

          {analysis && <AnalysisPanel analysis={analysis} compact />}

          {analyzeError && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-destructive">
              {analyzeError}
            </p>
          )}

          {submitError && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-destructive">
              {submitError}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            data-testid="button-submit-request"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#a3eb58] px-4 py-3 text-sm font-bold text-[#181b18] transition-colors hover:bg-[#93df46] disabled:cursor-not-allowed disabled:opacity-55"
          >
            {submitting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>{t('modals.savingFirestore')}</span>
              </>
            ) : (
              <>
                <span>{t('modals.sendMyRequest')}</span>
                <ArrowRight size={16} className="rtl:rotate-180" />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
