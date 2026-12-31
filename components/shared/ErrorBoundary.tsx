'use client';

import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  sectionName?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Đã xảy ra lỗi hiển thị không xác định.',
    };
  }

  componentDidCatch(error: Error) {
    console.error(`[AR-BIZ ErrorBoundary - ${this.props.sectionName || 'Module'}]`, error);
  }

  handleRetry = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-xl border border-red-200 bg-red-50/70 p-6 text-center">
          <div className="text-sm font-semibold text-red-700">
            Không thể tải mục {this.props.sectionName || 'này'}
          </div>
          <p className="mt-1 text-xs text-red-600/90 break-words">
            {this.state.errorMessage}
          </p>
          <button
            type="button"
            onClick={this.handleRetry}
            className="mt-4 inline-flex items-center rounded-lg border border-red-300 bg-white px-4 py-1.5 text-xs font-medium text-red-700 transition hover:bg-red-50"
          >
            Tải lại mục này
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;