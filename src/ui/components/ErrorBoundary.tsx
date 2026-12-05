import { Component, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected rendering error occurred.',
    };
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-desk-bg text-desk-ink flex items-center justify-center p-6">
          <div
            role="alert"
            className="max-w-lg w-full rounded-2xl border border-desk-border bg-desk-surface p-8 desk-shadow"
          >
            <div className="inline-flex items-center gap-2 rounded-full bg-unclear-bg px-3 py-1 text-xs font-medium text-unclear-text border border-unclear-border">
              <AlertTriangle className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              Workspace recovery
            </div>
            <h1 className="mt-4 font-display text-2xl font-semibold text-desk-ink">
              Something interrupted the view
            </h1>
            <p className="mt-2 text-sm text-desk-secondary">
              BriefReady encountered an unexpected error locally in your browser. Your text was never sent anywhere.
            </p>
            <p className="mt-3 rounded-lg bg-desk-muted p-3 font-mono text-xs text-desk-secondary break-words">
              {this.state.message}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={this.handleReset}
                className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <RotateCcw className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                Reset workspace
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex items-center gap-2 rounded-lg border border-desk-border bg-desk-surface px-4 py-2 text-sm font-medium text-desk-ink hover:bg-desk-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                Reload page
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
