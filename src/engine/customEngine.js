/**
 * Custom Equation Engine — supports both explicit z=f(x,y) and implicit F(x,y,z)=0
 * Uses mathjs for parsing and the Marching Cubes algorithm for implicit surfaces
 */
import { compile } from 'mathjs'
import { marchingCubes } from './marchingCubes'

/**
 * Detect equation type and compile it
 * - If the expression contains '=' → split into LHS - RHS, check for z variable
 * - If expression uses z variable → implicit mode F(x,y,z) = 0
 * - Otherwise → explicit mode z = f(x,y)
 *
 * @param {string} input - e.g. "x^2 + y^2" or "z^2 = x^2 - y^2" or "x^2+y^2+z^2-4"
 * @returns {{ evaluate: Function, error: string|null, mode: 'explicit'|'implicit' }}
 */
export function compileExpression(input) {
    try {
        let expr = input.trim()
        let mode = 'explicit'

        // Handle = sign: convert to F(x,y,z) = 0 form
        if (expr.includes('=')) {
            const parts = expr.split('=')
            if (parts.length !== 2) {
                return { evaluate: null, error: 'Solo se permite un signo =', mode: 'explicit' }
            }
            expr = `(${parts[0].trim()}) - (${parts[1].trim()})`
        }

        const node = compile(expr)

        // Check if the expression uses the variable z
        const usesZ = /\bz\b/.test(expr)

        if (usesZ) {
            mode = 'implicit'
            // Test evaluation with x, y, z
            node.evaluate({ x: 0, y: 0, z: 0 })
            return {
                evaluate: (x, y, z) => {
                    try {
                        const result = node.evaluate({ x, y, z })
                        return typeof result === 'number' ? result : NaN
                    } catch {
                        return NaN
                    }
                },
                error: null,
                mode,
            }
        } else {
            mode = 'explicit'
            // Test evaluation with x, y only
            node.evaluate({ x: 0, y: 0 })
            return {
                evaluate: (x, y) => {
                    try {
                        const result = node.evaluate({ x, y })
                        return typeof result === 'number' && isFinite(result) ? result : NaN
                    } catch {
                        return NaN
                    }
                },
                error: null,
                mode,
            }
        }
    } catch (e) {
        return { evaluate: null, error: e.message, mode: 'explicit' }
    }
}

/**
 * Height-to-color gradient
 */
function heightToColor(t) {
    const stops = [
        { t: 0.0, r: 0.050, g: 0.380, b: 0.420 },
        { t: 0.25, r: 0.133, g: 0.827, b: 0.933 },
        { t: 0.5, r: 0.063, g: 0.725, b: 0.506 },
        { t: 0.75, r: 0.961, g: 0.620, b: 0.043 },
        { t: 1.0, r: 0.957, g: 0.373, b: 0.282 },
    ]
    let i = 0
    while (i < stops.length - 1 && stops[i + 1].t < t) i++
    if (i >= stops.length - 1) return [stops[stops.length - 1].r, stops[stops.length - 1].g, stops[stops.length - 1].b]
    const s0 = stops[i], s1 = stops[i + 1]
    const lt = (t - s0.t) / (s1.t - s0.t)
    return [
        s0.r + (s1.r - s0.r) * lt,
        s0.g + (s1.g - s0.g) * lt,
        s0.b + (s1.b - s0.b) * lt,
    ]
}

/**
 * Generate mesh for explicit z = f(x,y)
 */
