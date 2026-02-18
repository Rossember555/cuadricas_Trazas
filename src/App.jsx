import React, { useState, useCallback, useMemo } from 'react'
import { Canvas } from '@react-three/fiber'
import Scene from './components/Scene'
import ControlPanel from './components/ControlPanel'
import { CanvasErrorBoundary } from './components/CanvasErrorBoundary'
import QUADRICS from './data/quadrics'
import {
    compileExpression,
    generateCustomMesh,
    generateImplicitMesh,
    generateCustomTrace,
    generateImplicitTrace,
} from './engine/customEngine'

export default function App() {
    const [selectedId, setSelectedId] = useState(QUADRICS[0].id)
    const [params, setParams] = useState({ ...QUADRICS[0].params })

    // Custom equation state
    const [customExpr, setCustomExpr] = useState('x^2 + y^2')
    const [customRange, setCustomRange] = useState({ xMin: -4, xMax: 4, yMin: -4, yMax: 4, zMin: -4, zMax: 4 })
    const [customError, setCustomError] = useState(null)

    // 3 independent traces
    const [traceX, setTraceX] = useState({ enabled: false, value: 0 })
    const [traceY, setTraceY] = useState({ enabled: false, value: 0 })
    const [traceZ, setTraceZ] = useState({ enabled: false, value: 0 })

    // Visual options
    const [showSurface, setShowSurface] = useState(true)
    const [showMesh, setShowMesh] = useState(false)
    const [transparent, setTransparent] = useState(false)

    const isCustom = selectedId === 'custom' || selectedId === 'custom-implicit'
    const quadric = useMemo(() => QUADRICS.find(q => q.id === selectedId), [selectedId])

    // Compile custom expression
    const compiled = useMemo(() => {
        if (!isCustom) return null
        const result = compileExpression(customExpr)
        setCustomError(result.error)
        return result
    }, [isCustom, customExpr])

    const isImplicit = compiled?.mode === 'implicit'

    // Generate custom mesh data
    const customMeshData = useMemo(() => {
        if (!isCustom || !compiled?.evaluate) return null
        try {
            if (isImplicit) {
                return generateImplicitMesh(compiled.evaluate, customRange, 50)
            } else {
                return generateCustomMesh(
                    compiled.evaluate,
                    customRange.xMin, customRange.xMax,
                    customRange.yMin, customRange.yMax,
                    64
                )
            }
        } catch (e) {
            console.warn('Custom mesh error:', e)
            return null
        }
    }, [isCustom, compiled, isImplicit, customRange])

    // Generate custom traces
    const customTraces = useMemo(() => {
        if (!isCustom || !compiled?.evaluate) return { x: null, y: null, z: null }
        const result = { x: null, y: null, z: null }
        try {
            if (isImplicit) {
                if (traceX.enabled) result.x = generateImplicitTrace(compiled.evaluate, 'x', traceX.value, customRange, 200)
                if (traceY.enabled) result.y = generateImplicitTrace(compiled.evaluate, 'y', traceY.value, customRange, 200)
                if (traceZ.enabled) result.z = generateImplicitTrace(compiled.evaluate, 'z', traceZ.value, customRange, 200)
            } else {
                const { xMin, xMax, yMin, yMax } = customRange
                if (traceX.enabled) result.x = generateCustomTrace(compiled.evaluate, 'x', traceX.value, xMin, xMax, yMin, yMax)
                if (traceY.enabled) result.y = generateCustomTrace(compiled.evaluate, 'y', traceY.value, xMin, xMax, yMin, yMax)
                if (traceZ.enabled) result.z = generateCustomTrace(compiled.evaluate, 'z', traceZ.value, xMin, xMax, yMin, yMax)
            }
        } catch (e) {
            console.warn('Custom trace error:', e)
        }
        return result
    }, [isCustom, compiled, isImplicit, customRange, traceX, traceY, traceZ])

    const handleSurfaceChange = useCallback((id) => {
        if (id === 'custom') {
            setSelectedId('custom')
            setCustomExpr('x^2 + y^2')
            setTraceX({ enabled: false, value: 0 })
            setTraceY({ enabled: false, value: 0 })
            setTraceZ({ enabled: false, value: 0 })
            return
        }
        if (id === 'custom-implicit') {
            setSelectedId('custom-implicit')
            setCustomExpr('x^2 + y^2 + z^2 = 1')
            setTraceX({ enabled: false, value: 0 })
            setTraceY({ enabled: false, value: 0 })
            setTraceZ({ enabled: false, value: 0 })
            return
        }
        const q = QUADRICS.find(q => q.id === id)
        if (q) {
            setSelectedId(id)
            setParams({ ...q.params })
            setTraceX({ enabled: false, value: 0 })
            setTraceY({ enabled: false, value: 0 })
            setTraceZ({ enabled: false, value: 0 })
        }
    }, [])

    const handleParamChange = useCallback((key, value) => {
        setParams(prev => ({ ...prev, [key]: value }))
    }, [])

    const handleCustomExprChange = useCallback((expr) => {
        setCustomExpr(expr)
    }, [])

    const handleCustomRangeChange = useCallback((key, value) => {
        setCustomRange(prev => ({ ...prev, [key]: value }))
    }, [])

    // Determine formula display
    const formulaDisplay = useMemo(() => {
        if (!isCustom) return quadric?.formula
        if (!customExpr) return ''
        // Convert user expression to basic LaTeX
        let tex = customExpr
            .replace(/\*\*/g, '^')
            .replace(/\*/g, ' \\cdot ')
            .replace(/sqrt\(([^)]+)\)/g, '\\sqrt{$1}')
            .replace(/pi/g, '\\pi')
        if (!tex.includes('=')) {
            tex = `z = ${tex}`
        }
        return tex
    }, [isCustom, customExpr, quadric])

    return (
        <div className="app-layout">
            <div className="canvas-container">
                <div className="app-badge">
                    <div className="app-badge-icon">◈</div>
                    <div>
                        <h1>Superficies Cuádricas</h1>
                        <p className="app-badge-sub">Análisis de Trazas Interactivo</p>
                    </div>
                </div>

                <CanvasErrorBoundary>
                    <Canvas
                        camera={{ position: [7, 5, 7], fov: 50, near: 0.1, far: 200 }}
                        dpr={[1, 2]}
                        gl={{ antialias: true, alpha: false }}
                        style={{ background: '#0b0e14' }}
                    >
                        <Scene
                            quadric={isCustom ? null : quadric}
                            params={params}
                            traceX={traceX}
                            traceY={traceY}
                            traceZ={traceZ}
                            showSurface={showSurface}
                            showMesh={showMesh}
                            transparent={transparent}
                            customMeshData={isCustom ? customMeshData : null}
                            customTraces={isCustom ? customTraces : null}
                        />
                    </Canvas>
                </CanvasErrorBoundary>

                <div className="app-footer-badge">
                    Superficies Cuádricas · Cálculo Vectorial
                </div>
            </div>

            <ControlPanel
                quadrics={QUADRICS}
                selectedId={selectedId}
                onSurfaceChange={handleSurfaceChange}
                params={params}
                onParamChange={handleParamChange}
                traceX={traceX}
                onTraceXChange={setTraceX}
                traceY={traceY}
                onTraceYChange={setTraceY}
                traceZ={traceZ}
                onTraceZChange={setTraceZ}
                showSurface={showSurface}
                onShowSurfaceChange={setShowSurface}
                showMesh={showMesh}
                onShowMeshChange={setShowMesh}
                transparent={transparent}
                onTransparentChange={setTransparent}
                formula={formulaDisplay}
                isCustom={isCustom}
                isImplicit={isImplicit}
                customExpr={customExpr}
                onCustomExprChange={handleCustomExprChange}
                customRange={customRange}
                onCustomRangeChange={handleCustomRangeChange}
                customError={customError}
            />
        </div>
    )
}
