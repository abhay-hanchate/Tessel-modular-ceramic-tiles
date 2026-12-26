import {
  ACESFilmicToneMapping, CanvasTexture, Color, CylinderGeometry, DataTexture, DoubleSide,
  EquirectangularReflectionMapping, ExtrudeGeometry, FloatType, Group, LatheGeometry, LinearFilter, Mesh,
  MeshPhysicalMaterial, Path, PerspectiveCamera, PlaneGeometry, RGBAFormat, RectAreaLight, SRGBColorSpace,
  Scene, Shape, SphereGeometry, TorusGeometry, Vector2, Vector3, WebGPURenderer, type BufferGeometry, type Object3D,
} from 'three/webgpu'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { OIDNDenoiser, WebGPUPathTracer } from 'three-gpu-pathtracer/webgpu'
import { initUNetFromURL } from 'oidn-webgpu'
import { column, flat, niche, tiled } from './tiles'

const q = new URLSearchParams(location.search)
const name = q.get('scene') ?? 'kitchen'
const samples = Number(q.get('samples') ?? 60)
const W = Number(q.get('w') ?? 1600)
const H = Number(q.get('h') ?? 1000)

type P = { color?: string; rough?: number; metal?: number; coat?: number; glow?: number; tex?: CanvasTexture; tiles?: boolean }
const mat = ({ color = '#fff', rough = 0.8, metal = 0, coat = 0, glow = 0, tex, tiles }: P) =>
  new MeshPhysicalMaterial({
    color, roughness: rough, metalness: metal, clearcoat: coat, clearcoatRoughness: 0.06, map: tex ?? null,
    vertexColors: !!tiles, side: DoubleSide, emissive: glow ? color : '#000', emissiveIntensity: glow,
  })
const mesh = (g: BufferGeometry, p: P, x = 0, y = 0, z = 0) => {
  const m = new Mesh(g, mat(p))
  m.position.set(x, y, z)
  return m
}
const box = (w: number, h: number, d: number, p: P, x: number, y: number, z: number, r = 0.006) =>
  mesh(new RoundedBoxGeometry(w, h, d, 3, r), p, x, y, z)
const lathe = (pts: [number, number][], p: P, x: number, y: number, z: number) =>
  mesh(new LatheGeometry(pts.map(([a, b]) => new Vector2(a, b)), 72), p, x, y, z)

function oak() {
  const c = document.createElement('canvas')
  c.width = 1024; c.height = 256
  const x = c.getContext('2d')!
  x.fillStyle = '#b88a5a'; x.fillRect(0, 0, 1024, 256)
  for (let i = 0; i < 520; i++) {
    x.strokeStyle = `rgba(${70 + Math.random() * 50},${40 + Math.random() * 30},20,${0.05 + Math.random() * 0.13})`
    x.lineWidth = 0.6 + Math.random() * 1.8
    x.beginPath()
    let y = Math.random() * 256
    x.moveTo(0, y)
    for (let k = 0; k <= 1024; k += 64) x.lineTo(k, (y += (Math.random() - 0.5) * 3))
    x.stroke()
  }
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return t
}
const OAK: P = { rough: 0.55, tex: oak() }
const BRASS: P = { color: '#c9964a', rough: 0.24, metal: 1 }
const STONE: P = { color: '#d9d5cc', rough: 0.35 }

const bowl = (r: number, h: number): [number, number][] => [[0, 0], [r * 0.4, 0], [r * 0.45, h * 0.08], [r * 0.85, h * 0.5], [r, h], [r * 0.95, h], [r * 0.8, h * 0.52], [r * 0.35, h * 0.14], [0, h * 0.12]]
const vase = (r: number, h: number): [number, number][] => [[0, 0], [r * 0.55, 0], [r * 0.9, h * 0.22], [r, h * 0.42], [r * 0.8, h * 0.66], [r * 0.34, h * 0.82], [r * 0.32, h * 0.92], [r * 0.46, h], [r * 0.4, h], [r * 0.26, h * 0.9], [r * 0.28, h * 0.8], [0, h * 0.7]]
const cup = (r: number, h: number): [number, number][] => [[0, 0], [r * 0.8, 0], [r, h * 0.2], [r, h], [r * 0.93, h], [r * 0.9, h * 0.2], [0, h * 0.12]]

