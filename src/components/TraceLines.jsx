import React, { useMemo } from 'react'
import * as THREE from 'three'

const TRACE_COLORS = {
    x: '#ef4444',  // red
    y: '#3b82f6',  // blue
    z: '#22c55e',  // green
}

const PLANE_OPACITY = 0.18
const TUBE_RADIUS = 0.06

/**
 * Renders a continuous curve trace (for explicit z=f(x,y) traces)
 */
function TraceCurve({ positions, color }) {
    const tubeGeo = useMemo(() => {
        if (!positions || positions.length < 6) return null
        const pts = []
        for (let i = 0; i < positions.length; i += 3) {
            const x = positions[i], y = positions[i + 1], z = positions[i + 2]
            if (isFinite(x) && isFinite(y) && isFinite(z)) {
                pts.push(new THREE.Vector3(x, y, z))
            }
        }
        if (pts.length < 2) return null
        const filtered = [pts[0]]
        for (let i = 1; i < pts.length; i++) {
            if (pts[i].distanceTo(filtered[filtered.length - 1]) > 0.01) {
                filtered.push(pts[i])
            }
        }
        if (filtered.length < 2) return null
        try {
            const curve = new THREE.CatmullRomCurve3(filtered, false)
            return new THREE.TubeGeometry(curve, Math.min(filtered.length * 2, 300), TUBE_RADIUS, 6, false)
        } catch {
            return null
        }
    }, [positions])

    if (!tubeGeo) return null

    return (
        <mesh geometry={tubeGeo}>
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.4} roughness={0.3} />
        </mesh>
    )
}

/**
 * Renders ordered contour chains (for implicit F(x,y,z)=0 traces).
 * Each chain is a pre-ordered array of [x,y,z] points that form a contiguous polyline.
 */
function TraceContours({ traceData, color }) {
    const geometries = useMemo(() => {
        if (!traceData || !traceData.chains || traceData.chains.length === 0) return []

        const geos = []
        for (const chain of traceData.chains) {
            if (chain.length < 2) continue

            // Convert to Vector3 and filter near-duplicates
            const pts = []
            for (const pt of chain) {
                const v = new THREE.Vector3(pt[0], pt[1], pt[2])
                if (isFinite(v.x) && isFinite(v.y) && isFinite(v.z)) {
                    if (pts.length === 0 || v.distanceTo(pts[pts.length - 1]) > 0.001) {
                        pts.push(v)
                    }
                }
            }

            if (pts.length < 2) continue

            try {
                // Check if the chain is closed (first and last points are near)
                const isClosed = pts[0].distanceTo(pts[pts.length - 1]) < 0.2
                const curve = new THREE.CatmullRomCurve3(pts, isClosed)
                const geo = new THREE.TubeGeometry(
                    curve,
                    Math.min(pts.length * 3, 600),
                    TUBE_RADIUS,
                    6,
                    isClosed
                )
                geos.push(geo)
            } catch {
                // Skip malformed chains
            }
        }

        return geos
    }, [traceData])

    if (geometries.length === 0) return null

    return (
        <group>
            {geometries.map((geo, i) => (
                <mesh key={i} geometry={geo}>
                    <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.4} roughness={0.3} />
                </mesh>
            ))}
        </group>
    )
}

/**
 * Detect trace format and render appropriately
 */
function TraceLine({ traceData, color }) {
    if (!traceData) return null

    // Ordered contour chains from new generateImplicitTrace
    if (traceData._ordered) {
        return <TraceContours traceData={traceData} color={color} />
    }

    // Float32Array from explicit traces
    if (traceData instanceof Float32Array || ArrayBuffer.isView(traceData)) {
        return <TraceCurve positions={traceData} color={color} />
    }

    return null
}

export default function TraceLines({ traces, traceX, traceY, traceZ }) {
    return (
        <group>
            {/* x = k plane (YZ plane) */}
            {traceX.enabled && (
                <group>
                    <mesh position={[traceX.value, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
                        <planeGeometry args={[30, 30]} />
                        <meshBasicMaterial
                            color={TRACE_COLORS.x}
                            opacity={PLANE_OPACITY}
                            transparent
                            side={THREE.DoubleSide}
                            depthWrite={false}
                        />
                    </mesh>
                    {traces.x && (
                        <TraceLine traceData={traces.x} color={TRACE_COLORS.x} />
                    )}
                </group>
            )}

            {/* y = k plane (XZ plane) */}
            {traceY.enabled && (
                <group>
                    <mesh position={[0, 0, traceY.value]} rotation={[0, 0, 0]}>
                        <planeGeometry args={[30, 30]} />
                        <meshBasicMaterial
                            color={TRACE_COLORS.y}
                            opacity={PLANE_OPACITY}
                            transparent
                            side={THREE.DoubleSide}
                            depthWrite={false}
                        />
                    </mesh>
                    {traces.y && (
                        <TraceLine traceData={traces.y} color={TRACE_COLORS.y} />
                    )}
                </group>
            )}

            {/* z = k plane (XY plane — horizontal) */}
            {traceZ.enabled && (
                <group>
                    <mesh position={[0, traceZ.value, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                        <planeGeometry args={[30, 30]} />
                        <meshBasicMaterial
                            color={TRACE_COLORS.z}
                            opacity={PLANE_OPACITY}
                            transparent
                            side={THREE.DoubleSide}
                            depthWrite={false}
                        />
                    </mesh>
                    {traces.z && (
                        <TraceLine traceData={traces.z} color={TRACE_COLORS.z} />
                    )}
                </group>
            )}
        </group>
    )
}
