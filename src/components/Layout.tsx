import { useEffect, useState, type ReactNode } from 'react';
import {
  Bell,
  Briefcase,
  ChevronLeft,
  LogIn,
  LogOut,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  AppCalendarIcon,
  AppEnvelopeIcon,
  AppFinancialPlanningIcon,
  AppHomeHeartIcon,
  AppUserSettingsIcon,
  type AppIconComponent,
} from './AppIcons.tsx';
import { RdvProLogoIcon } from './RdvProBrandMark.tsx';
import type { Appointment, Company } from '../types.ts';
import { dateLabel, timeLabel } from '../lib/api.ts';
import { useAppPreferences } from '../context/AppPreferencesContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { resolvePostAuthDestination } from '../lib/onboarding.ts';
import {
  subscribeClientAppointments,
  subscribeCompanies,
  subscribeOwnerAppointments,
} from '../lib/firestoreStore.ts';
import {
  DISMISSED_NOTIFS_CHANGED_EVENT,
  dismissNotificationKeys,
  getAppointmentNotificationKey,
  loadDismissedNotificationKeys,
} from '../lib/realtimeAlerts.ts';
import { StatusBadge } from './StatusBadge.tsx';
import { AvatarMedia } from './AvatarMedia.tsx';
import { PWAInstallButton } from './PWAInstallButton.tsx';

export type SpaceType = 'public' | 'client' | 'company';