/** A stuffed cushion: square outline, fat middle, pinched seam. */
function cushion(w: number, h: number, d: number, p: P, x: number, y: number, z: number) {
  const g = new SphereGeometry(1, 96, 64)
  const a = g.attributes.position
  for (let i = 0; i < a.count; i++) {
    const X = a.getX(i), Y = a.getY(i), Z = a.getZ(i)
    const m = Math.max(Math.abs(X), Math.abs(Y), 1e-4), k = Math.min(1.32, Math.hypot(X, Y) / m) * (1 - 0.06 * Math.abs(X * Y))
    a.setXYZ(i, (X * k * w) / 2, (Y * k * h) / 2, (Math.sign(Z) * Math.abs(Z) ** 0.85 * d) / 2)
  }
  g.computeVertexNormals()
  return mesh(g, p, x, y, z)
}

/** Afternoon light through a window with glazing bars. */
function sun(scene: Object3D, from: [number, number, number], to: [number, number, number], power: number, tint = '#ffd9a8') {
  // The lamp stands twice as far back as the window so the glazing bars throw readable shadows.
  const l = new RectAreaLight(tint, power * 4, 0.42, 0.42)
  l.position.set(...from).multiplyScalar(2).sub(new Vector3(...to))
  l.lookAt(...to)
  scene.add(l)
  const g = new Group()
  const bar: P = { color: '#222', rough: 1 }
  for (const x of [-0.75, -0.25, 0.25, 0.75]) g.add(box(0.07, 3, 0.04, bar, x, 0, 0))
  for (const y of [-0.55, 0, 0.55]) g.add(box(3, 0.07, 0.04, bar, 0, y, 0))
  const cover = (w: number, h: number, x: number, y: number) => g.add(mesh(new PlaneGeometry(w, h), bar, x, y, 0))
  cover(4, 6, -2.78, 0); cover(4, 6, 2.78, 0); cover(1.7, 3, 0, 2.1); cover(1.7, 3, 0, -2.1)
  g.position.set(...from)
  g.lookAt(l.position)
  scene.add(g)
}
const panel = (scene: Object3D, w: number, h: number, power: number, tint: string, at: [number, number, number], to: [number, number, number]) => {
  const l = new RectAreaLight(tint, power, w, h)
  l.position.set(...at)
  l.lookAt(...to)
  scene.add(l)
}

type Shot = { scene: Scene; from: [number, number, number]; to: [number, number, number]; fov: number; sky: [string, string]; power: number; exposure: number }
const pick = (list: string[], i: number) => list[Math.floor(Math.abs(Math.sin(i * 17.7) * 9999)) % list.length]

