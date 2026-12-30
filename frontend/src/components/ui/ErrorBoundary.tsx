import { Component, ErrorInfo, ReactNode } from 'react';
import i18n from '../../i18n/config';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-cream flex items-center justify-center px-4">
          <div className="text-center max-w-md">
            <h1 className="font-display text-4xl text-charcoal mb-4">
              {i18n.t('crash.title')}
            </h1>
            <p className="font-body text-warmgray text-lg mb-8">
              {i18n.t('crash.text')}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="font-body bg-terracotta text-white px-6 py-3 rounded-lg hover:bg-terracotta/90 transition-colors"
            >
              {i18n.t('crash.reload')}
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
