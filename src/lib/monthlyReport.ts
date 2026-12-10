import { jsPDF } from 'jspdf';
import type { Appointment, AppointmentUrgency, Company } from '../types.ts';
import { formatMoney } from './api.ts';

export interface MonthlyServiceStat {
  name: string;
  total: number;
  confirmed: number;
  conversionRatePct: number;
  revenue: number;
}

export interface MonthlyStaffStat {
  name: string;
  total: number;
  confirmed: number;
  conversionRatePct: number;
}

export interface MonthlyUrgencyStat {
  key: AppointmentUrgency;
  label: string;
  count: number;
  pct: number;
}

export interface MonthlyPerformanceReport {
  monthIso: string;
  monthLabel: string;
  totalRequests: number;
  confirmedCount: number;
  completedCount: number;
  proposedCount: number;
  pendingCount: number;
  cancelledCount: number;
  conversionRatePct: number;
  netConversionRatePct: number;
  cancellationRatePct: number;
  estimatedRevenue: number;
  confirmedRevenue: number;
  aiTriagedCount: number;
  urgencyBreakdown: MonthlyUrgencyStat[];
  serviceBreakdown: MonthlyServiceStat[];
  staffBreakdown: MonthlyStaffStat[];
}

const URGENCY_LABELS_FR: Record<AppointmentUrgency, string> = {
  emergency: 'Urgence critique',
  high: 'Prioritaire',
  normal: 'Standard',
  low: 'Faible',
};

export function formatMonthLabelFr(monthIso: string): string {
  const match = monthIso.match(/^(\d{4})-(\d{2})$/);
  if (!match) return monthIso;
  const dt = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 15));
  const label = new Intl.DateTimeFormat('fr-FR', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dt);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function listAvailableReportMonths(appointments: Appointment[]): string[] {
  const months = new Set<string>([new Date().toISOString().slice(0, 7)]);
  for (const apt of appointments) {
    const d = (apt.proposedDate ?? apt.requestedDate ?? '').slice(0, 7);
    if (/^\d{4}-\d{2}$/.test(d)) {
      months.add(d);
    }
  }
  return Array.from(months).sort((a, b) => b.localeCompare(a));
}

export function computeMonthlyPerformanceReport(
  appointments: Appointment[],
  monthIso: string,
): MonthlyPerformanceReport {
  const monthly = appointments.filter((apt) =>
    (apt.proposedDate ?? apt.requestedDate ?? '').startsWith(monthIso),
  );

  const totalRequests = monthly.length;
  const completedCount = monthly.filter((a) => a.status === 'completed').length;
  const confirmedCount = monthly.filter(
    (a) => a.status === 'confirmed' || a.status === 'completed',
  ).length;
  const proposedCount = monthly.filter((a) => a.status === 'proposed').length;
  const pendingCount = monthly.filter((a) => a.status === 'pending').length;
  const cancelledCount = monthly.filter((a) => a.status === 'cancelled').length;

  const conversionRatePct =
    totalRequests > 0 ? Math.round((confirmedCount / totalRequests) * 100) : 0;
  const activeDenominator = totalRequests - cancelledCount;
  const netConversionRatePct =
    activeDenominator > 0 ? Math.round((confirmedCount / activeDenominator) * 100) : 0;
  const cancellationRatePct =
    totalRequests > 0 ? Math.round((cancelledCount / totalRequests) * 100) : 0;

  const estimatedRevenue = monthly.reduce(
    (acc, a) => (a.status !== 'cancelled' ? acc + (a.priceAmount ?? 0) : acc),
    0,
  );
  const confirmedRevenue = monthly.reduce(
    (acc, a) =>
      a.status === 'confirmed' || a.status === 'completed' ? acc + (a.priceAmount ?? 0) : acc,
    0,
  );
  const aiTriagedCount = monthly.filter((a) => Boolean(a.aiSummary)).length;

  const urgencyOrder: AppointmentUrgency[] = ['emergency', 'high', 'normal', 'low'];
  const urgencyBreakdown: MonthlyUrgencyStat[] = urgencyOrder.map((key) => {
    const count = monthly.filter((a) => a.urgency === key).length;
    return {
      key,
      label: URGENCY_LABELS_FR[key],
      count,
      pct: totalRequests > 0 ? Math.round((count / totalRequests) * 100) : 0,
    };
  });

  const serviceMap = new Map<string, { total: number; confirmed: number; revenue: number }>();
  const staffMap = new Map<string, { total: number; confirmed: number }>();

  for (const apt of monthly) {
    const srvName = apt.serviceName || 'Prestation générale';
    const prevSrv = serviceMap.get(srvName) ?? { total: 0, confirmed: 0, revenue: 0 };
    const isConverted = apt.status === 'confirmed' || apt.status === 'completed';
    serviceMap.set(srvName, {
      total: prevSrv.total + 1,
      confirmed: prevSrv.confirmed + (isConverted ? 1 : 0),
      revenue: prevSrv.revenue + (apt.status !== 'cancelled' ? apt.priceAmount ?? 0 : 0),
    });

    const stfName = apt.staffName || 'Non assigné';
    const prevStf = staffMap.get(stfName) ?? { total: 0, confirmed: 0 };
    staffMap.set(stfName, {
      total: prevStf.total + 1,
      confirmed: prevStf.confirmed + (isConverted ? 1 : 0),
    });
  }

  const serviceBreakdown: MonthlyServiceStat[] = Array.from(serviceMap.entries())
    .map(([name, val]) => ({
      name,
      total: val.total,
      confirmed: val.confirmed,
      conversionRatePct: val.total > 0 ? Math.round((val.confirmed / val.total) * 100) : 0,
      revenue: val.revenue,
    }))
    .sort((a, b) => b.total - a.total);

  const staffBreakdown: MonthlyStaffStat[] = Array.from(staffMap.entries())
    .map(([name, val]) => ({
      name,
      total: val.total,
      confirmed: val.confirmed,
      conversionRatePct: val.total > 0 ? Math.round((val.confirmed / val.total) * 100) : 0,
    }))
    .sort((a, b) => b.total - a.total);

  return {
    monthIso,
    monthLabel: formatMonthLabelFr(monthIso),
    totalRequests,
    confirmedCount,
    completedCount,
    proposedCount,
    pendingCount,
    cancelledCount,
    conversionRatePct,
    netConversionRatePct,
    cancellationRatePct,
    estimatedRevenue,
    confirmedRevenue,
    aiTriagedCount,
    urgencyBreakdown,
    serviceBreakdown,
    staffBreakdown,
  };
}

