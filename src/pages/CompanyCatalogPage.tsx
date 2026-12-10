import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Briefcase, Loader2, Plus, Trash2, Users } from 'lucide-react';
import type { Company, ServiceItem, StaffMember } from '../types.ts';
import { formatMoney } from '../lib/api.ts';
import { useAppPreferences } from '../context/AppPreferencesContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { getCurrencyForCountry, INTERNATIONAL_CURRENCIES } from '../lib/i18n.ts';
import {
  addServiceItem,
  addStaffMember,
  removeServiceItem,
  removeStaffMember,
  subscribeCompanies,
  subscribeCompanyServices,
  subscribeCompanyStaff,
  toggleServiceActive,
  toggleStaffActive,
} from '../lib/firestoreStore.ts';
import { AuthGateBanner } from '../components/AuthGateBanner.tsx';
import { Layout } from '../components/Layout.tsx';
import { QueryState } from '../components/QueryState.tsx';

export function CompanyCatalogPage({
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
  const { defaultCurrency, locale, t, syncCountryFromName } = useAppPreferences();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);

  const [srvForm, setSrvForm] = useState({
    title: '',
    category: 'Prestation',
    durationMinutes: '45',
    priceAmount: '25000',
    currency: defaultCurrency || 'EUR',
  });
  const [currencyManuallySet, setCurrencyManuallySet] = useState(false);
  const syncedCompanyCountryRef = useRef<string>('');
  const [addingService, setAddingService] = useState(false);

  const [stfForm, setStfForm] = useState({
    displayName: '',
    roleTitle: '',
    specialty: '',
  });
  const [addingStaff, setAddingStaff] = useState(false);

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

  const autoCurrency = useMemo(
    () => getCurrencyForCountry(activeCompany?.country, defaultCurrency || 'EUR'),
    [activeCompany?.country, defaultCurrency],
  );

  useEffect(() => {
    setCurrencyManuallySet(false);
  }, [activeCompany?.id]);

  useEffect(() => {
    if (!activeCompany?.country) return;
    const key = `${activeCompany.id}:${activeCompany.country}`;
    if (syncedCompanyCountryRef.current === key) return;
    syncedCompanyCountryRef.current = key;
    syncCountryFromName(activeCompany.country);
  }, [activeCompany?.id, activeCompany?.country, syncCountryFromName]);

  useEffect(() => {
    if (!currencyManuallySet) {
      setSrvForm((prev) =>
        prev.currency === autoCurrency ? prev : { ...prev, currency: autoCurrency },
      );
    }
  }, [autoCurrency, currencyManuallySet]);

  useEffect(() => {
    if (activeCompany && activeCompany.id !== companyId) {
      onSelectCompanyId(activeCompany.id);
    }
  }, [activeCompany, companyId, onSelectCompanyId]);

  useEffect(() => subscribeCompanies(setCompanies), []);

  useEffect(() => {
    if (!activeCompany) {
      setServices([]);
      setStaff([]);
      return;
    }
    const u1 = subscribeCompanyServices(activeCompany.id, setServices);
    const u2 = subscribeCompanyStaff(activeCompany.id, setStaff);
    return () => {
      u1();
      u2();
    };
  }, [activeCompany]);

  const handleAddService = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !activeCompany) return;
    setAddingService(true);
    try {
      await addServiceItem(activeCompany.id, user.uid, {
        title: srvForm.title,
        category: srvForm.category,
        durationMinutes: Number(srvForm.durationMinutes),
        priceAmount: Number(srvForm.priceAmount),
        currency: srvForm.currency,
      });
      setSrvForm({ ...srvForm, title: '' });
    } finally {
      setAddingService(false);
    }
  };

  const handleAddStaff = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !activeCompany) return;
    setAddingStaff(true);
    try {
      await addStaffMember(activeCompany.id, user.uid, stfForm);
      setStfForm({ displayName: '', roleTitle: '', specialty: '' });
    } finally {
      setAddingStaff(false);
    }
  };

  return (
    <Layout space="company" currentPath={currentPath} navigate={navigate}>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#2f6f1d]">{t('nav.companySpace')}</p>
          <h1 className="mt-1 display text-2xl font-bold tracking-tight text-foreground md:text-3xl">
            {t('catalog.title')}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t('catalog.subtitle')}
          </p>
        </div>
      </div>

      {authReady && !user ? (
        <AuthGateBanner
          title={t('catalog.authTitle')}
          detail={t('catalog.authDetail')}
        />
      ) : !activeCompany ? (
        <QueryState
          empty
          emptyTitle={t('catalog.noCompanyTitle')}
          emptyDetail={t('catalog.noCompanyDetail')}
        />
      ) : (
        <div className="grid gap-7 lg:grid-cols-2">
          {/* Services Catalog */}
          <section className="rounded-3xl border border-[#e1eae0] bg-card p-6 shadow-2xs">
            <div className="flex items-center gap-3 border-b border-[#eef3eb] pb-4">
              <span className="line-icon-badge size-10 text-[#2f6f1d]">
                <Briefcase size={18} aria-hidden="true" />
              </span>
              <div>
                <h2 className="display text-lg font-bold text-[#181b18]">
                  {t('catalog.services')} ({services.length})
                </h2>
                <p className="text-xs text-[#5f6c60]">
                  {t('catalog.servicesSubtitle')}
                </p>
              </div>
            </div>

            <form onSubmit={handleAddService} className="mt-5 grid gap-3 border-b border-[#eef3eb] pb-5">
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={srvForm.title}
                  onChange={(e) => setSrvForm({ ...srvForm, title: e.target.value })}
                  placeholder={t('catalog.serviceNamePh')}
                  className="h-10.5 rounded-2xl border border-[#e1eae0] bg-[#f8faf7] px-3.5 text-sm outline-none focus:border-[#2f6f1d] focus:bg-white"
                />
                <input
                  type="text"
                  required
                  value={srvForm.category}
                  onChange={(e) => setSrvForm({ ...srvForm, category: e.target.value })}
                  placeholder={t('catalog.categoryPh')}
                  className="h-10.5 rounded-2xl border border-[#e1eae0] bg-[#f8faf7] px-3.5 text-sm outline-none focus:border-[#2f6f1d] focus:bg-white"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  type="number"
                  min={15}
                  step={5}
                  required
                  value={srvForm.durationMinutes}
                  onChange={(e) => setSrvForm({ ...srvForm, durationMinutes: e.target.value })}
                  placeholder={t('catalog.durationPh')}
                  className="h-10.5 rounded-2xl border border-[#e1eae0] bg-[#f8faf7] px-3.5 font-mono text-sm tabular-nums outline-none focus:border-[#2f6f1d] focus:bg-white"
                />
                <input
                  type="number"
                  min={0}
                  required
                  value={srvForm.priceAmount}
                  onChange={(e) => setSrvForm({ ...srvForm, priceAmount: e.target.value })}
                  placeholder={t('catalog.pricePh')}
                  className="h-10.5 rounded-2xl border border-[#e1eae0] bg-[#f8faf7] px-3.5 font-mono text-sm tabular-nums outline-none focus:border-[#2f6f1d] focus:bg-white"
                />
                <select
                  value={srvForm.currency}
                  onChange={(e) => {
                    setCurrencyManuallySet(true);
                    setSrvForm({ ...srvForm, currency: e.target.value });
                  }}
                  data-testid="select-catalog-currency"
                  className="h-10.5 rounded-2xl border border-border bg-background px-3.5 text-sm text-foreground outline-none focus:border-[#2f6f1d]"
                >
                  {INTERNATIONAL_CURRENCIES.map((cur) => (
                    <option key={cur.code} value={cur.code}>
                      {cur.code} ({cur.symbol})
                    </option>
                  ))}
                </select>
              </div>
              <p
                data-testid="catalog-auto-currency-hint"
                className="text-[11px] font-medium text-[#2f6f1d]"
              >
                {t('catalog.autoCurrencyHint')} ({activeCompany.country ? `${activeCompany.country} → ` : ''}{autoCurrency})
              </p>
              <button
                type="submit"
                disabled={addingService}
                className="inline-flex h-10.5 items-center justify-center gap-2 rounded-full bg-[#a3eb58] px-4 text-sm font-bold text-[#181b18] hover:bg-[#93df46] disabled:opacity-55"
              >
                {addingService ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />}
                <span>{t('catalog.addService')}</span>
              </button>
            </form>

            {services.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#5f6c60]">
                {t('catalog.noServices')}
              </p>
            ) : (
              <div className="divide-y divide-[#eef3eb]">
                {services.map((srv) => (
                  <div key={srv.id} className="flex items-center justify-between gap-3 py-3.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#181b18]">{srv.title}</p>
                      <p className="mt-0.5 text-xs text-[#5f6c60] tabular-nums">
                        {srv.category} · {srv.durationMinutes} {t('modals.minutesUnit')} ·{' '}
                        <span className="font-mono font-semibold text-[#181b18]">
                          {formatMoney(srv.priceAmount, srv.currency, locale)}
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          void toggleServiceActive(activeCompany.id, srv.id, !srv.active)
                        }
                        className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${
                          srv.active
                            ? 'border-[#cbe8a6] bg-[#edf9df] text-[#2f6f1d]'
                            : 'border-[#e1eae0] bg-muted text-[#5f6c60]'
                        }`}
                      >
                        {srv.active ? t('catalog.active') : t('catalog.inactive')}
                      </button>
                      <button
                        type="button"
                        onClick={() => void removeServiceItem(activeCompany.id, srv.id)}
                        aria-label={`${t('dashboard.delete')} ${srv.title}`}
                        className="rounded-lg p-1.5 text-[#5f6c60] hover:bg-red-50 hover:text-destructive"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Staff / Practitioners */}
          <section className="rounded-3xl border border-[#e1eae0] bg-card p-6 shadow-2xs">
            <div className="flex items-center gap-3 border-b border-[#eef3eb] pb-4">
              <span className="line-icon-badge size-10 text-[#2f6f1d]">
                <Users size={18} aria-hidden="true" />
              </span>
              <div>
                <h2 className="display text-lg font-bold text-[#181b18]">
                  {t('catalog.staff')} ({staff.length})
                </h2>
                <p className="text-xs text-[#5f6c60]">
                  {t('catalog.staffSubtitle')}
                </p>
              </div>
            </div>

            <form onSubmit={handleAddStaff} className="mt-5 grid gap-3 border-b border-border pb-5">
              <input
                type="text"
                required
                value={stfForm.displayName}
                onChange={(e) => setStfForm({ ...stfForm, displayName: e.target.value })}
                placeholder={t('catalog.fullNamePh')}
                className="h-10 rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-[#2f6f1d]"
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={stfForm.roleTitle}
                  onChange={(e) => setStfForm({ ...stfForm, roleTitle: e.target.value })}
                  placeholder={t('catalog.rolePh')}
                  className="h-10 rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-[#2f6f1d]"
                />
                <input
                  type="text"
                  required
                  value={stfForm.specialty}
                  onChange={(e) => setStfForm({ ...stfForm, specialty: e.target.value })}
                  placeholder={t('catalog.specialtyPh')}
                  className="h-10 rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-[#2f6f1d]"
                />
              </div>
              <button
                type="submit"
                disabled={addingStaff}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#1c1f1d] px-4 text-sm font-bold text-white hover:bg-[#2c312e] disabled:opacity-55"
              >
                {addingStaff ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />}
                <span>{t('catalog.addStaff')}</span>
              </button>
            </form>

            {staff.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                {t('catalog.noStaff')}
              </p>
            ) : (
              <div className="divide-y divide-border">
                {staff.map((member) => (
                  <div key={member.id} className="flex items-center justify-between gap-3 py-3.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {member.displayName}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {member.roleTitle} · {member.specialty}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          void toggleStaffActive(activeCompany.id, member.id, !member.active)
                        }
                        className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${
                          member.active
                            ? 'border-[#cbe8a6] bg-[#edf9df] text-[#2f6f1d]'
                            : 'border-border bg-muted text-muted-foreground'
                        }`}
                      >
                        {member.active ? t('catalog.staffActive') : t('catalog.staffAbsent')}
                      </button>
                      <button
                        type="button"
                        onClick={() => void removeStaffMember(activeCompany.id, member.id)}
                        aria-label={`${t('dashboard.delete')} ${member.displayName}`}
                        className="rounded-md p-1.5 text-muted-foreground hover:bg-red-50 hover:text-destructive"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </Layout>
  );
}