const SCENES: Record<string, () => Shot> = {
  kitchen() {
    const s = new Scene()
    s.add(mesh(new PlaneGeometry(6, 4), { color: '#c9cfd2', rough: 1 }, 0, 1.6, 0.002))
    s.add(mesh(tiled(4.6, 1.9, flat, (t, i) => (t.mirrored ? '#e6e9e2' : pick(['#17389c', '#1b43b8', '#2450c8', '#16338f'], i))), { tiles: true, rough: 0.09, coat: 0.6 }, 0, 1.86, 0))
    s.add(box(5, 0.045, 0.68, STONE, 0, 0.9, 0.34, 0.008))
    for (let i = -4; i < 5; i++) s.add(box(0.592, 0.8, 0.03, OAK, i * 0.6, 0.46, 0.62, 0.005))
    s.add(box(5, 0.86, 0.5, { color: '#2a1a12' }, 0, 0.45, 0.33))
    s.add(box(2.1, 0.034, 0.24, OAK, 0.55, 1.74, 0.14, 0.005))
    for (const x of [-0.35, 1.45]) s.add(box(0.012, 0.14, 0.2, BRASS, x, 1.66, 0.12, 0.003))
    s.add(lathe(bowl(0.12, 0.075), { color: '#efe9da', rough: 0.2, coat: 0.7 }, 0, 1.757, 0.14))
    s.add(lathe(bowl(0.105, 0.07), { color: '#86b69d', rough: 0.2, coat: 0.7 }, 0, 1.79, 0.14))
    for (let i = 0; i < 4; i++) s.add(lathe(cup(0.04, 0.085), { color: ['#dc5527', '#efe9da', '#efc958', '#efe9da'][i], rough: 0.2, coat: 0.6 }, 0.38 + i * 0.12, 1.757, 0.14 + (i % 2) * 0.02))
    s.add(lathe(vase(0.09, 0.27), { color: '#dc5527', rough: 0.24, coat: 0.6 }, 1.22, 1.757, 0.14))
    // Tap
    s.add(mesh(new CylinderGeometry(0.014, 0.014, 0.3, 32), BRASS, -0.72, 1.07, 0.16))
    const arc = mesh(new TorusGeometry(0.1, 0.0125, 20, 60, Math.PI), BRASS, -0.72, 1.22, 0.26)
    arc.rotation.y = Math.PI / 2
    s.add(arc, mesh(new CylinderGeometry(0.0125, 0.0125, 0.06, 32), BRASS, -0.72, 1.19, 0.36))
    s.add(lathe([[0, 0], [0.022, 0], [0.026, 0.05], [0.012, 0.06], [0, 0.06]], BRASS, -0.6, 0.922, 0.16))
    s.add(lathe(bowl(0.19, 0.1), { color: '#efe9da', rough: 0.25, coat: 0.6 }, 0.62, 0.922, 0.36))
    for (const [x, y, z] of [[0, 0.075, 0], [0.085, 0.085, 0.03], [-0.08, 0.085, 0.02], [0.02, 0.09, 0.09], [0.01, 0.13, 0.03]] as const) {
      const l = mesh(new SphereGeometry(0.046, 40, 24), { color: '#f0b92a', rough: 0.42 }, 0.62 + x, 0.922 + y, 0.36 + z)
      l.scale.set(1.22, 1, 1); l.rotation.set(x * 9, z * 30, x * 6)
      s.add(l)
    }
    s.add(box(0.36, 0.022, 0.24, OAK, 1.2, 0.935, 0.34, 0.008))
    s.add(lathe(vase(0.075, 0.36), { color: '#1c1210', rough: 0.12, coat: 0.8 }, 1.26, 0.946, 0.3))
    sun(s, [-4.6, 4.4, 4.6], [0.25, 1.35, 0], 2100)
    panel(s, 3, 2.4, 3.4, '#dbe9ff', [3.4, 2.4, 3.6], [0, 1.3, 0])
    return { scene: s, from: [-0.95, 1.5, 3.1], to: [0.18, 1.4, 0], fov: 33, sky: ['#bcd0e6', '#6d6256'], power: 0.5, exposure: 0.95 }
  },
  bath() {
    const s = new Scene()
    s.add(mesh(new PlaneGeometry(8, 5), { color: '#e9e3d2', rough: 1 }, 0, 1.8, 0.002))
    s.add(mesh(tiled(5.4, 2.9, flat, (t, i) => (t.mirrored ? '#dc7a3c' : pick(['#efc958', '#edc34c', '#f2d272', '#e9bd48'], i))), { tiles: true, rough: 0.16, coat: 0.5 }, 0, 1.45, 0))
    const floor = mesh(tiled(6, 4.6, flat, (_, i) => pick(['#86b69d', '#94c1aa', '#78a992', '#a6cdb9'], i), [0.4, 0.2]), { tiles: true, rough: 0.12, coat: 0.6 }, 0, -0.012, 2.1)
    floor.rotation.x = -Math.PI / 2
    const bed = mesh(new PlaneGeometry(8, 7), { color: '#d9d9cf', rough: 1 }, 0, -0.01, 2.4)
    bed.rotation.x = -Math.PI / 2
    s.add(floor, bed)
    const tub = lathe([[0, 0.05], [0.3, 0.05], [0.33, 0.02], [0.36, 0.06], [0.4, 0.3], [0.45, 0.56], [0.475, 0.6], [0.47, 0.62], [0.43, 0.61], [0.37, 0.32], [0.3, 0.14], [0, 0.13]], { color: '#f4f4f0', rough: 0.08, coat: 1 }, 0.1, 0, 0.78)
    tub.scale.x = 1.78
    s.add(tub)
    // Floor-standing filler
    s.add(mesh(new CylinderGeometry(0.014, 0.014, 0.96, 32), BRASS, 0.98, 0.48, 0.62))
    const arc = mesh(new TorusGeometry(0.11, 0.013, 20, 60, Math.PI), BRASS, 0.87, 0.96, 0.62)
    s.add(arc, mesh(new CylinderGeometry(0.013, 0.013, 0.09, 32), BRASS, 0.76, 0.915, 0.62))
    // Stool with towels
    s.add(mesh(new CylinderGeometry(0.17, 0.17, 0.035, 64), OAK, -1.2, 0.44, 0.95))
    for (let i = 0; i < 3; i++) { const a = (i / 3) * 6.28 + 0.4; const l = mesh(new CylinderGeometry(0.014, 0.011, 0.44, 24), OAK, -1.2 + Math.cos(a) * 0.12, 0.22, 0.95 + Math.sin(a) * 0.12); s.add(l) }
    s.add(box(0.27, 0.055, 0.2, { color: '#f3efe6', rough: 1 }, -1.2, 0.487, 0.95, 0.024), box(0.26, 0.05, 0.19, { color: '#a5402b', rough: 1 }, -1.195, 0.54, 0.95, 0.022))
    s.add(lathe(vase(0.13, 0.42), { color: '#2c1713', rough: 0.1, coat: 0.9 }, 1.62, 0, 0.5))
    sun(s, [-4.2, 4.6, 4.9], [0.3, 1.0, 0.1], 2300, '#ffdcae')
    panel(s, 3, 3, 3.2, '#e4efff', [3.6, 2.6, 4], [0, 0.8, 0])
    return { scene: s, from: [-0.5, 1.28, 4.35], to: [0.12, 0.94, 0], fov: 34, sky: ['#d3dfe6', '#8d8a78'], power: 0.55, exposure: 0.9 }
  },
  column() {
    const s = new Scene()
    s.add(mesh(new PlaneGeometry(12, 6), { color: '#e2b7a2', rough: 1 }, 0, 2, -1.8))
    const f = mesh(new PlaneGeometry(14, 12), { color: '#8d817a', rough: 0.22 }, 0, 0, 2)
    f.rotation.x = -Math.PI / 2
    s.add(f)
    const R = 0.36
    s.add(mesh(new CylinderGeometry(R + 0.002, R + 0.002, 4, 96), { color: '#e6ddd2', rough: 1 }, 0.35, 2, 0))
    s.add(mesh(tiled(2 * Math.PI * R - 0.13, 3.6, column(R), (t, i) => (t.mirrored ? '#5e0d1c' : pick(['#dc5527', '#d44d20', '#e2622f', '#c9481f'], i)), [0.3, 0.1]), { tiles: true, rough: 0.14, coat: 0.5 }, 0.35, 1.75, 0))
    // Curved bench around the column
    s.add(lathe([[R + 0.02, 0.4], [0.86, 0.4], [0.875, 0.42], [0.86, 0.45], [R + 0.02, 0.45]], OAK, 0.35, 0, 0))
    s.add(lathe([[0.78, 0], [0.8, 0.4], [0.76, 0.4], [0.74, 0]], { color: '#4a0a18', rough: 0.5 }, 0.35, 0, 0))
    // Side table and cup
    s.add(mesh(new CylinderGeometry(0.24, 0.24, 0.024, 72), { color: '#1c1210', rough: 0.2, coat: 0.6 }, -1.15, 0.52, 0.35), mesh(new CylinderGeometry(0.018, 0.018, 0.52, 24), BRASS, -1.15, 0.26, 0.35), mesh(new CylinderGeometry(0.15, 0.15, 0.014, 60), BRASS, -1.15, 0.007, 0.35))
    s.add(lathe(cup(0.042, 0.07), { color: '#efe9da', rough: 0.2, coat: 0.7 }, -1.1, 0.532, 0.4), lathe(vase(0.06, 0.24), { color: '#86b69d', rough: 0.16, coat: 0.8 }, -1.22, 0.532, 0.3))
    s.add(mesh(new SphereGeometry(0.17, 48, 32), { color: '#ffe3bd', glow: 2.6 }, -1.15, 2.02, -0.5), mesh(new CylinderGeometry(0.004, 0.004, 2, 12), BRASS, -1.15, 3.18, -0.5))
    sun(s, [-4.4, 4.0, 4.2], [0.3, 1.25, -0.3], 2300, '#ffcf98')
    panel(s, 3, 3, 3.4, '#dbe6ff', [3.8, 2.6, 3], [0.3, 1.2, 0])
    return { scene: s, from: [-1.0, 1.35, 4.3], to: [-0.2, 1.22, 0], fov: 34, sky: ['#cdd8e2', '#7b6a60'], power: 0.5, exposure: 0.95 }
  },
  niche() {
    const s = new Scene()
    const R = 0.95
    s.add(mesh(tiled(Math.PI * R * 0.98, 2.9, niche(R), (t, i) => (t.mirrored ? '#e58d86' : pick(['#6d0f20', '#7d1426', '#5e0d1c', '#8a1a2c'], i)), [0.2, 0.3]), { tiles: true, rough: 0.09, coat: 0.7 }, 0, 1.35, 0))
    const back = mesh(new CylinderGeometry(R + 0.004, R + 0.004, 3.4, 96, 1, true, Math.PI / 2, Math.PI), { color: '#c9a49c', rough: 1 }, 0, 1.4, 0)
    s.add(back)
    // Plaster wall with an arched opening
    const w = new Shape()
    w.moveTo(-5, 0); w.lineTo(5, 0); w.lineTo(5, 4); w.lineTo(-5, 4); w.closePath()
    const hole = new Path()
    const o = 0.9, spring = 1.55
    hole.moveTo(-o, 0.0); hole.lineTo(o, 0.0); hole.lineTo(o, spring); hole.absarc(0, spring, o, 0, Math.PI, false); hole.lineTo(-o, 0.0)
    w.holes.push(hole)
    s.add(mesh(new ExtrudeGeometry(w, { depth: 0.12, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 64 }), { color: '#d9c2bb', rough: 1 }, 0, 0, 0.02))
    const f = mesh(new PlaneGeometry(12, 10), { ...OAK, rough: 0.4 }, 0, 0, 2)
    f.rotation.x = -Math.PI / 2
    s.add(f)
    // Half-round bench, cushion, lamp
    const seat = mesh(new CylinderGeometry(R - 0.03, R - 0.03, 0.05, 96, 1, false, Math.PI / 2, Math.PI), OAK, 0, 0.43, 0.02)
    const base = mesh(new CylinderGeometry(R - 0.1, R - 0.1, 0.4, 96, 1, false, Math.PI / 2, Math.PI), { color: '#4a0a18', rough: 0.6 }, 0, 0.2, 0)
    const front = box((R - 0.1) * 2, 0.4, 0.02, { color: '#4a0a18', rough: 0.6 }, 0, 0.2, 0)
    s.add(seat, base, front)
    const c1 = cushion(0.44, 0.42, 0.2, { color: '#efc958', rough: 1 }, -0.38, 0.655, -0.5)
    c1.rotation.set(-0.25, 0.5, 0.05)
    const c2 = cushion(0.36, 0.33, 0.17, { color: '#e9e1d3', rough: 1 }, 0.03, 0.61, -0.58)
    c2.rotation.set(-0.28, 0.1, -0.06)
    s.add(c1, c2)
    s.add(mesh(new SphereGeometry(0.115, 48, 32), { color: '#ffdca8', glow: 7 }, 0.24, 1.72, -0.5), mesh(new CylinderGeometry(0.004, 0.004, 1.4, 12), BRASS, 0.24, 2.5, -0.5))
    s.add(lathe(vase(0.1, 0.34), { color: '#e6e9e2', rough: 0.14, coat: 0.8 }, 0.55, 0.456, -0.3))
    sun(s, [-3.8, 3.7, 5.2], [0.15, 1.2, -0.4], 1900, '#ffd2a0')
    panel(s, 3, 3, 3, '#e2ebff', [3.2, 2.6, 4.4], [0, 1.2, 0])
    return { scene: s, from: [-0.75, 1.42, 4.1], to: [0.02, 1.24, 0], fov: 34, sky: ['#d5dbe4', '#8d7a70'], power: 0.5, exposure: 0.95 }
  },
}