export function buildMonthlyReportFilename(companyName: string, monthIso: string): string {
  const slug = companyName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `rdvpro-rapport-${monthIso}-${slug || 'etablissement'}.pdf`;
}

export function buildMonthlyReportPdf(
  company: Pick<Company, 'name' | 'sector' | 'city' | 'address' | 'publicPhone' | 'contactEmail'>,
  report: MonthlyPerformanceReport,
): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = 210;
  const margin = 15;
  const contentW = pageW - margin * 2;

  // Header Banner
  doc.setFillColor(28, 31, 29); // #1c1f1d deep charcoal
  doc.rect(0, 0, pageW, 34, 'F');
  doc.setFillColor(163, 235, 88); // #a3eb58 lime accent strip
  doc.rect(0, 34, pageW, 2.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('RDV PRO — RAPPORT DE PERFORMANCE MENSUEL', margin, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`${company.name} · ${company.sector} · ${company.city}`, margin, 22);
  doc.text(`Période : ${report.monthLabel} (${report.monthIso})`, margin, 28);

  let y = 46;

  // KPI Grid (4 boxes)
  const cardGap = 4;
  const cardW = (contentW - cardGap * 3) / 4;
  const kpis = [
    {
      title: 'Volume demandes',
      value: `${report.totalRequests} RDV`,
      sub: `${report.confirmedCount} confirmés / terminés`,
    },
    {
      title: 'Taux de conversion',
      value: `${report.conversionRatePct} %`,
      sub: `Net hors annul. : ${report.netConversionRatePct} %`,
    },
    {
      title: 'Revenu prévisionnel',
      value: formatMoney(report.estimatedRevenue),
      sub: `Confirmé : ${formatMoney(report.confirmedRevenue)}`,
    },
    {
      title: 'Annulations & IA',
      value: `${report.cancellationRatePct} % annul.`,
      sub: `${report.aiTriagedCount} dossiers triés IA`,
    },
  ];

  kpis.forEach((kpi, idx) => {
    const x = margin + idx * (cardW + cardGap);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, y, cardW, 24, 2, 2, 'FD');

    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text(kpi.title.toUpperCase(), x + 3, y + 6);

    doc.setTextColor(47, 111, 29);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.text(kpi.value, x + 3, y + 14);

    doc.setTextColor(71, 85, 105);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(kpi.sub, x + 3, y + 20);
  });

  y += 33;

  // Section 1: Conversion Funnel
  doc.setTextColor(47, 111, 29);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.text('Entonnoir de conversion des rendez-vous', margin, y);
  y += 5;

  const funnelRows = [
    {
      label: 'Confirmés & Terminés',
      count: report.confirmedCount,
      color: [47, 111, 29] as [number, number, number],
    },
    {
      label: 'Créneaux proposés',
      count: report.proposedCount,
      color: [28, 31, 29] as [number, number, number],
    },
    {
      label: 'En attente de réponse',
      count: report.pendingCount,
      color: [217, 119, 6] as [number, number, number],
    },
    {
      label: 'Annulés',
      count: report.cancelledCount,
      color: [200, 55, 65] as [number, number, number],
    },
  ];

  funnelRows.forEach((row) => {
    const pct = report.totalRequests > 0 ? Math.round((row.count / report.totalRequests) * 100) : 0;
    doc.setTextColor(30, 41, 59);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(row.label, margin, y + 4);
    doc.text(`${row.count} (${pct} %)`, margin + 52, y + 4);

    const barX = margin + 80;
    const barW = contentW - 80;
    doc.setFillColor(241, 245, 249);
    doc.roundedRect(barX, y + 1, barW, 4, 1, 1, 'F');
    if (pct > 0) {
      doc.setFillColor(row.color[0], row.color[1], row.color[2]);
      doc.roundedRect(barX, y + 1, Math.max(2, (barW * pct) / 100), 4, 1, 1, 'F');
    }
    y += 8;
  });

  y += 6;

  // Section 2: Service Breakdown Table
  doc.setTextColor(47, 111, 29);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.text('Performance & conversion par prestation', margin, y);
  y += 4;

  // Table header
  doc.setFillColor(241, 245, 249);
  doc.rect(margin, y, contentW, 7.5, 'F');
  doc.setTextColor(51, 65, 85);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('Prestation', margin + 2, y + 5);
  doc.text('Demandes', margin + 88, y + 5, { align: 'right' });
  doc.text('Confirmés', margin + 112, y + 5, { align: 'right' });
  doc.text('Conversion', margin + 138, y + 5, { align: 'right' });
  doc.text('CA prévisionnel', margin + contentW - 2, y + 5, { align: 'right' });
  y += 8;

  if (report.serviceBreakdown.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text('Aucun rendez-vous enregistré sur ce mois.', margin + 2, y + 5);
    y += 10;
  } else {
    report.serviceBreakdown.slice(0, 8).forEach((srv, idx) => {
      if (idx % 2 === 1) {
        doc.setFillColor(248, 250, 252);
        doc.rect(margin, y, contentW, 7, 'F');
      }
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.text(srv.name.slice(0, 42), margin + 2, y + 4.8);
      doc.text(String(srv.total), margin + 88, y + 4.8, { align: 'right' });
      doc.text(String(srv.confirmed), margin + 112, y + 4.8, { align: 'right' });
      doc.text(`${srv.conversionRatePct} %`, margin + 138, y + 4.8, { align: 'right' });
      doc.text(formatMoney(srv.revenue), margin + contentW - 2, y + 4.8, { align: 'right' });
      y += 7;
    });
  }

  y += 8;

  // Section 3: Urgency & Staff Summary (two columns)
  const colW = (contentW - 6) / 2;
  doc.setTextColor(47, 111, 29);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('Répartition des urgences', margin, y);
  doc.text('Charge par praticien / intervenant', margin + colW + 6, y);
  y += 5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  const maxRows = Math.max(
    report.urgencyBreakdown.length,
    Math.min(6, report.staffBreakdown.length || 1),
  );

  for (let i = 0; i < maxRows; i += 1) {
    const urg = report.urgencyBreakdown[i];
    if (urg) {
      doc.setTextColor(30, 41, 59);
      doc.text(`${urg.label} : ${urg.count} (${urg.pct} %)`, margin, y + 4);
    }
    const stf = report.staffBreakdown[i];
    if (stf) {
      doc.setTextColor(30, 41, 59);
      doc.text(
        `${stf.name.slice(0, 26)} : ${stf.confirmed}/${stf.total} (${stf.conversionRatePct} %)`,
        margin + colW + 6,
        y + 4,
      );
    } else if (i === 0 && report.staffBreakdown.length === 0) {
      doc.setTextColor(100, 116, 139);
      doc.text('Aucune affectation sur cette période.', margin + colW + 6, y + 4);
    }
    y += 6;
  }

  // Footer
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, 278, pageW - margin, 278);
  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(
    `${company.name} · ${company.address} · ${company.publicPhone} · ${company.contactEmail}`,
    margin,
    284,
  );
  doc.text(
    `Généré le ${new Date().toLocaleDateString('fr-FR')}`,
    pageW - margin,
    284,
    { align: 'right' },
  );

  return doc;
}

export function downloadMonthlyPerformancePdf(
  company: Pick<Company, 'name' | 'sector' | 'city' | 'address' | 'publicPhone' | 'contactEmail'>,
  report: MonthlyPerformanceReport,
): string {
  const doc = buildMonthlyReportPdf(company, report);
  const filename = buildMonthlyReportFilename(company.name, report.monthIso);
  doc.save(filename);
  return filename;
}
