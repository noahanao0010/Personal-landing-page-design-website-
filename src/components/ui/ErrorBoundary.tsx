import React from 'react';
import { RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallbackTitle?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

function formatReadableError(rawMessage: string): string {
  if (!rawMessage) return 'An unexpected rendering issue occurred.';
  if (rawMessage.startsWith('{') && rawMessage.includes('"operationType"')) {
    try {
      const parsed = JSON.parse(rawMessage) as {
        error?: string;
        operationType?: string;
        path?: string;
      };
      if (parsed.error?.toLowerCase().includes('permission')) {
        return 'Access to this cloud record was denied by Firestore security rules. Ensure you are signed in with an authorized studio Google account.';
      }
      return parsed.error || 'A cloud database request could not be completed.';
    } catch {
      return rawMessage;
    }
  }
  return rawMessage;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: formatReadableError(error.message),
    };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="mx-auto my-12 max-w-xl rounded-2xl border border-[#ED777F]/30 bg-[#11131B] p-8 text-center"
        >
          <p className="font-mono-tech text-xs uppercase tracking-widest text-[#ED777F]">
            Recovery View
          </p>
          <h2 className="mt-3 font-heading text-xl font-semibold text-[#E9E9ED]">
            {this.props.fallbackTitle || 'This section could not be rendered'}
          </h2>
          <p className="mt-2 text-sm text-[#777B89]">{this.state.errorMessage}</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, errorMessage: '' })}
            className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#9D8BFF] px-5 py-2.5 text-sm font-semibold text-[#08090D] transition-colors hover:bg-[#b1a2ff]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Retry Section
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