function sky(top: string, bottom: string, power: number) {
  const a = new Color(top), b = new Color(bottom), h = 32, d = new Float32Array(4 * h * 2)
  for (let j = 0; j < h; j++) for (let i = 0; i < 2; i++) { const c = b.clone().lerp(a, j / h).multiplyScalar(power); d.set([c.r, c.g, c.b, 1], (j * 2 + i) * 4) }
  const t = new DataTexture(d, 2, h, RGBAFormat, FloatType)
  t.mapping = EquirectangularReflectionMapping
  t.minFilter = t.magFilter = LinearFilter
  t.needsUpdate = true
  return t
}

const status = document.getElementById('s')!
const report = (m: string) => { status.textContent = m; void fetch(`/save?name=${name}-log`, { method: 'POST', body: m }) }
addEventListener('error', (e) => report('error ' + e.message))
addEventListener('unhandledrejection', (e) => report('error ' + e.reason?.stack))

const shot = SCENES[name]()
const renderer = new WebGPURenderer({ powerPreference: 'high-performance' })
await renderer.init()
renderer.setSize(W, H)
renderer.toneMapping = ACESFilmicToneMapping
renderer.toneMappingExposure = shot.exposure
document.body.append(renderer.domElement)
const adapter = await (navigator as any).gpu?.requestAdapter({ powerPreference: 'high-performance' })
const gpu = adapter ? `${adapter.info.vendor} ${adapter.info.architecture}` : 'no webgpu'

