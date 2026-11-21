import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = error.message || 'Unexpected application error';
    try {
      const parsed = JSON.parse(readable) as {
        error?: string;
        operationType?: string;
        path?: string;
      };
      if (parsed && parsed.operationType) {
        readable = `Database access failed (${parsed.operationType} on ${parsed.path ?? 'collection'}): ${parsed.error ?? ''}`;
      }
    } catch {
      /* keep raw message */
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('BiteReady ErrorBoundary:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F7F5EF] text-[#172724] p-6 flex items-center justify-center">
          <div className="max-w-lg w-full rounded-xl border border-[#991B1B]/30 bg-white p-6 space-y-4">
            <h1 className="text-xl font-bold text-[#991B1B]">
              Something interrupted BiteReady
            </h1>
            <p className="text-sm text-[#172724]/85 leading-relaxed">
              Immediate care: wash any dog bite or scratch with soap and running water for 15 minutes and seek prompt medical care. Emergency: 999 · Health Batayan: 16263.
            </p>
            <p className="rounded-lg bg-[#FEF2F2] p-3 text-xs font-mono text-[#991B1B] break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.href = '/';
              }}
              className="min-h-11 rounded-lg bg-[#145B52] px-4 py-2 text-sm font-semibold text-white"
            >
              Return to What to do
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
