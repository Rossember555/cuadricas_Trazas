/**
 * Quadric Surfaces Data — 10 canonical quadric surfaces
 * Each uses parametric equations for proper 3D rendering of closed surfaces.
 */

const QUADRICS = [
    {
        id: 'ellipsoid',
        name: 'Elipsoide',
        formula: '\\frac{x^2}{a^2} + \\frac{y^2}{b^2} + \\frac{z^2}{c^2} = 1',
        params: { a: 2, b: 2, c: 3 },
        // Parametric: x=a·sinθ·cosφ, y=b·sinθ·sinφ, z=c·cosθ
        generate: (a, b, c, res) => {
            const uSteps = res, vSteps = res
            const vertices = []
            const normals = []
            for (let i = 0; i <= uSteps; i++) {
                const theta = (i / uSteps) * Math.PI
                const sinT = Math.sin(theta), cosT = Math.cos(theta)
                for (let j = 0; j <= vSteps; j++) {
                    const phi = (j / vSteps) * 2 * Math.PI
                    const sinP = Math.sin(phi), cosP = Math.cos(phi)
                    vertices.push(a * sinT * cosP, c * cosT, b * sinT * sinP)
                    // Normal for ellipsoid
                    const nx = sinT * cosP / a, ny = cosT / c, nz = sinT * sinP / b
                    const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1
                    normals.push(nx / len, ny / len, nz / len)
                }
            }
            return buildIndexedMesh(vertices, normals, uSteps, vSteps)
        },
        traceXY: (a, b, c, k) => {
            // z = k → x²/a² + y²/b² = 1 - k²/c² (ellipse if |k| < c)
            const r2 = 1 - (k * k) / (c * c)
            if (r2 <= 0) return []
            const r = Math.sqrt(r2)
            return ellipsePoints(a * r, b * r, k, 'z')
        },
        traceXZ: (a, b, c, k) => {
            // y = k → x²/a² + z²/c² = 1 - k²/b²
            const r2 = 1 - (k * k) / (b * b)
            if (r2 <= 0) return []
            return ellipsePoints3(a * Math.sqrt(r2), c * Math.sqrt(r2), k, 'y')
        },
        traceYZ: (a, b, c, k) => {
            // x = k → y²/b² + z²/c² = 1 - k²/a²
            const r2 = 1 - (k * k) / (a * a)
            if (r2 <= 0) return []
            return ellipsePoints2(b * Math.sqrt(r2), c * Math.sqrt(r2), k, 'x')
        },
    },
    {
        id: 'hyperboloid1',
        name: 'Hiperboloide 1 Hoja',
        formula: '\\frac{x^2}{a^2} + \\frac{y^2}{b^2} - \\frac{z^2}{c^2} = 1',
        params: { a: 2, b: 2, c: 2 },
        generate: (a, b, c, res) => {
            const uSteps = res, vSteps = res
            const vertices = []
            const normals = []
            const zLimit = 3
            for (let i = 0; i <= uSteps; i++) {
                const v = -zLimit + (2 * zLimit * i) / uSteps
                const coshV = Math.cosh(v), sinhV = Math.sinh(v)
                for (let j = 0; j <= vSteps; j++) {
                    const u = (j / vSteps) * 2 * Math.PI
                    const cosU = Math.cos(u), sinU = Math.sin(u)
                    const x = a * coshV * cosU
                    const z = b * coshV * sinU
                    const y = c * sinhV
                    vertices.push(x, y, z)
                    const nx = cosU * coshV / a, ny = sinhV / (- c), nz = sinU * coshV / b
                    const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1
                    normals.push(nx / len, ny / len, nz / len)
                }
            }
            return buildIndexedMesh(vertices, normals, uSteps, vSteps)
        },
        traceXY: (a, b, c, k) => {
            // z = k → x²/a² + y²/b² = 1 + k²/c²
            const r2 = 1 + (k * k) / (c * c)
            return ellipsePoints(a * Math.sqrt(r2), b * Math.sqrt(r2), k, 'z')
        },
        traceXZ: (a, b, c, k) => {
            // y = k → x²/a² - z²/c² = 1 - k²/b²
            const rhs = 1 - (k * k) / (b * b)
            return hyperbolaPoints(a, c, rhs, k, 'y', 'xz')
        },
        traceYZ: (a, b, c, k) => {
            // x = k → y²/b² - z²/c² = 1 - k²/a²
            const rhs = 1 - (k * k) / (a * a)
            return hyperbolaPoints(b, c, rhs, k, 'x', 'yz')
        },
    },
    {
        id: 'hyperboloid2',
        name: 'Hiperboloide 2 Hojas',
        formula: '-\\frac{x^2}{a^2} - \\frac{y^2}{b^2} + \\frac{z^2}{c^2} = 1',
        params: { a: 2, b: 2, c: 2 },
        generate: (a, b, c, res) => {
            const uSteps = res, vSteps = res
            const vertices = []
            const normals = []
            // Two sheets: one for z > 0, one for z < 0
            for (let sheet = -1; sheet <= 1; sheet += 2) {
                for (let i = 0; i <= uSteps / 2; i++) {
                    const v = (i / (uSteps / 2)) * 2.5
                    const coshV = Math.cosh(v), sinhV = Math.sinh(v)
                    for (let j = 0; j <= vSteps; j++) {
                        const u = (j / vSteps) * 2 * Math.PI
                        const cosU = Math.cos(u), sinU = Math.sin(u)
                        vertices.push(a * sinhV * cosU, sheet * c * coshV, b * sinhV * sinU)
                        const nx = sinhV * cosU / a, ny = sheet * coshV / (-c), nz = sinhV * sinU / b
                        const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1
                        normals.push(nx / len, ny / len, nz / len)
                    }
                }
            }
            // Build indices for two separate sheets
            const halfU = Math.floor(uSteps / 2)
            const indices = []
            for (let sheet = 0; sheet < 2; sheet++) {
                const offset = sheet * (halfU + 1) * (vSteps + 1)
                for (let i = 0; i < halfU; i++) {
                    for (let j = 0; j < vSteps; j++) {
                        const aa = offset + i * (vSteps + 1) + j
                        const bb = aa + 1
                        const cc = aa + (vSteps + 1)
                        const dd = cc + 1
                        indices.push(aa, cc, bb, bb, cc, dd)
                    }
                }
            }
            const posArr = new Float32Array(vertices)
            const normArr = new Float32Array(normals)
            const idxArr = new Uint32Array(indices)
            const colors = computeHeightColors(posArr)
            return { positions: posArr, normals: normArr, indices: idxArr, colors }
        },
        traceXY: (a, b, c, k) => {
            // z = k → x²/a² + y²/b² = k²/c² - 1
            const r2 = (k * k) / (c * c) - 1
            if (r2 <= 0) return []
            return ellipsePoints(a * Math.sqrt(r2), b * Math.sqrt(r2), k, 'z')
        },
        traceXZ: (a, b, c, k) => {
            // y = k → -x²/a² + z²/c² = 1 + k²/b²
            const rhs = 1 + (k * k) / (b * b)
            return hyperbolaPointsVert(a, c, rhs, k, 'y')
        },
        traceYZ: (a, b, c, k) => {
            // x = k → -y²/b² + z²/c² = 1 + k²/a²
            const rhs = 1 + (k * k) / (a * a)
            return hyperbolaPointsVert2(b, c, rhs, k, 'x')
        },
    },
    {
        id: 'elliptic-cone',
        name: 'Cono Elíptico',
        formula: '\\frac{x^2}{a^2} + \\frac{y^2}{b^2} - \\frac{z^2}{c^2} = 0',
        params: { a: 2, b: 2, c: 3 },
        generate: (a, b, c, res) => {
            const uSteps = res, vSteps = res
            const vertices = []
            const normals = []
            const zLimit = 4
            for (let i = 0; i <= uSteps; i++) {
                const z = -zLimit + (2 * zLimit * i) / uSteps
                const r = Math.abs(z) / c
                for (let j = 0; j <= vSteps; j++) {
                    const u = (j / vSteps) * 2 * Math.PI
                    vertices.push(a * r * Math.cos(u), z, b * r * Math.sin(u))
                    const sign = z >= 0 ? 1 : -1
                    const nx = Math.cos(u) / a * sign
                    const ny = -1 / c
                    const nz = Math.sin(u) / b * sign
                    const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1
                    normals.push(nx / len, ny / len, nz / len)
                }
            }
            return buildIndexedMesh(vertices, normals, uSteps, vSteps)
        },
        traceXY: (a, b, c, k) => {
            // z = k → x²/a² + y²/b² = k²/c²
            const r = Math.abs(k) / c
            if (r < 0.001) return []
            return ellipsePoints(a * r, b * r, k, 'z')
        },
        traceXZ: (a, b, c, k) => {
            // y = k → x²/a² - z²/c² = -k²/b²
            const rhs = -(k * k) / (b * b)
            return hyperbolaPointsVert(a, c, -rhs, k, 'y')
        },
        traceYZ: (a, b, c, k) => {
            // x = k → y²/b² - z²/c² = -k²/a²
            const rhs = -(k * k) / (a * a)
            return hyperbolaPointsVert2(b, c, -rhs, k, 'x')
        },
    },
    {
        id: 'elliptic-paraboloid',
        name: 'Paraboloide Elíptico',
        formula: 'z = \\frac{x^2}{a^2} + \\frac{y^2}{b^2}',
        params: { a: 2, b: 2, c: 1 },
        generate: (a, b, _c, res) => {
            const uSteps = res, vSteps = res
            const vertices = []
            const normals = []
            const rMax = 4
            for (let i = 0; i <= uSteps; i++) {
                const r = (i / uSteps) * rMax
                for (let j = 0; j <= vSteps; j++) {
                    const u = (j / vSteps) * 2 * Math.PI
                    const x = r * Math.cos(u)
                    const yy = r * Math.sin(u)
                    const z = (x * x) / (a * a) + (yy * yy) / (b * b)
                    vertices.push(x, z, yy)
                    const nx = -2 * x / (a * a), nz = -2 * yy / (b * b), ny = 1
                    const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1
                    normals.push(nx / len, ny / len, nz / len)
                }
            }
            return buildIndexedMesh(vertices, normals, uSteps, vSteps)
        },
        traceXY: (a, b, _c, k) => {
            // z = k → x²/a² + y²/b² = k (ellipse if k > 0)
            if (k <= 0) return []
            return ellipsePoints(a * Math.sqrt(k), b * Math.sqrt(k), k, 'z')
        },
        traceXZ: (a, b, _c, k) => {
            // y = k → z = x²/a² + k²/b² (parabola)
            return parabolaPoints(a, b, k, 'y')
        },
        traceYZ: (a, b, _c, k) => {
            // x = k → z = k²/a² + y²/b²  (parabola)
            return parabolaPoints2(a, b, k, 'x')
        },
    },
    {
        id: 'hyperbolic-paraboloid',
        name: 'Paraboloide Hiperbólico',
        formula: 'z = \\frac{x^2}{a^2} - \\frac{y^2}{b^2}',
        params: { a: 2, b: 2, c: 1 },
        generate: (a, b, _c, res) => {
            const uSteps = res, vSteps = res
            const vertices = []
            const normals = []
            const limit = 4
            for (let i = 0; i <= uSteps; i++) {
                const x = -limit + (2 * limit * i) / uSteps
                for (let j = 0; j <= vSteps; j++) {
                    const y = -limit + (2 * limit * j) / vSteps
                    const z = (x * x) / (a * a) - (y * y) / (b * b)
                    vertices.push(x, z, y)
                    const nx = -2 * x / (a * a), nz = 2 * y / (b * b), ny = 1
                    const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1
                    normals.push(nx / len, ny / len, nz / len)
                }
            }
            return buildIndexedMesh(vertices, normals, uSteps, vSteps)
        },
        traceXY: (a, b, _c, k) => {
            // z = k → x²/a² - y²/b² = k (hyperbola)
            return hyperbolaPoints(a, b, k, k, 'z', 'xy')
        },
        traceXZ: (a, b, _c, k) => {
            // y = k → z = x²/a² - k²/b² (parabola opening up)
            const pts = []
            const steps = 100
            const limit = 4
            for (let i = 0; i <= steps; i++) {
                const x = -limit + (2 * limit * i) / steps
                const z = (x * x) / (a * a) - (k * k) / (b * b)
                pts.push(x, z, k)
            }
            return new Float32Array(pts)
        },
        traceYZ: (a, b, _c, k) => {
            // x = k → z = k²/a² - y²/b² (parabola opening down)
            const pts = []
            const steps = 100
            const limit = 4
            for (let i = 0; i <= steps; i++) {
                const y = -limit + (2 * limit * i) / steps
                const z = (k * k) / (a * a) - (y * y) / (b * b)
                pts.push(k, z, y)
            }
            return new Float32Array(pts)
        },
    },
    {
        id: 'elliptic-cylinder',
        name: 'Cilindro Elíptico',
        formula: '\\frac{x^2}{a^2} + \\frac{y^2}{b^2} = 1',
        params: { a: 2, b: 2, c: 3 },
        generate: (a, b, c, res) => {
            const uSteps = res, vSteps = res
            const vertices = []
            const normals = []
            for (let i = 0; i <= uSteps; i++) {
                const z = -c + (2 * c * i) / uSteps
                for (let j = 0; j <= vSteps; j++) {
                    const u = (j / vSteps) * 2 * Math.PI
                    const cosU = Math.cos(u), sinU = Math.sin(u)
                    vertices.push(a * cosU, z, b * sinU)
                    const nx = cosU / a, nz = sinU / b
                    const len = Math.sqrt(nx * nx + nz * nz) || 1
                    normals.push(nx / len, 0, nz / len)
                }
            }
            return buildIndexedMesh(vertices, normals, uSteps, vSteps)
        },
        traceXY: (a, b, c, k) => {
            // z = k → x²/a² + y²/b² = 1 (same ellipse always)
            if (Math.abs(k) > c) return []
            return ellipsePoints(a, b, k, 'z')
        },
        traceXZ: (a, b, c, k) => {
            // y = k → x²/a² = 1 - k²/b² → two vertical lines
            const r2 = 1 - (k * k) / (b * b)
            if (r2 < 0) return []
            const x = a * Math.sqrt(r2)
            const pts = []
            pts.push(x, -c, k, x, c, k)
            pts.push(NaN, NaN, NaN)
            pts.push(-x, -c, k, -x, c, k)
            return new Float32Array(pts)
        },
        traceYZ: (a, b, c, k) => {
            // x = k → y²/b² = 1 - k²/a²
            const r2 = 1 - (k * k) / (a * a)
            if (r2 < 0) return []
            const y = b * Math.sqrt(r2)
            const pts = []
            pts.push(k, -c, y, k, c, y)
            pts.push(NaN, NaN, NaN)
            pts.push(k, -c, -y, k, c, -y)
            return new Float32Array(pts)
        },
    },
    {
        id: 'parabolic-cylinder',
        name: 'Cilindro Parabólico',
        formula: 'z = \\frac{x^2}{a^2}',
        params: { a: 2, b: 3, c: 3 },
        generate: (a, _b, c, res) => {
            const uSteps = res, vSteps = res
            const vertices = []
            const normals = []
            const xLimit = 4
            for (let i = 0; i <= uSteps; i++) {
                const x = -xLimit + (2 * xLimit * i) / uSteps
                const z = (x * x) / (a * a)
                for (let j = 0; j <= vSteps; j++) {
                    const y = -c + (2 * c * j) / vSteps
                    vertices.push(x, z, y)
                    const nx = -2 * x / (a * a), ny = 1
                    const len = Math.sqrt(nx * nx + ny * ny) || 1
                    normals.push(nx / len, ny / len, 0)
                }
            }
            return buildIndexedMesh(vertices, normals, uSteps, vSteps)
        },
        traceXY: (a, _b, c, k) => {
            // z = k → x² = a²·k (two points if k > 0)
            if (k < 0) return []
            const x = a * Math.sqrt(k)
            const pts = []
            pts.push(x, k, -c, x, k, c)
            pts.push(NaN, NaN, NaN)
            pts.push(-x, k, -c, -x, k, c)
            return new Float32Array(pts)
        },
        traceXZ: (a, _b, c, k) => {
            // y = k → z = x²/a² (parabola, same for all k)  
            const pts = []
            const steps = 100
            const xLimit = 4
            for (let i = 0; i <= steps; i++) {
                const x = -xLimit + (2 * xLimit * i) / steps
                pts.push(x, (x * x) / (a * a), k)
            }
            return new Float32Array(pts)
        },
        traceYZ: (a, _b, c, k) => {
            // x = k → z = k²/a² (horizontal line)
            const z = (k * k) / (a * a)
            const pts = []
            pts.push(k, z, -c, k, z, c)
            return new Float32Array(pts)
        },
    },
    {
        id: 'hyperbolic-cylinder',
        name: 'Cilindro Hiperbólico',
        formula: '\\frac{x^2}{a^2} - \\frac{y^2}{b^2} = 1',
        params: { a: 2, b: 2, c: 3 },
        generate: (a, b, c, res) => {
            const uSteps = res, vSteps = res
            const vertices = []
            const normals = []
            const tMax = 2
            // Two sheets
            for (let sheet = -1; sheet <= 1; sheet += 2) {
                for (let i = 0; i <= uSteps / 2; i++) {
                    const t = -tMax + (2 * tMax * i) / (uSteps / 2)
                    const coshT = Math.cosh(t), sinhT = Math.sinh(t)
                    for (let j = 0; j <= vSteps; j++) {
                        const z = -c + (2 * c * j) / vSteps
                        vertices.push(sheet * a * coshT, z, b * sinhT)
                        normals.push(sheet * coshT / a, 0, -sinhT / b)
                    }
                }
            }
            const halfU = Math.floor(uSteps / 2)
            const indices = []
            for (let sheet = 0; sheet < 2; sheet++) {
                const offset = sheet * (halfU + 1) * (vSteps + 1)
                for (let i = 0; i < halfU; i++) {
                    for (let j = 0; j < vSteps; j++) {
                        const aa = offset + i * (vSteps + 1) + j
                        const bb = aa + 1
                        const cc = aa + (vSteps + 1)
                        const dd = cc + 1
                        indices.push(aa, cc, bb, bb, cc, dd)
                    }
                }
            }
            const posArr = new Float32Array(vertices)
            const normArr = new Float32Array(normals)
            const idxArr = new Uint32Array(indices)
            const colors = computeHeightColors(posArr)
            return { positions: posArr, normals: normArr, indices: idxArr, colors }
        },
        traceXY: (a, b, c, k) => {
            // z = k → x²/a² - y²/b² = 1 (hyperbola)
            if (Math.abs(k) > c) return []
            return hyperbolaPointsHoriz(a, b, k)
        },
        traceXZ: (a, b, c, k) => {
            // y = k → x² = a²(1 + k²/b²) → two vertical lines
            const x = a * Math.sqrt(1 + (k * k) / (b * b))
            const pts = []
            pts.push(x, -c, k, x, c, k)
            pts.push(NaN, NaN, NaN)
            pts.push(-x, -c, k, -x, c, k)
            return new Float32Array(pts)
        },
        traceYZ: (a, b, c, k) => {
            // x = k → y²/b² = k²/a² - 1
            const r2 = (k * k) / (a * a) - 1
            if (r2 < 0) return []
            const y = b * Math.sqrt(r2)
            const pts = []
            pts.push(k, -c, y, k, c, y)
            pts.push(NaN, NaN, NaN)
            pts.push(k, -c, -y, k, c, -y)
            return new Float32Array(pts)
        },
    },
    {
        id: 'sphere',
        name: 'Esfera',
        formula: 'x^2 + y^2 + z^2 = r^2',
        params: { a: 2, b: 2, c: 2 },
        generate: (a, _b, _c, res) => {
            const uSteps = res, vSteps = res
            const vertices = []
            const normals = []
            for (let i = 0; i <= uSteps; i++) {
                const theta = (i / uSteps) * Math.PI
                const sinT = Math.sin(theta), cosT = Math.cos(theta)
                for (let j = 0; j <= vSteps; j++) {
                    const phi = (j / vSteps) * 2 * Math.PI
                    const sinP = Math.sin(phi), cosP = Math.cos(phi)
                    vertices.push(a * sinT * cosP, a * cosT, a * sinT * sinP)
                    normals.push(sinT * cosP, cosT, sinT * sinP)
                }
            }
            return buildIndexedMesh(vertices, normals, uSteps, vSteps)
        },
        traceXY: (a, _b, _c, k) => {
            const r2 = a * a - k * k
            if (r2 <= 0) return []
            const r = Math.sqrt(r2)
            return ellipsePoints(r, r, k, 'z')
        },
        traceXZ: (a, _b, _c, k) => {
            const r2 = a * a - k * k
            if (r2 <= 0) return []
            const r = Math.sqrt(r2)
            return ellipsePoints3(r, r, k, 'y')
        },
        traceYZ: (a, _b, _c, k) => {
            const r2 = a * a - k * k
            if (r2 <= 0) return []
            const r = Math.sqrt(r2)
            return ellipsePoints2(r, r, k, 'x')
        },
    },
]

