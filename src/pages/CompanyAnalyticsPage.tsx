import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Download,
  FileText,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { AppCalendarIcon } from '../components/AppIcons.tsx';
import type { Appointment, AppointmentUrgency, Company } from '../types.ts';
import { downloadAppointmentsCsv, formatMoney } from '../lib/api.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useAppPreferences } from '../context/AppPreferencesContext.tsx';
import {
  formatMonthLabel,
  formatTpl,
  getCurrencyForCountry,
  translateUrgency,
} from '../lib/i18n.ts';
import { computeCompanyBiMetrics } from '../lib/siValidation.ts';
import {
  computeMonthlyPerformanceReport,
  downloadMonthlyPerformancePdf,
  listAvailableReportMonths,
} from '../lib/monthlyReport.ts';
import {
  subscribeCompanies,
  subscribeCompanyAppointments,
} from '../lib/firestoreStore.ts';
import { AuthGateBanner } from '../components/AuthGateBanner.tsx';
import { Layout } from '../components/Layout.tsx';
import { QueryState } from '../components/QueryState.tsx';

export function CompanyAnalyticsPage({
  currentPath,
  navigate,
  companyId,
  onSelectCompanyId,
}: {
  currentPath: string;
  navigate: (path: string) => void;
  companyId: string;
  onSelectCompanyId: (id: string) => void;
}) {
  const { user, authReady, profile } = useAuth();
  const { locale, defaultCurrency, language, t } = useAppPreferences();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [selectedMonth, setSelectedMonth] = useState<string>(() =>
    new Date().toISOString().slice(0, 7),
  );
  const [pdfFeedback, setPdfFeedback] = useState<string | null>(null);

  const ownedCompanies = useMemo(
    () => (user ? companies.filter((c) => c.ownerId === user.uid) : []),
    [companies, user],
  );
  const activeCompany = useMemo(
    () =>
      ownedCompanies.find((c) => c.id === (profile?.activeCompanyId ?? companyId)) ??
      ownedCompanies[0] ??
      null,
    [ownedCompanies, profile?.activeCompanyId, companyId],
  );
  const companyCurrency = useMemo(
    () => getCurrencyForCountry(activeCompany?.country, defaultCurrency || 'EUR'),
    [activeCompany?.country, defaultCurrency],
  );

  useEffect(() => {
    if (activeCompany && activeCompany.id !== companyId) {
      onSelectCompanyId(activeCompany.id);
    }
  }, [activeCompany, companyId, onSelectCompanyId]);

  useEffect(() => subscribeCompanies(setCompanies), []);

  useEffect(() => {
    if (!user || !activeCompany) {
      setAppointments([]);
      return;
    }
    return subscribeCompanyAppointments(user.uid, activeCompany.id, setAppointments);
  }, [user, activeCompany]);

  const availableMonths = useMemo(
    () => listAvailableReportMonths(appointments),
    [appointments],
  );

  useEffect(() => {
    if (availableMonths.length > 0 && !availableMonths.includes(selectedMonth)) {
      setSelectedMonth(availableMonths[0]);
    }
  }, [availableMonths, selectedMonth]);

  const monthlyReport = useMemo(
    () => computeMonthlyPerformanceReport(appointments, selectedMonth),
    [appointments, selectedMonth],
  );
  const selectedMonthLabel = useMemo(
    () => formatMonthLabel(selectedMonth, locale),
    [selectedMonth, locale],
  );

  const analytics = useMemo(() => {
    const metrics = computeCompanyBiMetrics(appointments);
    const serviceBreakdown = new Map<
      string,
      { count: number; confirmed: number; revenue: number }
    >();

    for (const apt of appointments) {
      const srvName = apt.serviceName || t('aptDetail.generalService');
      const prev = serviceBreakdown.get(srvName) ?? { count: 0, confirmed: 0, revenue: 0 };
      const isConverted = apt.status === 'confirmed' || apt.status === 'completed';
      serviceBreakdown.set(srvName, {
        count: prev.count + 1,
        confirmed: prev.confirmed + (isConverted ? 1 : 0),
        revenue: prev.revenue + (apt.status !== 'cancelled' ? apt.priceAmount ?? 0 : 0),
      });
    }

    const servicesRanked = Array.from(serviceBreakdown.entries())
      .map(([name, data]) => ({
        name,
        ...data,
        conversionPct: data.count > 0 ? Math.round((data.confirmed / data.count) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);

    return {
      ...metrics,
      servicesRanked,
    };
  }, [appointments, t]);

  const handleDownloadMonthlyPdf = () => {
    if (!activeCompany) return;
    const filename = downloadMonthlyPerformancePdf(activeCompany, monthlyReport);
    setPdfFeedback(`${filename} · ${selectedMonthLabel}`);
  };

  return (
    <Layout space="company" currentPath={currentPath} navigate={navigate}>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#2f6f1d]">{t('nav.analytics')}</p>
          <h1 className="mt-1 display text-2xl font-bold tracking-tight text-foreground md:text-3xl">
            {t('analytics.title')}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t('analytics.subtitle')}
          </p>
        </div>

        {user && activeCompany && (
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-card px-3.5 text-sm font-semibold text-foreground">
              <AppCalendarIcon size={14} className="text-[#181b18]" aria-hidden={true} />
              <select
                value={selectedMonth}
                onChange={(e) => {
                  setSelectedMonth(e.target.value);
                  setPdfFeedback(null);
                }}
                aria-label={t('analytics.title')}
                data-testid="select-report-month"
                className="bg-transparent text-sm font-semibold text-foreground outline-none"
              >
                {availableMonths.map((monthIso) => (
                  <option key={monthIso} value={monthIso}>
                    {formatMonthLabel(monthIso, locale)}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={handleDownloadMonthlyPdf}
              data-testid="button-download-monthly-pdf"
              className="inline-flex h-10 items-center gap-2 whitespace-nowrap shrink-0 rounded-full bg-[#1c1f1d] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#2c312e]"
            >
              <FileText size={15} aria-hidden="true" />
              <span>{t('analytics.monthlyPdf')}</span>
            </button>
            <button
              type="button"
              onClick={() => downloadAppointmentsCsv(activeCompany, appointments)}
              disabled={appointments.length === 0}
              className="inline-flex h-10 items-center gap-2 whitespace-nowrap shrink-0 rounded-full bg-[#a3eb58] px-4 text-sm font-bold text-[#181b18] transition-colors hover:bg-[#93df46] disabled:opacity-55"
            >
              <Download size={15} aria-hidden="true" />
              <span>{t('analytics.exportCsv')}</span>
            </button>
          </div>
        )}
      </div>

      {pdfFeedback && (
        <div
          className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-[#cbe8a6] bg-[#edf9df] px-4 py-3 text-xs font-medium text-[#181b18]"
          data-testid="status-pdf-generated"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 size={15} className="shrink-0 text-[#2f6f1d]" aria-hidden="true" />
            <span>{pdfFeedback}</span>
          </span>
          <button
            type="button"
            onClick={() => setPdfFeedback(null)}
            className="text-xs font-semibold text-[#2f6f1d] underline-offset-2 hover:underline"
          >
            {t('analytics.close')}
          </button>
        </div>
      )}

      {authReady && !user ? (
        <AuthGateBanner
          title={t('analytics.authTitle')}
          detail={t('analytics.authDetail')}
        />
      ) : !activeCompany ? (
        <QueryState
          empty
          emptyTitle={t('analytics.noCompanyTitle')}
          emptyDetail={t('analytics.noCompanyDetail')}
        />
      ) : (
        <div className="space-y-7">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-3xl border border-[#e1eae0] bg-card p-5 shadow-2xs">
              <span className="line-icon-badge size-10 text-[#2f6f1d]">
                <BarChart3 size={18} aria-hidden="true" />
              </span>
              <p className="mt-3 text-xs font-medium text-[#5f6c60]">{t('analytics.totalVolume')}</p>
              <p className="mt-1 display text-2xl font-extrabold text-[#181b18] tabular-nums">
                {analytics.total}
              </p>
            </div>

            <div className="rounded-3xl border border-[#cbe8a6] bg-[#edf9df]/70 p-5 shadow-2xs">
              <span className="line-icon-badge size-10 text-[#2f6f1d]">
                <CheckCircle2 size={18} aria-hidden="true" />
              </span>
              <p className="mt-3 text-xs font-medium text-[#2f6f1d]">{t('analytics.conversionRate')}</p>
              <p className="mt-1 display text-2xl font-extrabold text-[#181b18] tabular-nums">
                {analytics.confirmationRate} %
              </p>
            </div>

            <div className="rounded-3xl border border-[#e1eae0] bg-card p-5 shadow-2xs">
              <span className="line-icon-badge size-10 text-[#2f6f1d]">
                <TrendingUp size={18} aria-hidden="true" />
              </span>
              <p className="mt-3 text-xs font-medium text-[#5f6c60]">
                {t('analytics.forecastRevenue')}
              </p>
              <p className="mt-1 font-mono text-xl font-extrabold text-[#181b18] tabular-nums">
                {formatMoney(analytics.estimatedRevenue, companyCurrency, locale)}
              </p>
            </div>

            <div className="rounded-3xl border border-amber-200/80 bg-amber-50/45 p-5 shadow-2xs">
              <span className="line-icon-badge size-10 text-amber-800">
                <AlertTriangle size={18} aria-hidden="true" />
              </span>
              <p className="mt-3 text-xs font-medium text-amber-900">
                {t('analytics.emergenciesPriority')}
              </p>
              <p className="mt-1 display text-2xl font-extrabold text-amber-900 tabular-nums">
                {analytics.priorityCount}
              </p>
            </div>
          </div>

          {/* Monthly Conversion & Performance Card */}
          <div className="rounded-3xl border border-[#e1eae0] bg-card p-6 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eef3eb] pb-4">
              <div>
                <p className="text-xs font-semibold text-[#2f6f1d]">
                  {formatTpl(t('analytics.monthlySummary'), { month: selectedMonthLabel })}
                </p>
                <h2 className="mt-0.5 display text-lg font-bold text-[#181b18]">
                  {t('analytics.conversionFunnelSub')}
                </h2>
              </div>
              <button
                type="button"
                onClick={handleDownloadMonthlyPdf}
                className="inline-flex h-9 items-center gap-2 rounded-full border border-[#cbe8a6] bg-[#edf9df] px-3.5 text-xs font-bold text-[#2f6f1d] transition-colors hover:bg-[#dff4c4]"
              >
                <FileText size={14} aria-hidden="true" />
                <span>{t('analytics.downloadPdf')} ({monthlyReport.monthIso})</span>
              </button>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-[#e1eae0] bg-[#f8faf7] p-4">
                <p className="text-xs font-medium text-[#5f6c60]">
                  {t('analytics.grossConversion')}
                </p>
                <p
                  className="mt-1 display text-2xl font-bold text-[#2f6f1d] tabular-nums"
                  data-testid="metric-monthly-conversion-rate"
                >
                  {monthlyReport.conversionRatePct} %
                </p>
                <p className="mt-1 text-[11px] text-[#5f6c60]">
                  {formatTpl(t('analytics.confirmedCompletedSub'), { count: monthlyReport.confirmedCount })} / {monthlyReport.totalRequests}
                </p>
              </div>

              <div className="rounded-2xl border border-[#e1eae0] bg-[#f8faf7] p-4">
                <p className="text-xs font-medium text-[#5f6c60]">
                  {t('analytics.netConversion')}
                </p>
                <p className="mt-1 display text-2xl font-bold text-[#181b18] tabular-nums">
                  {monthlyReport.netConversionRatePct} %
                </p>
                <p className="mt-1 text-[11px] text-[#5f6c60]">
                  {monthlyReport.proposedCount} {t('dashboard.filterProposed').toLowerCase()} · {monthlyReport.pendingCount} {t('dashboard.filterPending').toLowerCase()}
                </p>
              </div>

              <div className="rounded-2xl border border-[#e1eae0] bg-[#f8faf7] p-4">
                <p className="text-xs font-medium text-[#5f6c60]">{t('analytics.cancelRate')}</p>
                <p className="mt-1 display text-2xl font-bold text-[#181b18] tabular-nums">
                  {monthlyReport.cancellationRatePct} %
                </p>
                <p className="mt-1 text-[11px] text-[#5f6c60]">
                  {monthlyReport.cancelledCount} · {selectedMonthLabel}
                </p>
              </div>

              <div className="rounded-2xl border border-[#e1eae0] bg-[#f8faf7] p-4">
                <p className="text-xs font-medium text-[#5f6c60]">
                  {formatTpl(t('analytics.confirmedRevenueSub'), { month: selectedMonthLabel })}
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-[#181b18] tabular-nums">
                  {formatMoney(monthlyReport.confirmedRevenue, companyCurrency, locale)}
                </p>
                <p className="mt-1 text-[11px] text-[#5f6c60]">
                  {formatTpl(t('analytics.forecastPrefix'), {
                    amount: formatMoney(monthlyReport.estimatedRevenue, companyCurrency, locale),
                  })}
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-7 lg:grid-cols-2">
            <div className="rounded-3xl border border-[#e1eae0] bg-card p-6 shadow-2xs">
              <h2 className="display text-lg font-bold text-[#181b18]">
                {t('analytics.urgencyBreakdownTitle')}
              </h2>
              <p className="mt-1 text-xs text-[#5f6c60]">
                {t('analytics.aiQualificationSub')}
              </p>
              <div className="mt-5 space-y-4">
                {(['emergency', 'high', 'normal', 'low'] as AppointmentUrgency[]).map((key) => {
                  const count = analytics.urgencyMap[key];
                  const pct =
                    analytics.total > 0 ? Math.round((count / analytics.total) * 100) : 0;
                  const barTone =
                    key === 'emergency'
                      ? 'bg-destructive'
                      : key === 'high'
                        ? 'bg-amber-600'
                        : key === 'normal'
                          ? 'bg-[#a3eb58]'
                          : 'bg-[#1c1f1d]';
                  return (
                    <div key={key}>
                      <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
                        <span className="text-[#181b18]">{translateUrgency(key, language)}</span>
                        <span className="font-mono text-[#5f6c60] tabular-nums">
                          {count} ({pct} %)
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className={`h-full rounded-full transition-all ${barTone}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 flex items-center justify-between rounded-2xl border border-[#cbe8a6] bg-[#edf9df]/70 p-4 text-xs">
                <span className="flex items-center gap-2 font-semibold text-[#2f6f1d]">
                  <Sparkles size={15} aria-hidden="true" />
                  <span>
                    {formatTpl(t('analytics.aiQualifiedCases'), {
                      count: analytics.aiTriagedCount,
                      total: analytics.total,
                    })}
                  </span>
                </span>
                <span className="font-mono font-bold text-[#181b18] tabular-nums">
                  {analytics.aiTriagedCount} / {analytics.total}
                </span>
              </div>
            </div>

            <div className="rounded-3xl border border-[#e1eae0] bg-card p-6 shadow-2xs">
              <h2 className="display text-lg font-bold text-[#181b18]">
                {formatTpl(t('analytics.servicePerformanceTitle'), { month: selectedMonthLabel })}
              </h2>
              <p className="mt-1 text-xs text-[#5f6c60]">
                {t('analytics.conversionFunnelSub')}
              </p>
              {analytics.servicesRanked.length === 0 ? (
                <p className="py-10 text-center text-sm text-[#5f6c60]">
                  {t('analytics.noDataForMonth')}
                </p>
              ) : (
                <div className="mt-5 overflow-x-auto">
                  <table className="w-full text-start text-sm">
                    <thead>
                      <tr className="border-b border-[#eef3eb] text-xs text-[#5f6c60]">
                        <th className="pb-2.5 font-semibold">{t('analytics.tableService')}</th>
                        <th className="pb-2.5 text-end font-semibold">{t('analytics.tableRequests')}</th>
                        <th className="pb-2.5 text-end font-semibold">{t('analytics.tableRate')}</th>
                        <th className="pb-2.5 text-end font-semibold">{t('analytics.tableRevenue')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#eef3eb]">
                      {analytics.servicesRanked.map((row) => (
                        <tr key={row.name} className="h-11">
                          <td className="pe-3 font-medium text-[#181b18]">{row.name}</td>
                          <td className="px-2 text-end font-mono tabular-nums text-[#5f6c60]">
                            {row.count}
                          </td>
                          <td className="px-2 text-end font-mono font-semibold tabular-nums text-[#2f6f1d]">
                            {row.conversionPct} %
                          </td>
                          <td className="ps-2 text-end font-mono font-semibold tabular-nums text-[#181b18]">
                            {formatMoney(row.revenue, companyCurrency, locale)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
