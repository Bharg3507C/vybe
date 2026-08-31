import { Component, ReactNode } from 'react'

interface Props { children: ReactNode }
interface State { hasError: boolean }

// Catches any unexpected render error so the user never sees a white crash screen.
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch(error: unknown) {
    // Log quietly; never surface a raw error to the user.
    // eslint-disable-next-line no-console
    console.warn('[VYBE] recovered from a render error:', error)
  }

  handleReset = () => {
    this.setState({ hasError: false })
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          position: 'fixed', inset: 0, background: '#030306', color: '#fff',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          fontFamily: 'Inter, sans-serif', gap: 16, padding: 24, textAlign: 'center',
        }}>
          <div style={{
            fontSize: 44, fontWeight: 900, letterSpacing: '-0.02em',
            background: 'linear-gradient(110deg,#8b5cf6,#ec4899,#06b6d4)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          }}>VYBE</div>
          <p style={{ color: 'rgba(255,255,255,0.55)', fontSize: 14, maxWidth: 300 }}>
            The stage flickered for a second. Let's get you back to the show.
          </p>
          <button onClick={this.handleReset}
            style={{
              marginTop: 8, padding: '12px 28px', borderRadius: 16, border: 'none', cursor: 'pointer',
              color: '#fff', fontWeight: 700, fontSize: 14,
              background: 'linear-gradient(90deg,#8b5cf6,#ec4899)',
              boxShadow: '0 0 24px rgba(139,92,246,0.5)',
            }}>
            Back to the Stage
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
