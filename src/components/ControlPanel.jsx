import React, { useState, useRef, useEffect } from 'react'
import { CUSTOM_PRESETS } from '../engine/customEngine'
import katex from 'katex'
import 'katex/dist/katex.min.css'

export default function ControlPanel({
    quadrics,
    selectedId,
    onSurfaceChange,
    params,
    onParamChange,
    traceX,
    onTraceXChange,
    traceY,
    onTraceYChange,
    traceZ,
    onTraceZChange,
    showSurface,
    onShowSurfaceChange,
    showMesh,
    onShowMeshChange,
    transparent,
    onTransparentChange,
    formula,
    isCustom,
    isImplicit,
    customExpr,
    onCustomExprChange,
    customRange,
    onCustomRangeChange,
    customError,
}) {
    return (
        <aside className="control-panel">
            {/* Surface selector */}
            <div className="panel-section">
                <select
                    id="surface-selector"
                    className="custom-select"
                    value={selectedId}
                    onChange={(e) => onSurfaceChange(e.target.value)}
                >
                    <optgroup label="Cuádricas">
                        {quadrics.map((q) => (
                            <option key={q.id} value={q.id}>{q.name}</option>
                        ))}
                    </optgroup>
                    <optgroup label="Personalizado">
                        <option value="custom">✏ Ecuación personalizada</option>
                        <option value="custom-implicit">🔮 Modo implícito</option>
                    </optgroup>
                </select>

                {/* Formula display */}
                {formula && (
                    <div className="formula-display">
                        <LatexFormula tex={formula} />
                    </div>
                )}
            </div>

            {/* Custom equation input */}
            {isCustom && (
                <div className="panel-section">
                    <div className="panel-section-title">
                        <span className="section-icon">✏</span>
                        Ecuación {isImplicit ? 'F(x,y,z) = 0' : 'z = f(x, y)'}
                    </div>



                    <div className="custom-equation-input">
                        <input
                            type="text"
                            className="equation-input"
                            value={customExpr}
                            onChange={(e) => onCustomExprChange(e.target.value)}
                            placeholder="Ej: x^2 + y^2"
                            spellCheck={false}
                        />
                        {customError && (
                            <div className="equation-error">{customError}</div>
                        )}
                    </div>

                    {/* Quick presets */}
                    <div className="custom-presets">
                        {CUSTOM_PRESETS.map((p, i) => (
                            <button
                                key={i}
                                className={`preset-chip ${customExpr === p.expr ? 'active' : ''}`}
                                onClick={() => onCustomExprChange(p.expr)}
                                title={p.hint ? `${p.hint}: ${p.expr}` : p.expr}
                            >
                                {p.label}
                            </button>
                        ))}
                    </div>

                    {/* Domain ranges */}
                    <div className="range-grid">
                        <RangeInput label="x min" value={customRange.xMin}
                            onChange={(v) => onCustomRangeChange('xMin', v)} />
                        <RangeInput label="x max" value={customRange.xMax}
                            onChange={(v) => onCustomRangeChange('xMax', v)} />
                        <RangeInput label="y min" value={customRange.yMin}
                            onChange={(v) => onCustomRangeChange('yMin', v)} />
                        <RangeInput label="y max" value={customRange.yMax}
                            onChange={(v) => onCustomRangeChange('yMax', v)} />
                        {isImplicit && (
                            <>
                                <RangeInput label="z min" value={customRange.zMin}
                                    onChange={(v) => onCustomRangeChange('zMin', v)} />
                                <RangeInput label="z max" value={customRange.zMax}
                                    onChange={(v) => onCustomRangeChange('zMax', v)} />
                            </>
                        )}
                    </div>
                </div>
            )}

            {/* Parameters — only for presets */}
            {!isCustom && (
                <div className="panel-section">
                    <div className="panel-section-title">
                        <span className="section-icon">⚙</span>
                        Parámetros
                    </div>

                    <ParamSlider
                        label="a"
                        value={params.a}
                        min={0.1}
                        max={5}
                        step={0.1}
                        onChange={(v) => onParamChange('a', v)}
                    />
                    <ParamSlider
                        label="b"
                        value={params.b}
                        min={0.1}
                        max={5}
                        step={0.1}
                        onChange={(v) => onParamChange('b', v)}
                    />
                    <ParamSlider
                        label="c"
                        value={params.c}
                        min={0.1}
                        max={5}
                        step={0.1}
                        onChange={(v) => onParamChange('c', v)}
                    />
                </div>
            )}

            {/* Trace Analysis */}
            <div className="panel-section">
                <div className="panel-section-title">
                    <span className="section-icon">✂</span>
                    Análisis de Trazas
                </div>

                <TraceControl
                    axis="x"
                    color="#ef4444"
                    label="x = k"
                    enabled={traceX.enabled}
                    value={traceX.value}
                    min={-5}
                    max={5}
                    onToggle={(en) => onTraceXChange({ ...traceX, enabled: en })}
                    onValueChange={(v) => onTraceXChange({ ...traceX, value: v })}
                />

                <TraceControl
                    axis="y"
                    color="#22c55e"
                    label="y = k"
                    enabled={traceY.enabled}
                    value={traceY.value}
                    min={-5}
                    max={5}
                    onToggle={(en) => onTraceYChange({ ...traceY, enabled: en })}
                    onValueChange={(v) => onTraceYChange({ ...traceY, value: v })}
                />

                <TraceControl
                    axis="z"
                    color="#3b82f6"
                    label="z = k"
                    enabled={traceZ.enabled}
                    value={traceZ.value}
                    min={-5}
                    max={5}
                    onToggle={(en) => onTraceZChange({ ...traceZ, enabled: en })}
                    onValueChange={(v) => onTraceZChange({ ...traceZ, value: v })}
                />
            </div>

            {/* Visual options */}
            <div className="panel-section">
                <div className="panel-section-title">
                    <span className="section-icon">◎</span>
                    Visual
                </div>

                <div className="toggle-row">
                    <span className="toggle-label">Mostrar Superficie</span>
                    <label className="toggle-switch">
                        <input
                            type="checkbox"
                            checked={showSurface}
                            onChange={(e) => onShowSurfaceChange(e.target.checked)}
                        />
                        <span className="toggle-track" />
                    </label>
                </div>

                <div className="toggle-row">
                    <span className="toggle-label">Mostrar Malla</span>
                    <label className="toggle-switch">
                        <input
                            type="checkbox"
                            checked={showMesh}
                            onChange={(e) => onShowMeshChange(e.target.checked)}
                        />
                        <span className="toggle-track" />
                    </label>
                </div>

                <div className="toggle-row">
                    <span className="toggle-label">Superficie Transparente</span>
                    <label className="toggle-switch">
                        <input
                            type="checkbox"
                            checked={transparent}
                            onChange={(e) => onTransparentChange(e.target.checked)}
                        />
                        <span className="toggle-track" />
                    </label>
                </div>
            </div>
        </aside>
    )
}

