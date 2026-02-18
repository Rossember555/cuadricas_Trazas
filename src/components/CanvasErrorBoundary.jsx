import React from 'react'

export class CanvasErrorBoundary extends React.Component {
    constructor(props) {
        super(props)
        this.state = { hasError: false, error: null }
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error }
    }

    componentDidCatch(error, info) {
        console.error('Canvas Error:', error)
        console.error('Component Stack:', info.componentStack)
    }

    render() {
        if (this.state.hasError) {
            return (
                <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    height: '100%',
                    gap: '16px',
                    padding: '40px',
                    textAlign: 'center',
                }}>
                    <div style={{ fontSize: '48px', lineHeight: 1 }}>⚠️</div>
                    <h2 style={{
                        fontSize: '18px',
                        fontWeight: 600,
                        color: '#f1f5f9',
                    }}>Error de renderización</h2>
                    <p style={{
                        fontSize: '13px',
                        color: '#94a3b8',
                        maxWidth: '400px',
                        lineHeight: 1.6,
                    }}>
                        {this.state.error?.message || 'Error desconocido al renderizar la escena 3D.'}
                    </p>
                    <pre style={{
                        fontSize: '10px',
                        color: '#ef4444',
                        maxWidth: '500px',
                        overflow: 'auto',
                        background: 'rgba(0,0,0,0.3)',
                        padding: '12px',
                        borderRadius: '8px',
                        textAlign: 'left',
                        maxHeight: '120px',
                    }}>
                        {this.state.error?.stack?.split('\n').slice(0, 5).join('\n')}
                    </pre>
                    <button
                        onClick={() => window.location.reload()}
                        style={{
                            marginTop: '8px',
                            padding: '10px 24px',
                            background: 'rgba(234, 124, 60, 0.2)',
                            border: '1px solid rgba(234, 124, 60, 0.4)',
                            borderRadius: '8px',
                            color: '#ea7c3c',
                            fontSize: '13px',
                            fontWeight: 500,
                            cursor: 'pointer',
                        }}
                    >
                        Recargar página
                    </button>
                </div>
            )
        }

        return this.props.children
    }
}
