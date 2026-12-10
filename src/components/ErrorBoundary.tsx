import { Component, type ErrorInfo, type ReactNode } from 'react';
import { loadAppPreferences } from '../lib/appPreferences.ts';
import { translate } from '../lib/i18n.ts';

interface Props {
  children: ReactNode;
  resetKey?: string;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    const lang = loadAppPreferences().language;
    return {
      hasError: true,
      message: error.message || translate(lang, 'query.errorDetail'),
    };
  }

  componentDidUpdate(prevProps: Props) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false, message: '' });
    }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      const lang = loadAppPreferences().language;
      return (
        <div className="flex min-h-[60dvh] flex-col items-center justify-center px-5 text-center">
          <h2 className="mt-2 display text-2xl font-bold text-foreground">
            {translate(lang, 'query.errorTitle')}
          </h2>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            {this.state.message}
          </p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: '' })}
            className="mt-5 rounded-full bg-[#a3eb58] px-5 py-2.5 text-sm font-bold text-[#181b18] transition-colors hover:bg-[#93df46]"
          >
            {translate(lang, 'query.retry')}
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
