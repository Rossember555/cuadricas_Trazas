import React, { useRef, useEffect, useMemo } from 'react'
import * as THREE from 'three'

export default function QuadricMesh({ meshData, showMesh, transparent }) {
    const meshRef = useRef()
    const wireRef = useRef()

    const { positions, colors, indices, normals } = meshData

    // Build geometry imperatively for reliability
    const geometry = useMemo(() => {
        const geo = new THREE.BufferGeometry()
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
        geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
        if (normals) {
            geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3))
        }
        geo.setIndex(new THREE.BufferAttribute(indices, 1))
        if (!normals) {
            geo.computeVertexNormals()
        }
        return geo
    }, [positions, colors, indices, normals])

    return (
        <group>
            {/* Solid surface */}
            <mesh geometry={geometry}>
                <meshStandardMaterial
                    vertexColors
                    side={THREE.DoubleSide}
                    metalness={0.12}
                    roughness={0.5}
                    flatShading={false}
                    transparent={transparent}
                    opacity={transparent ? 0.55 : 1}
                    depthWrite={!transparent}
                />
            </mesh>

            {/* Wireframe overlay */}
            {showMesh && (
                <mesh geometry={geometry}>
                    <meshBasicMaterial
                        wireframe
                        color="#ffffff"
                        opacity={0.1}
                        transparent
                        side={THREE.DoubleSide}
                    />
                </mesh>
            )}
        </group>
    )
}
