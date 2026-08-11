import { Component, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}
interface State {
  error: Error | null;
}

/**
 * Catches render-time errors that would otherwise leave the page blank
 * (React unmounts the whole tree on an uncaught error with no boundary).
 * Shows the actual error + stack instead of a silent black screen — remove
 * or restyle for production once the app is stable if you'd rather show a
 * generic "Something went wrong" message to end users.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: { componentStack: string }) {
    console.error('Uncaught render error:', error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <div
          style={{
            minHeight: '100vh',
            background: '#0B0F14',
            color: '#F7F9FB',
            fontFamily: 'monospace',
            padding: '24px',
            whiteSpace: 'pre-wrap',
          }}
        >
          <h1 style={{ color: '#ff6b6b', fontSize: '18px', marginBottom: '12px' }}>
            Something crashed while rendering the app
          </h1>
          <p style={{ marginBottom: '8px' }}>{this.state.error.message}</p>
          <details style={{ opacity: 0.7, fontSize: '12px' }}>
            <summary>Stack trace</summary>
            {this.state.error.stack}
          </details>
          <p style={{ marginTop: '16px', fontSize: '13px', opacity: 0.8 }}>
            Open the browser console (F12) for full details. Common causes: the backend isn't
            running or isn't reachable at the configured API URL, or a required env var is
            missing.
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}