shot.scene.environment = shot.scene.background = sky(shot.sky[0], shot.sky[1], shot.power)
const cam = new PerspectiveCamera(shot.fov, W / H, 0.05, 60)
cam.position.set(...shot.from)
cam.lookAt(...shot.to)
cam.updateMatrixWorld()
shot.scene.updateMatrixWorld(true)

const pt = new WebGPUPathTracer(renderer)
pt.maxBounces = 6
pt.filterGlossyFactor = 0.6
pt.clampIndirect = 6
pt.renderDelay = 0
pt.minSamples = 0
pt.fadeDuration = 0
pt.dynamicLowRes = false
pt.maxSamples = samples
pt.setDenoiser(new OIDNDenoiser({ initUNetFromURL, auxWeightsUrl: '/weights/rt_hdr_alb_nrm.tza' }))
pt.setScene(shot.scene, cam)

const t0 = performance.now()
const secs = () => ((performance.now() - t0) / 1000).toFixed(0)
let note = 0
pt.addEventListener('progress', (e: any) => {
  if (performance.now() - note < 1500) return
  note = performance.now()
  report(`${gpu} ${e.stage} ${e.progress?.toFixed(2) ?? ''} at ${secs()}s`)
})
const loop = () => {
  pt.renderSample()
  if (!pt.complete) return void requestAnimationFrame(loop)
  // The canvas is only readable in the same task that drew it.
  renderer.domElement.toBlob(async (b) => {
    await fetch(`/save?name=${name}`, { method: 'POST', body: b })
    report(`done ${gpu} ${samples} samples in ${secs()}s`)
  })
}
requestAnimationFrame(loop)