// ===== Helper functions =====

function buildIndexedMesh(vertices, normals, uSteps, vSteps) {
    const indices = []
    for (let i = 0; i < uSteps; i++) {
        for (let j = 0; j < vSteps; j++) {
            const a = i * (vSteps + 1) + j
            const b = a + 1
            const c = a + (vSteps + 1)
            const d = c + 1
            indices.push(a, c, b, b, c, d)
        }
    }
    const posArr = new Float32Array(vertices)
    const normArr = new Float32Array(normals)
    const idxArr = new Uint32Array(indices)
    const colors = computeHeightColors(posArr)
    return { positions: posArr, normals: normArr, indices: idxArr, colors }
}

function computeHeightColors(positions) {
    const count = positions.length / 3
    const colors = new Float32Array(count * 3)
    let yMin = Infinity, yMax = -Infinity
    for (let i = 0; i < count; i++) {
        const y = positions[i * 3 + 1]
        if (y < yMin) yMin = y
        if (y > yMax) yMax = y
    }
    const range = yMax - yMin || 1
    for (let i = 0; i < count; i++) {
        const t = (positions[i * 3 + 1] - yMin) / range
        const [r, g, b] = heightToColor(t)
        colors[i * 3] = r
        colors[i * 3 + 1] = g
        colors[i * 3 + 2] = b
    }
    return colors
}

