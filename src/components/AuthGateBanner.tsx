import { LogIn, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useAppPreferences } from '../context/AppPreferencesContext.tsx';

export function AuthGateBanner({
  title,
  detail,
}: {
  title?: string;
  detail?: string;
}) {
  const { signInWithGoogle, signInWithFacebook, authError } = useAuth();
  const { t } = useAppPreferences();

  return (
    <div className="rounded-2xl border border-[#d6ebc0] bg-card p-6 text-center md:p-8">
      <div className="mx-auto mb-3 line-icon-badge size-12 text-[#2f6f1d]">
        <ShieldCheck size={21} aria-hidden="true" />
      </div>
      <h2 className="display text-xl font-bold text-foreground">
        {title ?? t('authGate.defaultTitle')}
      </h2>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-muted-foreground">
        {detail ?? t('authGate.defaultDetail')}
      </p>
      {authError && (
        <p className="mt-3 text-xs font-medium text-destructive">{authError}</p>
      )}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={() => void signInWithFacebook()}
          data-testid="button-facebook-signin"
          className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-5 py-2.5 text-sm font-bold text-[#181b18] shadow-2xs transition-colors hover:bg-[#edf9df]"
        >
          <LogIn size={16} aria-hidden="true" />
          <span>{t('authGate.continueFacebook')}</span>
        </button>
        <button
          type="button"
          onClick={() => void signInWithGoogle()}
          data-testid="button-google-signin"
          className="inline-flex items-center gap-2 rounded-full bg-[#a3eb58] px-5 py-2.5 text-sm font-bold text-[#181b18] transition-colors hover:bg-[#93df46]"
        >
          <LogIn size={16} aria-hidden="true" />
          <span>{t('authGate.continueGoogle')}</span>
        </button>
      </div>
    </div>
  );
}
