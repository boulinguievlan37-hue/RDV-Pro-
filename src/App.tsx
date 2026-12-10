/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { AppPreferencesProvider } from './context/AppPreferencesContext.tsx';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { resolvePostAuthDestination } from './lib/onboarding.ts';
import {
  loadLastPlanningCompanyId,
  saveLastPlanningCompanyId,
} from './lib/planningCache.ts';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { ClientAssistantPage } from './pages/ClientAssistantPage.tsx';
import { ClientHomePage } from './pages/ClientHomePage.tsx';
import { ClientProfilePage } from './pages/ClientProfilePage.tsx';
import { CompanyDashboardPage } from './pages/CompanyDashboardPage.tsx';
import { CompanyCalendarPage } from './pages/CompanyCalendarPage.tsx';
import { CompanyCatalogPage } from './pages/CompanyCatalogPage.tsx';
import { CompanyAnalyticsPage } from './pages/CompanyAnalyticsPage.tsx';
import { CompanySettingsPage } from './pages/CompanySettingsPage.tsx';
import { MessagesPage } from './pages/MessagesPage.tsx';
import { AppointmentDetailPage } from './pages/AppointmentDetailPage.tsx';
import { ReminderScheduler } from './components/ReminderScheduler.tsx';
import { OfflineIndicator } from './components/OfflineIndicator.tsx';
import type { ClientAssistantBookingDraft } from './types.ts';

function normalizePath(raw: string): string {
  if (!raw || raw === '/') return '/';
  return raw.endsWith('/') ? raw.slice(0, -1) : raw;
}

function AppRoutes() {
  const { user, authReady, profile } = useAuth();
  const [currentPath, setCurrentPath] = useState<string>(() =>
    normalizePath(window.location.pathname),
  );
  const [companyId, setCompanyIdState] = useState<string>(
    () => loadLastPlanningCompanyId() ?? 'comp_autorapide',
  );
  const [bookingDraft, setBookingDraft] = useState<ClientAssistantBookingDraft | null>(null);

  const setCompanyId = (nextId: string) => {
    setCompanyIdState(nextId);
    saveLastPlanningCompanyId(nextId);
  };

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = (path: string) => {
    const next = normalizePath(path);
    if (next !== currentPath) {
      window.history.pushState(null, '', next);
      setCurrentPath(next);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    if (profile?.activeCompanyId) {
      setCompanyIdState(profile.activeCompanyId);
      saveLastPlanningCompanyId(profile.activeCompanyId);
    }
  }, [profile?.activeCompanyId]);

  useEffect(() => {
    if (!authReady || !user || !profile?.onboardingCompleted) return;
    if (currentPath === '/' || currentPath === '/login') {
      const target = resolvePostAuthDestination(profile);
      if (target !== '/') {
        if (profile.accountType === 'company' && profile.activeCompanyId) {
          setCompanyId(profile.activeCompanyId);
        }
        navigate(target);
      }
    }
  }, [authReady, user, profile, currentPath]);

  let view = (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-background px-5 text-center">
      <p className="font-mono text-sm font-bold text-[#2f6f1d]">404</p>
      <h1 className="mt-2 display text-3xl font-bold text-foreground">Page introuvable</h1>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        La page demandée n’existe pas ou a été déplacée.
      </p>
      <button
        type="button"
        onClick={() => navigate('/')}
        className="mt-6 rounded-full bg-[#1c1f1d] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2c312e]"
      >
        Retour à l’accueil
      </button>
    </div>
  );

  if (currentPath === '/') {
    view = (
      <HomePage
        navigate={navigate}
        initialStep="splash"
        onSelectCompanyId={setCompanyId}
      />
    );
  } else if (currentPath === '/login') {
    view = (
      <HomePage
        navigate={navigate}
        initialStep="login"
        onSelectCompanyId={setCompanyId}
      />
    );
  } else if (currentPath === '/client') {
    view = (
      <ClientHomePage
        currentPath={currentPath}
        navigate={navigate}
        bookingDraft={bookingDraft}
        onConsumeBookingDraft={() => setBookingDraft(null)}
      />
    );
  } else if (currentPath === '/client/assistant') {
    view = (
      <ClientAssistantPage
        currentPath={currentPath}
        navigate={navigate}
        onUseBookingDraft={(draft) => setBookingDraft(draft)}
      />
    );
  } else if (currentPath === '/client/profile') {
    view = <ClientProfilePage currentPath={currentPath} navigate={navigate} />;
  } else if (currentPath === '/client/messages') {
    view = <MessagesPage space="client" currentPath={currentPath} navigate={navigate} />;
  } else if (currentPath === '/company') {
    view = (
      <CompanyDashboardPage
        currentPath={currentPath}
        navigate={navigate}
        companyId={companyId}
        onSelectCompanyId={setCompanyId}
      />
    );
  } else if (currentPath === '/company/calendar') {
    view = (
      <CompanyCalendarPage
        currentPath={currentPath}
        navigate={navigate}
        companyId={companyId}
        onSelectCompanyId={setCompanyId}
      />
    );
  } else if (currentPath === '/company/messages') {
    view = (
      <MessagesPage
        space="company"
        currentPath={currentPath}
        navigate={navigate}
        companyId={companyId}
      />
    );
  } else if (currentPath === '/company/catalog') {
    view = (
      <CompanyCatalogPage
        currentPath={currentPath}
        navigate={navigate}
        companyId={companyId}
        onSelectCompanyId={setCompanyId}
      />
    );
  } else if (currentPath === '/company/analytics') {
    view = (
      <CompanyAnalyticsPage
        currentPath={currentPath}
        navigate={navigate}
        companyId={companyId}
        onSelectCompanyId={setCompanyId}
      />
    );
  } else if (currentPath === '/company/settings') {
    view = (
      <CompanySettingsPage
        currentPath={currentPath}
        navigate={navigate}
        companyId={companyId}
        onSelectCompanyId={setCompanyId}
      />
    );
  } else {
    const appointmentMatch = currentPath.match(/^\/appointments\/([a-zA-Z0-9_-]+)$/);
    if (appointmentMatch) {
      view = (
        <AppointmentDetailPage
          appointmentId={appointmentMatch[1]}
          currentPath={currentPath}
          navigate={navigate}
        />
      );
    }
  }

  return (
    <ErrorBoundary resetKey={currentPath}>
      <ReminderScheduler navigate={navigate} />
      <OfflineIndicator />
      {view}
    </ErrorBoundary>
  );
}

export default function App() {
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  return (
    <AppPreferencesProvider>
      <AuthProvider>
        {mapsQuotaExceeded && (
          <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
            <span>
              Google Maps Platform quota reached. If you are the app owner, visit{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-amber-950 hover:text-amber-800"
              >
                maps developer site
              </a>{' '}
              for instructions to update your account.
            </span>
          </div>
        )}
        <AppRoutes />
      </AuthProvider>
    </AppPreferencesProvider>
  );
}