export function generateCustomMesh(evalFn, xMin, xMax, yMin, yMax, resolution = 64) {
    const xSteps = resolution
    const ySteps = resolution
    const numVertices = (xSteps + 1) * (ySteps + 1)
    const positions = new Float32Array(numVertices * 3)
    const normals = new Float32Array(numVertices * 3)
    const clampLimit = 50

    let zMin = Infinity, zMax = -Infinity
    let validCount = 0

    for (let iy = 0; iy <= ySteps; iy++) {
        for (let ix = 0; ix <= xSteps; ix++) {
            const idx = iy * (xSteps + 1) + ix
            const x = xMin + (xMax - xMin) * ix / xSteps
            const y = yMin + (yMax - yMin) * iy / ySteps
            let z = evalFn(x, y)

            if (isNaN(z) || !isFinite(z)) {
                z = 0
            } else {
                z = Math.max(-clampLimit, Math.min(clampLimit, z))
                validCount++
            }

            positions[idx * 3] = x
            positions[idx * 3 + 1] = z
            positions[idx * 3 + 2] = y

            if (z < zMin) zMin = z
            if (z > zMax) zMax = z
        }
    }

    if (validCount === 0) return null

    const dx = (xMax - xMin) / xSteps
    const dy = (yMax - yMin) / ySteps
    for (let iy = 0; iy <= ySteps; iy++) {
        for (let ix = 0; ix <= xSteps; ix++) {
            const idx = iy * (xSteps + 1) + ix
            let dzdx = 0, dzdy = 0
            if (ix > 0 && ix < xSteps) {
                dzdx = (positions[((iy) * (xSteps + 1) + (ix + 1)) * 3 + 1] - positions[((iy) * (xSteps + 1) + (ix - 1)) * 3 + 1]) / (2 * dx)
            }
            if (iy > 0 && iy < ySteps) {
                dzdy = (positions[((iy + 1) * (xSteps + 1) + ix) * 3 + 1] - positions[((iy - 1) * (xSteps + 1) + ix) * 3 + 1]) / (2 * dy)
            }
            const nx = -dzdx, ny = 1, nz = -dzdy
            const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1
            normals[idx * 3] = nx / len
            normals[idx * 3 + 1] = ny / len
            normals[idx * 3 + 2] = nz / len
        }
    }

    const range = zMax - zMin || 1
    const colors = new Float32Array(numVertices * 3)
    for (let i = 0; i < numVertices; i++) {
        const t = (positions[i * 3 + 1] - zMin) / range
        const [r, g, b] = heightToColor(t)
        colors[i * 3] = r
        colors[i * 3 + 1] = g
        colors[i * 3 + 2] = b
    }

    const indices = []
    for (let iy = 0; iy < ySteps; iy++) {
        for (let ix = 0; ix < xSteps; ix++) {
            const a = iy * (xSteps + 1) + ix
            const b = a + 1
            const c = a + (xSteps + 1)
            const d = c + 1
            indices.push(a, c, b, b, c, d)
        }
    }

    return { positions, normals, indices: new Uint32Array(indices), colors }
}

/**
 * Generate mesh for implicit F(x,y,z) = 0 using Marching Cubes
 */
export function generateImplicitMesh(evalFn, bounds, resolution = 50) {
    return marchingCubes(evalFn, bounds, resolution)
}

/**
 * Generate trace for explicit z=f(x,y)
 */
export function generateCustomTrace(evalFn, plane, k, xMin, xMax, yMin, yMax) {
    const pts = []
    const steps = 150

    if (plane === 'z') {
        const xStep = (xMax - xMin) / steps
        const yStep = (yMax - yMin) / steps
        for (let ix = 0; ix < steps; ix++) {
            for (let iy = 0; iy < steps; iy++) {
                const x = xMin + ix * xStep
                const y = yMin + iy * yStep
                const z00 = evalFn(x, y) - k
                const z10 = evalFn(x + xStep, y) - k
                const z01 = evalFn(x, y + yStep) - k
                const z11 = evalFn(x + xStep, y + yStep) - k
                const edges = []
                if (z00 * z10 < 0) { const t = z00 / (z00 - z10); edges.push([x + t * xStep, k, y]) }
                if (z10 * z11 < 0) { const t = z10 / (z10 - z11); edges.push([x + xStep, k, y + t * yStep]) }
                if (z01 * z11 < 0) { const t = z01 / (z01 - z11); edges.push([x + t * xStep, k, y + yStep]) }
                if (z00 * z01 < 0) { const t = z00 / (z00 - z01); edges.push([x, k, y + t * yStep]) }
                if (edges.length >= 2) {
                    pts.push(...edges[0], ...edges[1])
                    if (edges.length >= 4) pts.push(...edges[2], ...edges[3])
                }
            }
        }
    } else if (plane === 'x') {
        for (let i = 0; i <= steps; i++) {
            const y = yMin + (yMax - yMin) * i / steps
            const z = evalFn(k, y)
            if (isFinite(z)) pts.push(k, z, y)
        }
    } else if (plane === 'y') {
        for (let i = 0; i <= steps; i++) {
            const x = xMin + (xMax - xMin) * i / steps
            const z = evalFn(x, k)
            if (isFinite(z)) pts.push(x, z, k)
        }
    }

    return pts.length > 0 ? new Float32Array(pts) : null
}

/**
 * Generate trace for implicit F(x,y,z)=0 using marching squares on the cutting plane.
 * Returns ordered contour polylines (not raw segment pairs) for smooth rendering.
 */