/**
 * Maps [0,1] → RGB gradient: deep teal → cyan → emerald → gold → coral
 */
function heightToColor(t) {
    const stops = [
        { t: 0.0, r: 0.050, g: 0.380, b: 0.420 },  // deep teal
        { t: 0.25, r: 0.133, g: 0.827, b: 0.933 },  // cyan
        { t: 0.5, r: 0.063, g: 0.725, b: 0.506 },  // emerald
        { t: 0.75, r: 0.961, g: 0.620, b: 0.043 },  // gold
        { t: 1.0, r: 0.957, g: 0.373, b: 0.282 },  // coral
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

// Ellipse in XY plane at height z=k (for z=k traces)
function ellipsePoints(rx, ry, k, plane) {
    const pts = []
    const steps = 120
    for (let i = 0; i <= steps; i++) {
        const t = (i / steps) * 2 * Math.PI
        if (plane === 'z') {
            pts.push(rx * Math.cos(t), k, ry * Math.sin(t))
        }
    }
    return new Float32Array(pts)
}

// Ellipse in XZ plane at y=k (for y=k traces)
function ellipsePoints3(rx, rz, k, plane) {
    const pts = []
    const steps = 120
    for (let i = 0; i <= steps; i++) {
        const t = (i / steps) * 2 * Math.PI
        pts.push(rx * Math.cos(t), rz * Math.sin(t), k)
    }
    return new Float32Array(pts)
}

// Ellipse in YZ plane at x=k (for x=k traces)
function ellipsePoints2(ry, rz, k, plane) {
    const pts = []
    const steps = 120
    for (let i = 0; i <= steps; i++) {
        const t = (i / steps) * 2 * Math.PI
        pts.push(k, rz * Math.sin(t), ry * Math.cos(t))
    }
    return new Float32Array(pts)
}

// Hyperbola helper
function hyperbolaPoints(semi1, semi2, rhs, k, fixedAxis, planeType) {
    const pts = []
    const steps = 100
    if (Math.abs(rhs) < 0.001) {
        // Degenerate: two lines
        const limit = 5
        for (let i = 0; i <= steps; i++) {
            const t = -limit + (2 * limit * i) / steps
            if (fixedAxis === 'y') {
                pts.push(semi1 * t / semi2, semi2 * t / semi2, k)
                pts.push(-semi1 * t / semi2, semi2 * t / semi2, k)
            }
        }
        return new Float32Array(pts)
    }
    if (rhs > 0) {
        // x²/(a²·rhs) - z²/(c²·rhs) = 1 → hyperbola opening in x
        const A = semi1 * Math.sqrt(rhs)
        const B = semi2 * Math.sqrt(rhs)
        const tMax = 2.5
        // Branch 1 and 2
        let firstBranch = true
        for (let branch = -1; branch <= 1; branch += 2) {
            if (!firstBranch) pts.push(NaN, NaN, NaN)
            firstBranch = false
            for (let i = 0; i <= steps; i++) {
                const t = -tMax + (2 * tMax * i) / steps
                if (fixedAxis === 'y') {
                    pts.push(branch * A * Math.cosh(t), B * Math.sinh(t), k)
                } else if (fixedAxis === 'x') {
                    if (planeType === 'yz') {
                        pts.push(k, B * Math.sinh(t), branch * A * Math.cosh(t))
                    }
                }
            }
        }
    } else {
        // z²/(c²·|rhs|) - x²/(a²·|rhs|) = 1 → hyperbola opening in z
        const absRhs = Math.abs(rhs)
        const A = semi1 * Math.sqrt(absRhs)
        const B = semi2 * Math.sqrt(absRhs)
        const tMax = 2.5
        let firstBranch2 = true
        for (let branch = -1; branch <= 1; branch += 2) {
            if (!firstBranch2) pts.push(NaN, NaN, NaN)
            firstBranch2 = false
            for (let i = 0; i <= steps; i++) {
                const t = -tMax + (2 * tMax * i) / steps
                if (fixedAxis === 'y') {
                    pts.push(A * Math.sinh(t), branch * B * Math.cosh(t), k)
                } else if (fixedAxis === 'x') {
                    if (planeType === 'yz') {
                        pts.push(k, branch * B * Math.cosh(t), A * Math.sinh(t))
                    }
                }
            }
        }
    }
    return new Float32Array(pts)
}

// Vertical hyperbola (z dominant) for hyperboloid 2 sheets
function hyperbolaPointsVert(semiX, semiZ, rhs, k, fixedAxis) {
    const pts = []
    const steps = 100
    const tMax = 2.5
    const A = semiX * Math.sqrt(rhs)
    const B = semiZ * Math.sqrt(rhs)
    let firstBranch = true
    for (let branch = -1; branch <= 1; branch += 2) {
        if (!firstBranch) pts.push(NaN, NaN, NaN)
        firstBranch = false
        for (let i = 0; i <= steps; i++) {
            const t = -tMax + (2 * tMax * i) / steps
            pts.push(A * Math.sinh(t), branch * B * Math.cosh(t), k)
        }
    }
    return new Float32Array(pts)
}

function hyperbolaPointsVert2(semiY, semiZ, rhs, k, fixedAxis) {
    const pts = []
    const steps = 100
    const tMax = 2.5
    const A = semiY * Math.sqrt(rhs)
    const B = semiZ * Math.sqrt(rhs)
    let firstBranch = true
    for (let branch = -1; branch <= 1; branch += 2) {
        if (!firstBranch) pts.push(NaN, NaN, NaN)
        firstBranch = false
        for (let i = 0; i <= steps; i++) {
            const t = -tMax + (2 * tMax * i) / steps
            pts.push(k, branch * B * Math.cosh(t), A * Math.sinh(t))
        }
    }
    return new Float32Array(pts)
}

// Horizontal hyperbola for x²/a² - y²/b² = 1 in z=k plane
function hyperbolaPointsHoriz(semiX, semiY, k) {
    const pts = []
    const steps = 100
    const tMax = 2.5
    let firstBranch = true
    for (let branch = -1; branch <= 1; branch += 2) {
        if (!firstBranch) pts.push(NaN, NaN, NaN)
        firstBranch = false
        for (let i = 0; i <= steps; i++) {
            const t = -tMax + (2 * tMax * i) / steps
            pts.push(branch * semiX * Math.cosh(t), k, semiY * Math.sinh(t))
        }
    }
    return new Float32Array(pts)
}

// Parabola y=k trace for elliptic paraboloid → z = x²/a² + k²/b²
function parabolaPoints(a, b, k, fixedAxis) {
    const pts = []
    const steps = 100
    const xLimit = 4
    for (let i = 0; i <= steps; i++) {
        const x = -xLimit + (2 * xLimit * i) / steps
        const z = (x * x) / (a * a) + (k * k) / (b * b)
        pts.push(x, z, k)
    }
    return new Float32Array(pts)
}

// Parabola x=k trace for elliptic paraboloid → z = k²/a² + y²/b²
function parabolaPoints2(a, b, k, fixedAxis) {
    const pts = []
    const steps = 100
    const yLimit = 4
    for (let i = 0; i <= steps; i++) {
        const y = -yLimit + (2 * yLimit * i) / steps
        const z = (k * k) / (a * a) + (y * y) / (b * b)
        pts.push(k, z, y)
    }
    return new Float32Array(pts)
}

export default QUADRICS
