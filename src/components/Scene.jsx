import React, { useMemo, useRef, useEffect } from 'react'
import { useThree, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { OrbitControls as OrbitControlsImpl } from 'three/examples/jsm/controls/OrbitControls.js'
import QuadricMesh from './QuadricMesh'
import TraceLines from './TraceLines'

function Controls() {
    const { camera, gl } = useThree()
    const controlsRef = useRef()

    useEffect(() => {
        const controls = new OrbitControlsImpl(camera, gl.domElement)
        controls.enableDamping = true
        controls.dampingFactor = 0.08
        controls.rotateSpeed = 0.6
        controls.zoomSpeed = 0.8
        controls.minDistance = 2
        controls.maxDistance = 50
        controlsRef.current = controls
        return () => controls.dispose()
    }, [camera, gl])

    useFrame(() => {
        controlsRef.current?.update()
    })

    return null
}

function AxisLines() {
    const ref = useRef()

    useEffect(() => {
        if (!ref.current) return
        const positions = new Float32Array([
            -20, 0, 0, 20, 0, 0,
            0, -20, 0, 0, 20, 0,
            0, 0, -20, 0, 0, 20,
        ])
        const colors = new Float32Array([
            1, 0.3, 0.3, 1, 0.3, 0.3,
            0.3, 0.8, 0.3, 0.3, 0.8, 0.3,
            0.3, 0.5, 1, 0.3, 0.5, 1,
        ])
        const geometry = new THREE.BufferGeometry()
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
        ref.current.geometry = geometry
    }, [])

    return (
        <lineSegments ref={ref}>
            <bufferGeometry />
            <lineBasicMaterial vertexColors opacity={0.5} transparent />
        </lineSegments>
    )
}

function SimpleGrid() {
    const ref = useRef()

    useEffect(() => {
        if (!ref.current) return
        const grid = new THREE.GridHelper(40, 40, 0x1e2536, 0x161b26)
        grid.material.opacity = 0.5
        grid.material.transparent = true
        ref.current.add(grid)
        return () => {
            ref.current?.remove(grid)
            grid.geometry.dispose()
            grid.material.dispose()
        }
    }, [])

    return <group ref={ref} position={[0, -0.01, 0]} />
}

export default function Scene({
    quadric,
    params,
    traceX,
    traceY,
    traceZ,
    showSurface,
    showMesh,
    transparent,
    customMeshData,
    customTraces,
}) {
    // Quadric preset mesh
    const presetMeshData = useMemo(() => {
        if (!quadric) return null
        try {
            return quadric.generate(params.a, params.b, params.c, 64)
        } catch (e) {
            console.warn('Mesh generation error:', e)
            return null
        }
    }, [quadric, params])

    // Quadric preset traces
    const presetTraces = useMemo(() => {
        if (!quadric) return { x: null, y: null, z: null }
        const result = { x: null, y: null, z: null }
        try {
            if (traceX.enabled && quadric.traceYZ) {
                result.x = quadric.traceYZ(params.a, params.b, params.c, traceX.value)
            }
            if (traceY.enabled && quadric.traceXZ) {
                result.y = quadric.traceXZ(params.a, params.b, params.c, traceY.value)
            }
            if (traceZ.enabled && quadric.traceXY) {
                result.z = quadric.traceXY(params.a, params.b, params.c, traceZ.value)
            }
        } catch (e) {
            console.warn('Trace generation error:', e)
        }
        return result
    }, [quadric, params, traceX, traceY, traceZ])

    // Use custom data if available, otherwise preset
    const meshData = customMeshData || presetMeshData
    const traces = customTraces || presetTraces

    return (
        <>
            <ambientLight intensity={0.45} />
            <directionalLight position={[8, 12, 8]} intensity={1.1} color="#e8dff5" />
            <directionalLight position={[-6, 8, -4]} intensity={0.45} color="#22d3ee" />
            <pointLight position={[0, 10, 0]} intensity={0.25} color="#f59e0b" />

            <Controls />
            <SimpleGrid />
            <AxisLines />

            {meshData && showSurface && (
                <QuadricMesh
                    meshData={meshData}
                    showMesh={showMesh}
                    transparent={transparent}
                />
            )}

            <TraceLines
                traces={traces}
                traceX={traceX}
                traceY={traceY}
                traceZ={traceZ}
            />
        </>
    )
}
