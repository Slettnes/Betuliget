import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Váratlan alkalmazáshiba történt.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Betűliget ErrorBoundary:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, message: '' });
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F7F4EE] text-[#2E2A25] flex items-center justify-center px-6 py-12">
          <div className="max-w-lg w-full bg-[#FCFBF8] border border-[#DDD4C6] rounded-xl p-8 space-y-5">
            <h1 className="font-display text-2xl font-semibold text-[#2E2A25]">
              Átmeneti fennakadás történt
            </h1>
            <p className="text-sm leading-relaxed text-[#6E655B]">
              Az alkalmazás váratlan hibába ütközött. Kérjük, próbáld meg újratölteni a nézetet.
            </p>
            {this.state.message && (
              <pre className="text-xs font-mono bg-[#EFEAE0] text-[#6E655B] p-3 rounded-lg overflow-x-auto whitespace-pre-wrap break-words">
                {this.state.message}
              </pre>
            )}
            <button
              type="button"
              onClick={this.handleReset}
              className="px-5 py-2.5 text-sm font-medium bg-[#5D7357] text-[#FCFBF8] rounded-lg hover:bg-[#465941] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Visszatérés a játékhoz
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