function ParamSlider({ label, value, min, max, step, onChange }) {
    return (
        <div className="slider-group">
            <div className="slider-label">
                <span className="param-name">{label}</span>
                <span className="slider-value">{value.toFixed(1)}</span>
            </div>
            <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={value}
                onChange={(e) => onChange(parseFloat(e.target.value))}
            />
        </div>
    )
}

function RangeInput({ label, value, onChange }) {
    return (
        <div className="range-input-group">
            <label className="range-input-label">{label}</label>
            <input
                type="number"
                className="range-number-input"
                value={value}
                step={0.5}
                onChange={(e) => {
                    const v = parseFloat(e.target.value)
                    if (!isNaN(v)) onChange(v)
                }}
            />
        </div>
    )
}

function TraceControl({ axis, color, label, enabled, value, min, max, onToggle, onValueChange }) {
    return (
        <div className="trace-control">
            <div className="trace-header">
                <label className="trace-checkbox-wrapper">
                    <input
                        type="checkbox"
                        checked={enabled}
                        onChange={(e) => onToggle(e.target.checked)}
                        className="trace-checkbox"
                        style={{ '--trace-color': color }}
                    />
                    <span className="trace-indicator" style={{ borderColor: enabled ? color : undefined, background: enabled ? color : undefined }}></span>
                </label>
                <span className="trace-label" style={{ color: enabled ? color : undefined }}>{label}</span>
                {enabled && <span className="trace-value">{value.toFixed(1)}</span>}
            </div>
            {enabled && (
                <input
                    type="range"
                    className="trace-slider"
                    min={min}
                    max={max}
                    step={0.1}
                    value={value}
                    onChange={(e) => onValueChange(parseFloat(e.target.value))}
                    style={{ '--trace-color': color }}
                />
            )}
        </div>
    )
}

function LatexFormula({ tex }) {
    const ref = useRef(null)
    useEffect(() => {
        if (ref.current && tex) {
            try {
                katex.render(tex, ref.current, {
                    throwOnError: false,
                    displayMode: true,
                    trust: true,
                })
            } catch (e) {
                ref.current.textContent = tex
            }
        }
    }, [tex])
    return <span ref={ref} className="formula-text" />
}