export function Layout({
  children,
  space = 'public',
  currentPath,
  navigate,
  sectionTitle,
  headerBadge,
  activeCompany,
  onBack,
  hideShellSubheader = false,
}: {
  children: ReactNode;
  space?: SpaceType;
  currentPath: string;
  navigate: (path: string) => void;
  sectionTitle?: string;
  headerBadge?: { label: string; tone?: 'amber' | 'green' | 'neutral' };
  activeCompany?: Company | null;
  onBack?: () => void;
  hideShellSubheader?: boolean;
}) {
  const { user, profile, logout } = useAuth();
  const { t, locale, isRtl } = useAppPreferences();
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<Appointment[]>([]);
  const [dismissedNotifKeys, setDismissedNotifKeys] = useState<Set<string>>(() => new Set());
  const [featuredCompany, setFeaturedCompany] = useState<Company | null>(null);

  useEffect(() => {
    setDismissedNotifKeys(loadDismissedNotificationKeys(user?.uid));
    if (!user?.uid || typeof window === 'undefined') return;
    const sync = () => setDismissedNotifKeys(loadDismissedNotificationKeys(user.uid));
    window.addEventListener(DISMISSED_NOTIFS_CHANGED_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(DISMISSED_NOTIFS_CHANGED_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [user?.uid]);

  useEffect(() => {
    if (activeCompany) {
      setFeaturedCompany(activeCompany);
      return;
    }
    if (space === 'public') return;
    const unsub = subscribeCompanies(
      (list) => setFeaturedCompany(list[0] ?? null),
      () => setFeaturedCompany(null),
    );
    return unsub;
  }, [activeCompany, space]);

  useEffect(() => {
    if (space === 'public' || !user) {
      setNotifications([]);
      return;
    }
    const unsub =
      space === 'company'
        ? subscribeOwnerAppointments(
            user.uid,
            activeCompany?.id ?? null,
            (rows) => setNotifications(rows.slice(0, 8)),
            () => setNotifications([]),
          )
        : subscribeClientAppointments(
            user.uid,
            (rows) => setNotifications(rows.slice(0, 6)),
            () => setNotifications([]),
          );
    return unsub;
  }, [space, user, activeCompany?.id]);

  type NavItem = {
    href: string;
    label: string;
    mobileLabel?: string;
    icon: AppIconComponent;
  };

  const companyNav: NavItem[] = [
    { href: '/company', label: t('nav.home'), icon: AppHomeHeartIcon },
    { href: '/company/calendar', label: t('nav.calendar'), icon: AppCalendarIcon },
    { href: '/company/messages', label: t('nav.messages'), icon: AppEnvelopeIcon },
    {
      href: '/company/analytics',
      label: t('nav.analytics'),
      mobileLabel: t('nav.analytics'),
      icon: AppFinancialPlanningIcon,
    },
    { href: '/company/settings', label: t('nav.settings'), icon: AppUserSettingsIcon },
  ];

  const clientNav: NavItem[] = [
    { href: '/client', label: t('nav.book'), icon: AppHomeHeartIcon },
    { href: '/client/messages', label: t('nav.messages'), icon: AppEnvelopeIcon },
    { href: '/client/assistant', label: t('nav.assistant'), mobileLabel: t('nav.assistantShort'), icon: Sparkles },
    { href: '/client/profile', label: t('nav.profile'), icon: AppUserSettingsIcon },
  ];

  const sideNav: NavItem[] = space === 'company' ? companyNav : clientNav;

  const visibleNotifications = notifications.filter(
    (item) => !dismissedNotifKeys.has(getAppointmentNotificationKey(item)),
  );

  const pendingOrProposedCount = visibleNotifications.filter(
    (a) => a.status === 'pending' || a.status === 'proposed',
  ).length;

  const displayCompany = activeCompany ?? featuredCompany;

  const defaultSectionTitle =
    sectionTitle ??
    (space === 'company'
      ? currentPath === '/company/calendar'
        ? t('nav.calendar')
        : currentPath === '/company/messages'
          ? t('nav.messages')
          : currentPath === '/company/settings'
            ? t('nav.settings')
            : currentPath === '/company/catalog'
              ? t('nav.catalog')
              : currentPath === '/company/analytics'
                ? t('nav.analytics')
                : t('nav.home')
      : currentPath === '/client/profile'
        ? t('clientProfile.sectionTitle')
        : currentPath === '/client/messages'
          ? t('nav.messages')
          : currentPath === '/client/assistant'
            ? t('nav.assistant')
            : t('nav.book'));

  const resolvedBadge =
    headerBadge ??
    (space === 'company'
      ? { label: t('header.onlineActive'), tone: 'green' as const }
      : { label: t('nav.clientSpace'), tone: 'amber' as const });

  return (
    <div className="min-h-[100dvh] bg-background text-foreground pb-24 md:pb-0">
      {/* Top Brand Bar */}
      <header className="sticky top-0 z-30 border-b border-border/80 bg-card/90 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 lg:px-8">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate(profile?.onboardingCompleted ? resolvePostAuthDestination(profile) : '/');
            }}
            data-testid="link-brand"
            className="flex shrink-0 items-center gap-2.5 whitespace-nowrap"
          >
            <RdvProLogoIcon size={34} variant="mint" />
            <span className="font-sans text-xl font-extrabold tracking-tight text-[#141814] dark:text-[#eef5ec]">
              RDV <span className="text-[#267213] dark:text-[#7be328]">PRO</span>
            </span>
          </a>

          {space === 'public' ? (
            <>
              <nav
                aria-label={t('layout.mainNavAria')}
                className="hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex"
              >
                <a
                  href="/client"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/client');
                  }}
                  className="whitespace-nowrap shrink-0 transition-colors hover:text-[#2f6f1d]"
                >
                  {t('nav.clientSpace')}
                </a>
                <a
                  href="/company"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/company');
                  }}
                  className="whitespace-nowrap shrink-0 transition-colors hover:text-[#2f6f1d]"
                >
                  {t('nav.companySpace')}
                </a>
                <a
                  href="/company/analytics"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/company/analytics');
                  }}
                  className="whitespace-nowrap shrink-0 transition-colors hover:text-[#2f6f1d]"
                >
                  {t('nav.dataBi')}
                </a>
              </nav>

              <div className="flex shrink-0 items-center gap-2.5">
                <PWAInstallButton compact />
                {user ? (
                  <button
                    type="button"
                    onClick={() => {
                      void logout().then(() => navigate('/'));
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full border border-border px-4 py-2 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <LogOut size={14} aria-hidden="true" />
                    <span>{t('header.logout')}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => navigate('/login')}
                    className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap shrink-0 rounded-full bg-[#a3eb58] px-4 py-2 text-xs font-bold text-[#181b18] transition-colors hover:bg-[#93df46]"
                  >
                    <LogIn size={14} aria-hidden="true" />
                    <span>{t('header.connect')}</span>
                  </button>
                )}
              </div>
            </>
          ) : (
            <div className="relative flex min-w-0 items-center gap-2.5">
              <PWAInstallButton compact />
              {displayCompany && (
                <div className="hidden items-center gap-2.5 rounded-2xl border border-border/70 bg-background/70 py-1 ps-3 pe-1.5 sm:flex min-w-0">
                  <div className="text-end min-w-0">
                    <p className="max-w-[160px] truncate text-xs font-bold text-[#181b18]">
                      {displayCompany.name}
                    </p>
                    <p className="max-w-[160px] truncate text-[10px] text-muted-foreground">
                      {displayCompany.sector}
                    </p>
                  </div>
                  <AvatarMedia
                    src={displayCompany.logoUrl}
                    alt={displayCompany.name}
                    kind="company"
                    sizeClass="size-8"
                    roundedClass="rounded-xl"
                    iconSize={15}
                  />
                </div>
              )}

              {user && profile && space === 'client' && (
                <button
                  type="button"
                  onClick={() => navigate('/client/profile')}
                  title={profile.displayName}
                  className="hidden sm:inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-border bg-background py-1 pl-1 pr-3 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
                >
                  <AvatarMedia
                    src={profile.photoUrl ?? user.photoURL}
                    alt={profile.displayName}
                    kind="user"
                    sizeClass="size-7"
                    roundedClass="rounded-full"
                    iconSize={14}
                  />
                  <span className="max-w-[110px] truncate">{profile.displayName}</span>
                </button>
              )}

              {space === 'client' && (
                <button
                  type="button"
                  onClick={() => navigate('/client/assistant')}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                    currentPath === '/client/assistant'
                      ? 'bg-[#1c1f1d] text-[#a3eb58]'
                      : 'bg-[#a3eb58] text-[#181b18] hover:bg-[#93df46]'
                  }`}
                >
                  <Sparkles size={13} aria-hidden="true" />
                  <span>{t('nav.assistantShort')}</span>
                </button>
              )}

              {user && (
                <button
                  type="button"
                  onClick={() => setNotifOpen((prev) => !prev)}
                  data-testid="button-notifications"
                  aria-label="Notifications"
                  aria-expanded={notifOpen}
                  className="relative inline-flex min-h-[38px] min-w-[38px] items-center justify-center gap-1.5 rounded-full border border-border bg-background px-3 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
                >
                  <Bell size={15} aria-hidden="true" />
                  {pendingOrProposedCount > 0 && (
                    <span className="grid min-w-[18px] h-[18px] place-items-center rounded-full bg-[#a3eb58] px-1 font-mono text-[10px] font-extrabold text-[#181b18] tabular-nums">
                      {pendingOrProposedCount}
                    </span>
                  )}
                </button>
              )}

              {!user ? (
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-full bg-[#a3eb58] px-4 text-xs font-bold text-[#181b18] hover:bg-[#93df46]"
                >
                  <LogIn size={14} />
                  <span>{t('header.login')}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    void logout().then(() => navigate('/'));
                  }}
                  title={`${t('header.logout')} (${user.email ?? ''})`}
                  className="hidden lg:inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-border px-3.5 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <LogOut size={14} />
                  <span>{t('header.logout')}</span>
                </button>
              )}

              {notifOpen && (
                <div
                  data-testid="popover-notifications"
                  className={`absolute ${isRtl ? 'left-0' : 'right-0'} top-12 z-40 w-80 rounded-2xl border border-border bg-card p-3.5 shadow-xl animate-rise`}
                >
                  <div className="mb-2 flex items-center justify-between gap-2 border-b border-border pb-2">
                    <p className="text-xs font-bold text-foreground">
                      {t('header.recentActivity')}
                    </p>
                    <div className="flex items-center gap-1">
                      {visibleNotifications.length > 0 && user && (
                        <button
                          type="button"
                          onClick={() => {
                            const keys = visibleNotifications.map((item) =>
                              getAppointmentNotificationKey(item),
                            );
                            setDismissedNotifKeys(dismissNotificationKeys(user.uid, keys));
                          }}
                          data-testid="button-clear-all-notifications"
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-destructive transition-colors hover:bg-red-50"
                        >
                          <Trash2 size={12} aria-hidden="true" />
                          <span>{t('header.clearAll')}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        aria-label={t('header.close')}
                        className="rounded-lg p-1 text-muted-foreground hover:bg-muted"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </div>
                  {visibleNotifications.length === 0 ? (
                    <p className="py-4 text-center text-xs text-muted-foreground">
                      {t('header.noNotifications')}
                    </p>
                  ) : (
                    <div className="max-h-80 divide-y divide-border overflow-y-auto">
                      {visibleNotifications.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-1.5 rounded-xl px-1.5 py-2 transition-colors hover:bg-muted/50"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setNotifOpen(false);
                              navigate(`/appointments/${item.id}`);
                            }}
                            className="flex min-w-0 flex-1 items-start justify-between gap-2 text-start"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-foreground">
                                {space === 'company' ? `${item.clientName} · ${item.companyName}` : item.companyName}
                              </p>
                              <p className="mt-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
                                {dateLabel(item.proposedDate ?? item.requestedDate, locale)} ·{' '}
                                {timeLabel(item.proposedTime ?? item.requestedTime)}
                              </p>
                            </div>
                            <StatusBadge status={item.status} />
                          </button>
                          {user && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDismissedNotifKeys(
                                  dismissNotificationKeys(user.uid, [
                                    getAppointmentNotificationKey(item),
                                  ]),
                                );
                              }}
                              data-testid={`button-delete-notification-${item.id}`}
                              aria-label={t('header.deleteNotification')}
                              title={t('header.deleteNotification')}
                              className="shrink-0 rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-red-50 hover:text-destructive"
                            >
                              <Trash2 size={13} aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sleek Charcoal Section Bar */}
        {space !== 'public' && !hideShellSubheader && (
          <div className="bg-[#1c1f1d] text-white">
            <div className="mx-auto flex min-h-10 max-w-[1440px] items-center justify-between gap-3 px-4 py-1.5 lg:px-8">
              <div className="flex items-center gap-2.5 min-w-0">
                {onBack && (
                  <button
                    type="button"
                    onClick={onBack}
                    aria-label={t('header.back')}
                    className="grid size-7 place-items-center rounded-full bg-white/12 text-white transition-colors hover:bg-white/25"
                  >
                    <ChevronLeft size={16} className="rtl:rotate-180" />
                  </button>
                )}
                <p className="truncate display text-xs font-bold tracking-tight sm:text-sm">
                  {defaultSectionTitle}
                </p>
              </div>

              {resolvedBadge.tone === 'green' ? (
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#a3eb58] px-3 py-0.5 text-[11px] font-bold text-[#181b18]">
                  <span className="size-1.5 rounded-full bg-[#181b18]" />
                  <span>{resolvedBadge.label}</span>
                </span>
              ) : resolvedBadge.tone === 'amber' ? (
                <span className="inline-flex shrink-0 items-center rounded-full bg-[#edf9df] px-3 py-0.5 text-[11px] font-bold text-[#181b18]">
                  {resolvedBadge.label}
                </span>
              ) : (
                <span className="inline-flex shrink-0 items-center rounded-full bg-white/12 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                  {resolvedBadge.label}
                </span>
              )}
            </div>
          </div>
        )}
      </header>

      {space === 'public' ? (
        <main className="mx-auto max-w-[1160px] px-4 py-6 lg:px-8 lg:py-10">{children}</main>
      ) : (
        <div className="mx-auto flex max-w-[1440px]">
          {/* Modernized Desktop Sidebar */}
          <aside className="hidden md:sticky md:top-[104px] md:flex md:h-[calc(100dvh-104px)] md:w-64 md:shrink-0 md:flex-col md:justify-between border-e border-border/80 bg-card/90 p-4">
            <div className="space-y-5">
              <div className="rounded-2xl border border-[#cbe8a6] bg-gradient-to-br from-[#edf9df] via-[#e2f7c5] to-[#a3eb58]/65 p-3.5 text-[#181b18]">
                <div className="flex items-center gap-3">
                  {space === 'client' ? (
                    <AvatarMedia
                      src={profile?.photoUrl ?? user?.photoURL}
                      alt={profile?.displayName ?? t('layout.yourPhoto')}
                      kind="user"
                      sizeClass="size-10"
                      roundedClass="rounded-full"
                      iconSize={18}
                      fallbackClassName="bg-[#1c1f1d] text-white [--icon-accent:#a3eb58]"
                    />
                  ) : (
                    <AvatarMedia
                      src={displayCompany?.logoUrl}
                      alt={displayCompany?.name ?? t('layout.companyLogo')}
                      kind="company"
                      sizeClass="size-10"
                      roundedClass="rounded-xl"
                      iconSize={18}
                      fallbackClassName="bg-[#1c1f1d] text-white [--icon-accent:#a3eb58]"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#2f6f1d]">
                      {space === 'client' ? t('nav.clientSpace') : t('nav.companySpace')}
                    </p>
                    <p className="mt-0.5 truncate display text-sm font-extrabold text-[#181b18]">
                      {space === 'client'
                        ? profile?.displayName ?? t('nav.profile')
                        : displayCompany?.name ?? 'RDV Pro'}
                    </p>
                  </div>
                </div>
              </div>

              <nav aria-label={t('layout.sideMenuAria')} className="space-y-1">
                {sideNav.map(({ href, label, icon: Icon }) => {
                  const active = currentPath === href;
                  return (
                    <a
                      key={href}
                      href={href}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(href);
                      }}
                      data-testid={`link-nav-${href.replaceAll('/', '-').replace(/^-/, '')}`}
                      className={`group flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition-all ${
                        active
                          ? 'bg-[#1c1f1d] text-white shadow-xs'
                          : 'text-muted-foreground hover:bg-[#edf9df]/70 hover:text-[#181b18]'
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <Icon
                          size={17}
                          className={
                            active
                              ? 'text-white [--icon-accent:#a3eb58]'
                              : 'text-[#181b18] [--icon-accent:#2f6f1d]'
                          }
                          aria-hidden="true"
                        />
                        <span className="truncate">{label}</span>
                      </span>
                      {active && <span className="size-1.5 rounded-full bg-[#a3eb58]" />}
                    </a>
                  );
                })}
                {space === 'company' && (
                  <a
                    href="/company/catalog"
                    onClick={(e) => {
                      e.preventDefault();
                      navigate('/company/catalog');
                    }}
                    className={`group flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition-all ${
                      currentPath === '/company/catalog'
                        ? 'bg-[#1c1f1d] text-white shadow-xs'
                        : 'text-muted-foreground hover:bg-[#edf9df]/70 hover:text-[#181b18]'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Briefcase
                        size={17}
                        className={
                          currentPath === '/company/catalog' ? 'text-[#a3eb58]' : 'text-[#2f6f1d]'
                        }
                        aria-hidden="true"
                      />
                      <span className="truncate">{t('nav.catalog')}</span>
                    </span>
                    {currentPath === '/company/catalog' && (
                      <span className="size-1.5 rounded-full bg-[#a3eb58]" />
                    )}
                  </a>
                )}
              </nav>
            </div>

            {space === 'client' && (
              <button
                type="button"
                onClick={() => navigate('/client/assistant')}
                className="flex w-full items-center justify-between rounded-2xl border border-[#cbe8a6] bg-[#edf9df] px-3.5 py-3 text-start transition-colors hover:bg-[#e1f5c9]"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="line-icon-badge size-8 shrink-0 text-[#2f6f1d]">
                    <Sparkles size={15} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold text-[#181b18]">{t('nav.assistant')}</p>
                    <p className="truncate text-[10px] font-semibold text-[#2f6f1d]">
                      {t('layout.textAndAudio')}
                    </p>
                  </div>
                </div>
              </button>
            )}
          </aside>

          <main className="min-w-0 flex-1 px-3 py-4 sm:px-5 lg:px-8 lg:py-6">{children}</main>
        </div>
      )}

      {/* Floating Pill Mobile Bottom Navigation Bar */}
      {space !== 'public' && (
        <nav
          aria-label={t('layout.mobileNavAria')}
          className="fixed inset-x-3 bottom-2.5 z-30 mx-auto max-w-lg rounded-full border border-[#dce6d8] bg-white/95 px-2 py-1.5 shadow-xl backdrop-blur-md md:hidden"
        >
          <div
            className={`grid items-center gap-1 ${
              space === 'company' ? 'grid-cols-5' : 'grid-cols-4'
            }`}
          >
            {sideNav.map((item) => {
              const { href, label, icon: Icon } = item;
              const mobileText =
                'mobileLabel' in item && item.mobileLabel ? item.mobileLabel : label.split(' ')[0];
              const active = currentPath === href;
              return (
                <button
                  key={href}
                  type="button"
                  onClick={() => navigate(href)}
                  data-testid={`mobile-nav-${href.replaceAll('/', '-').replace(/^-/, '')}`}
                  className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-full py-1 text-[10px] font-semibold transition-colors ${
                    active
                      ? 'bg-[#1c1f1d] text-white shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Icon
                    size={16}
                    strokeWidth={active ? 2.1 : 1.75}
                    className={
                      active
                        ? 'text-white [--icon-accent:#a3eb58]'
                        : 'text-[#181b18] [--icon-accent:#2f6f1d]'
                    }
                    aria-hidden="true"
                  />
                  <span
                    className={
                      mobileText.includes(' ')
                        ? 'max-w-[72px] text-center text-[9px] leading-[1.05] line-clamp-2'
                        : 'truncate max-w-[66px]'
                    }
                  >
                    {mobileText}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
