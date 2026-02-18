import React, { useMemo } from 'react'
import * as THREE from 'three'

const TRACE_COLORS = {
    x: '#ef4444',  // red   (depth axis)
    y: '#22c55e',  // green (horizontal axis)
    z: '#3b82f6',  // blue  (vertical axis)
}

const PLANE_OPACITY = 0.18
const TUBE_RADIUS = 0.06

/**
 * Splits a Float32Array of xyz triplets into segments separated by NaN values.
 * Returns an array of Vector3 arrays, one per continuous segment.
 */
function splitPositionsOnNaN(positions) {
    const segments = []
    let current = []
    for (let i = 0; i < positions.length; i += 3) {
        const x = positions[i], y = positions[i + 1], z = positions[i + 2]
        if (isFinite(x) && isFinite(y) && isFinite(z)) {
            const v = new THREE.Vector3(x, y, z)
            if (current.length === 0 || v.distanceTo(current[current.length - 1]) > 0.01) {
                current.push(v)
            }
        } else {
            // NaN encountered — end current segment
            if (current.length >= 2) {
                segments.push(current)
            }
            current = []
        }
    }
    if (current.length >= 2) {
        segments.push(current)
    }
    return segments
}

/**
 * Renders one or more continuous curve segments (for explicit z=f(x,y) traces).
 * Automatically splits on NaN separators to handle multi-branch traces (hyperbolas, etc).
 */
function TraceCurve({ positions, color }) {
    const tubeGeos = useMemo(() => {
        if (!positions || positions.length < 6) return []
        const segments = splitPositionsOnNaN(positions)
        const geos = []
        for (const seg of segments) {
            try {
                const curve = new THREE.CatmullRomCurve3(seg, false)
                geos.push(new THREE.TubeGeometry(curve, Math.min(seg.length * 2, 300), TUBE_RADIUS, 6, false))
            } catch {
                // skip malformed segment
            }
        }
        return geos
    }, [positions])

    if (tubeGeos.length === 0) return null

    return (
        <group>
            {tubeGeos.map((geo, i) => (
                <mesh key={i} geometry={geo}>
                    <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.4} roughness={0.3} />
                </mesh>
            ))}
        </group>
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
            {/* x = k plane (depth axis, scene_z) */}
            {traceX.enabled && (
                <group>
                    <mesh position={[0, 0, traceX.value]} rotation={[0, 0, 0]}>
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

            {/* y = k plane (horizontal axis, scene_x) */}
            {traceY.enabled && (
                <group>
                    <mesh position={[traceY.value, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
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

            {/* z = k plane (vertical axis, scene_y) */}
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
