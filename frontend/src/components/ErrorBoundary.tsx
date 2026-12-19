import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  componentDidCatch(error: Error): void {
    console.error('VESTRA UI ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF9F6] text-[#202020] flex items-center justify-center px-6">
          <div className="max-w-md w-full bg-white border border-[#E6E2DC] p-8 text-center">
            <h1 className="font-display text-3xl mb-3">Something went wrong</h1>
            <p className="text-sm text-[#5F5B56] mb-6 leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 text-sm font-medium bg-[#202020] text-white hover:bg-[#3A3A3A] transition-colors"
            >
              Reload marketplace
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
