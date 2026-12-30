import React, { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
          <div className="max-w-md w-full bg-white rounded-3xl shadow-sm border border-slate-100 p-8 text-center">
            <div className="text-rose-500 text-5xl mb-4">⚠️</div>
            <h2 className="text-xl font-extrabold text-slate-800 mb-2">Something went wrong</h2>
            <p className="text-sm text-slate-500 mb-4 font-medium">
              An unexpected error occurred in this section. The rest of the application should still work.
            </p>
            <details className="text-left bg-slate-50 rounded-xl p-4 mb-4">
              <summary className="text-xs font-bold text-slate-500 cursor-pointer mb-2">Error details</summary>
              <pre className="text-xs text-rose-600 whitespace-pre-wrap break-words">
                {this.state.error?.message}
                {this.state.error?.stack}
              </pre>
            </details>
            <button
              onClick={() => this.setState({ hasError: false, error: null })}
              className="bg-orange-500 hover:bg-orange-600 text-white font-bold py-2.5 px-6 rounded-xl shadow-md transition cursor-pointer text-sm"
            >
              Try Again
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