export function generateImplicitTrace(evalFn, plane, k, bounds, steps = 200) {
    const { xMin, xMax, yMin, yMax, zMin, zMax } = bounds

    // Determine the 2D domain for the cutting plane
    let uMin, uMax, vMin, vMax
    let sampleFn  // (u, v) → scalar value
    let toThreeJS  // (u, v) → [x_three, y_three, z_three]

    if (plane === 'x') {
        // x = k → sample (y, z) plane
        uMin = yMin; uMax = yMax
        vMin = zMin; vMax = zMax
        sampleFn = (u, v) => evalFn(k, u, v)
        toThreeJS = (u, v) => [k, v, u]  // [x_math, z_math, y_math]
    } else if (plane === 'y') {
        // y = k → sample (x, z) plane
        uMin = xMin; uMax = xMax
        vMin = zMin; vMax = zMax
        sampleFn = (u, v) => evalFn(u, k, v)
        toThreeJS = (u, v) => [u, v, k]  // [x_math, z_math, y_math=k]
    } else if (plane === 'z') {
        // z = k → sample (x, y) plane
        uMin = xMin; uMax = xMax
        vMin = yMin; vMax = yMax
        sampleFn = (u, v) => evalFn(u, v, k)
        toThreeJS = (u, v) => [u, k, v]  // [x_math, z_math=k, y_math]
    } else {
        return null
    }

    const du = (uMax - uMin) / steps
    const dv = (vMax - vMin) / steps

    // Sample the scalar field on the grid
    const vals = new Float64Array((steps + 1) * (steps + 1))
    for (let iv = 0; iv <= steps; iv++) {
        for (let iu = 0; iu <= steps; iu++) {
            const u = uMin + iu * du
            const v = vMin + iv * dv
            const val = sampleFn(u, v)
            vals[iv * (steps + 1) + iu] = (typeof val === 'number' && isFinite(val)) ? val : NaN
        }
    }

    // Extract edge crossings with an adjacency structure for contour following.
    // Each edge crossing is identified by a unique key. For each grid cell,
    // we record which crossings are connected.
    const crossings = new Map()  // key → {u, v, neighbors: Set<key>}

    function edgeKey(type, iu, iv) {
        // 'h' = horizontal edge (bottom of cell at iu, iv), 'v' = vertical edge (left of cell)
        return `${type}_${iu}_${iv}`
    }

    function getOrCreate(key, u, v) {
        if (!crossings.has(key)) {
            crossings.set(key, { u, v, neighbors: new Set() })
        }
        return crossings.get(key)
    }

    for (let iv = 0; iv < steps; iv++) {
        for (let iu = 0; iu < steps; iu++) {
            const v00 = vals[iv * (steps + 1) + iu]
            const v10 = vals[iv * (steps + 1) + iu + 1]
            const v01 = vals[(iv + 1) * (steps + 1) + iu]
            const v11 = vals[(iv + 1) * (steps + 1) + iu + 1]

            // Skip cells with NaN
            if (isNaN(v00) || isNaN(v10) || isNaN(v01) || isNaN(v11)) continue

            // Find edge crossings in this cell
            const cellEdges = []

            // Bottom edge (horizontal): (iu, iv) to (iu+1, iv)
            if (v00 * v10 < 0) {
                const t = v00 / (v00 - v10)
                const key = edgeKey('h', iu, iv)
                const u = uMin + (iu + t) * du
                const v = vMin + iv * dv
                getOrCreate(key, u, v)
                cellEdges.push(key)
            }

            // Right edge (vertical): (iu+1, iv) to (iu+1, iv+1)
            if (v10 * v11 < 0) {
                const t = v10 / (v10 - v11)
                const key = edgeKey('v', iu + 1, iv)
                const u = uMin + (iu + 1) * du
                const v = vMin + (iv + t) * dv
                getOrCreate(key, u, v)
                cellEdges.push(key)
            }

            // Top edge (horizontal): (iu, iv+1) to (iu+1, iv+1)
            if (v01 * v11 < 0) {
                const t = v01 / (v01 - v11)
                const key = edgeKey('h', iu, iv + 1)
                const u = uMin + (iu + t) * du
                const v = vMin + (iv + 1) * dv
                getOrCreate(key, u, v)
                cellEdges.push(key)
            }

            // Left edge (vertical): (iu, iv) to (iu, iv+1)
            if (v00 * v01 < 0) {
                const t = v00 / (v00 - v01)
                const key = edgeKey('v', iu, iv)
                const u = uMin + iu * du
                const v = vMin + (iv + t) * dv
                getOrCreate(key, u, v)
                cellEdges.push(key)
            }

            // Connect crossings within this cell
            if (cellEdges.length === 2) {
                const a = crossings.get(cellEdges[0])
                const b = crossings.get(cellEdges[1])
                a.neighbors.add(cellEdges[1])
                b.neighbors.add(cellEdges[0])
            } else if (cellEdges.length === 4) {
                // Saddle point: use asymptotic decider to resolve ambiguity
                const avg = (v00 + v10 + v01 + v11) / 4
                if (avg * v00 > 0) {
                    // Connect 0-3 and 1-2
                    crossings.get(cellEdges[0]).neighbors.add(cellEdges[3])
                    crossings.get(cellEdges[3]).neighbors.add(cellEdges[0])
                    crossings.get(cellEdges[1]).neighbors.add(cellEdges[2])
                    crossings.get(cellEdges[2]).neighbors.add(cellEdges[1])
                } else {
                    // Connect 0-1 and 2-3
                    crossings.get(cellEdges[0]).neighbors.add(cellEdges[1])
                    crossings.get(cellEdges[1]).neighbors.add(cellEdges[0])
                    crossings.get(cellEdges[2]).neighbors.add(cellEdges[3])
                    crossings.get(cellEdges[3]).neighbors.add(cellEdges[2])
                }
            }
        }
    }

    // Follow contour chains
    const visited = new Set()
    const chains = []

    for (const [startKey] of crossings) {
        if (visited.has(startKey)) continue

        // Follow forward from start
        const forward = []
        let current = startKey
        while (current && !visited.has(current)) {
            visited.add(current)
            const node = crossings.get(current)
            forward.push(toThreeJS(node.u, node.v))

            let next = null
            for (const neighbor of node.neighbors) {
                if (!visited.has(neighbor)) {
                    next = neighbor
                    break
                }
            }
            current = next
        }

        // Follow backward from start (check if start has unvisited neighbors)
        const startNode = crossings.get(startKey)
        let backStart = null
        for (const neighbor of startNode.neighbors) {
            if (!visited.has(neighbor)) {
                backStart = neighbor
                break
            }
        }

        const backward = []
        current = backStart
        while (current && !visited.has(current)) {
            visited.add(current)
            const node = crossings.get(current)
            backward.push(toThreeJS(node.u, node.v))

            let next = null
            for (const neighbor of node.neighbors) {
                if (!visited.has(neighbor)) {
                    next = neighbor
                    break
                }
            }
            current = next
        }

        // Merge: backward (reversed) + forward
        const chain = backward.length > 0
            ? [...backward.reverse(), ...forward]
            : forward

        if (chain.length >= 2) {
            chains.push(chain)
        }
    }

    if (chains.length === 0) return null

    // Merge fragmented chains whose endpoints are close together
    const mergeThreshold = du * 2.5  // allow small gaps from numerical precision
    let merged = true
    while (merged) {
        merged = false
        for (let i = 0; i < chains.length; i++) {
            if (!chains[i] || chains[i].length < 2) continue
            const headI = chains[i][0]
            const tailI = chains[i][chains[i].length - 1]

            for (let j = i + 1; j < chains.length; j++) {
                if (!chains[j] || chains[j].length < 2) continue
                const headJ = chains[j][0]
                const tailJ = chains[j][chains[j].length - 1]

                const dist = (a, b) => Math.sqrt(
                    (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2
                )

                if (dist(tailI, headJ) < mergeThreshold) {
                    // Append j to end of i
                    chains[i] = chains[i].concat(chains[j])
                    chains[j] = null
                    merged = true
                    break
                } else if (dist(tailI, tailJ) < mergeThreshold) {
                    // Reverse j and append to end of i
                    chains[i] = chains[i].concat(chains[j].reverse())
                    chains[j] = null
                    merged = true
                    break
                } else if (dist(headI, headJ) < mergeThreshold) {
                    // Reverse i and append j
                    chains[i] = chains[i].reverse().concat(chains[j])
                    chains[j] = null
                    merged = true
                    break
                } else if (dist(headI, tailJ) < mergeThreshold) {
                    // Prepend j to start of i
                    chains[i] = chains[j].concat(chains[i])
                    chains[j] = null
                    merged = true
                    break
                }
            }
            if (merged) break
        }
    }

    const finalChains = chains.filter(c => c && c.length >= 2)
    if (finalChains.length === 0) return null

    // Each chain is a contiguous polyline
    const result = { chains: finalChains }
    result._ordered = true
    return result
}

/**
 * Preset custom equations
 */
export const CUSTOM_PRESETS = [
    { label: 'Paraboloide', expr: 'x^2 + y^2', hint: 'z = f(x,y)' },
    { label: 'Silla de montar', expr: 'x^2 - y^2', hint: 'z = f(x,y)' },
    { label: 'Esfera', expr: 'x^2 + y^2 + z^2 = 4', hint: 'implícita' },
    { label: 'Cono', expr: 'z^2 = x^2 + y^2', hint: 'implícita' },
    { label: 'Hiperboloide', expr: 'x^2 + y^2 - z^2 = 1', hint: 'implícita' },
    { label: 'Cilindro', expr: 'x^2 + y^2 = 4', hint: 'implícita' },
    { label: 'Toro', expr: '(sqrt(x^2+y^2)-2)^2 + z^2 = 0.5', hint: 'implícita' },
    { label: 'Ondas', expr: 'sin(sqrt(x^2 + y^2))', hint: 'z = f(x,y)' },
    { label: 'Gaussiana', expr: '3 * exp(-(x^2 + y^2) / 4)', hint: 'z = f(x,y)' },
]
