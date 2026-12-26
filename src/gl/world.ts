import {
  CanvasTexture, CircleGeometry, Color, DirectionalLight, Fog, HalfFloatType, HemisphereLight, LinearFilter,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, NeutralToneMapping, PCFShadowMap, PerspectiveCamera, Plane,
  PlaneGeometry, Raycaster, SRGBColorSpace, Scene, ShaderMaterial, Vector2, Vector3, WebGLRenderTarget, WebGLRenderer,
} from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { Field, type Look } from './field'
import { HeroTile } from './hero-tile'
import { KEYS, START, resolve, type LookName, type Shot } from './shots'
import { studioEnvironment } from './studio-light'

const UP = new Vector3(0, 1, -1).normalize() // never parallel to a view direction we use, level in both extremes
const smooth = (t: number) => t * t * (3 - 2 * t)

/** Tone map, vignette and grain in one pass, straight to the screen. */
const FINISH = {
  depthTest: false,
  depthWrite: false,
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uVig: { value: 0 }, uAspect: { value: 1 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uTime, uVig, uAspect; varying vec2 vUv;
    float h(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
    void main(){
      gl_FragColor = vec4(texture2D(tDiffuse, vUv).rgb, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      vec3 c = gl_FragColor.rgb;
      vec2 d = (vUv-.5)*vec2(mix(1.,uAspect,.5),1.);
      c *= 1. - uVig*smoothstep(.25,.95,length(d)*1.25);
      c += (h(gl_FragCoord.xy + fract(uTime)*917.) - .5)*.022;
      gl_FragColor = vec4(c,1.);
    }`,
}

/** Quality steps, best first. Shadows go before sharpness, sharpness before smoothness. */
const LADDER = [
  { dpr: 1.75, shadows: true, samples: 4 },
  { dpr: 1.35, shadows: true, samples: 4 },
  { dpr: 1.35, shadows: false, samples: 2 },
  { dpr: 1, shadows: false, samples: 2 },
  { dpr: 0.85, shadows: false, samples: 2 },
  { dpr: 0.7, shadows: false, samples: 0 },
]

export type WorldOptions = { canvas: HTMLCanvasElement; still: boolean; small: boolean }

export class World {
  readonly field: Field
  readonly hero: HeroTile
  readonly shot: Shot = { ...START }
  /** 0 to 1 while the opening plays; the camera starts high and settles. */
  intro = 0
  wordRise = 0
  air = new Color('#b7d1c3')
  onLook: (name: LookName) => void = () => {}
  onHeat: (fire: number, heat: number) => void = () => {}
  /** Fires when the backdrop crosses between light and dark, so text can swap ink. */
  onTone: (dark: boolean) => void = () => {}
  private dark = false
  paused = false

  private renderer: WebGLRenderer
  private scene = new Scene()
  private camera = new PerspectiveCamera(38, 1, 0.5, 260)
  private frameTarget = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: 4 })
  private bloom = new UnrealBloomPass(new Vector2(4, 4), 0.8, 0.55, 0.55)
  private finish = new ShaderMaterial(FINISH)
  private quad = new FullScreenQuad(this.finish)
  private key = new DirectionalLight('#fff3e2', 2.6)
  private hemi = new HemisphereLight('#ffffff', '#c3cfca', 0.5)
  private grout: Mesh<CircleGeometry, MeshStandardMaterial>
  private groutColour = new Color('#d9dfd6')
  private word: Mesh<PlaneGeometry, MeshBasicMaterial> | null = null
  private bg = new Color()
  private airNow = new Color('#b7d1c3')
  private keys = resolve(KEYS)
  private stops: number[] = []
  private look: LookName | null = null
  private pointer = new Vector2(9, 9)
  private pointerOn = 0
  private ray = new Raycaster()
  private floor = new Plane(new Vector3(0, 1, 0), 0)
  private at = new Vector3()
  private last = 0
  private slow = 0
  private frames = 0
  private strikes = 0
  private level = 0
  private raf = 0
  private first = true

  constructor(private o: WorldOptions) {
    const r = (this.renderer = new WebGLRenderer({ canvas: o.canvas, antialias: false, powerPreference: 'high-performance' }))
    r.toneMapping = NeutralToneMapping
    r.shadowMap.enabled = true
    r.shadowMap.type = PCFShadowMap
    this.level = this.guessLevel()

    this.scene.environment = studioEnvironment(r)
    this.scene.fog = new Fog('#b7d1c3', 16, 50)
    this.scene.background = this.bg

    this.field = new Field(o.small ? 34 : 47, o.still, this.level > 2 ? 1 : 2)
    this.hero = new HeroTile(this.field.tiles[this.field.heroIndex])
    this.scene.add(this.field.group, this.hero.group, this.hemi, this.key, this.key.target)

    this.grout = new Mesh(new CircleGeometry(this.field.radius + 0.6, 96), new MeshStandardMaterial({ roughness: 0.95, color: this.groutColour }))
    this.grout.rotation.x = -Math.PI / 2
    this.grout.position.y = -0.09
    this.grout.receiveShadow = true
    this.scene.add(this.grout)

    this.key.shadow.mapSize.set(o.small ? 1024 : 2048, o.small ? 1024 : 2048)
    this.key.shadow.bias = -0.0006
    this.key.shadow.normalBias = 0.05
    this.key.castShadow = true

    this.finish.uniforms.tDiffuse.value = this.frameTarget.texture

    // Phones: stand further back at the end and leave room for the footer.
    if (o.small) for (const k of this.keys) if (k.el === '#end') Object.assign(k.s, { py: 92, pz: k.s.pz + 9, tz: k.s.tz + 13 })

    this.resize()
    addEventListener('pointermove', this.onPointer, { passive: true })
    document.addEventListener('pointerleave', this.offPointer)
  }

  start() {
    this.last = performance.now()
    const tick = (t: number) => {
      this.raf = requestAnimationFrame(tick)
      this.frame(t)
    }
    this.raf = requestAnimationFrame(tick)
  }

  dispose() {
    cancelAnimationFrame(this.raf)
    removeEventListener('pointermove', this.onPointer)
    document.removeEventListener('pointerleave', this.offPointer)
    this.frameTarget.dispose()
    this.bloom.dispose()
    this.quad.dispose()
    this.renderer.dispose()
  }

  private onPointer = (e: PointerEvent) => {
    this.pointer.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2)
    this.pointerOn = e.pointerType === 'touch' ? 0 : 1
  }
  private offPointer = () => { this.pointerOn = 0 }

  /** The brand name, standing behind the sea. */
  setWord(text: string) {
    const c = document.createElement('canvas')
    const size = 640
    const x = c.getContext('2d')!
    const font = `800 ${size}px "Zalando Sans Expanded Variable"`
    x.font = font
    x.letterSpacing = `${-size * 0.045}px`
    const m = x.measureText(text)
    c.width = Math.ceil(m.width + 40)
    c.height = Math.ceil(size * 0.82)
    x.font = font
    x.letterSpacing = `${-size * 0.045}px`
    x.fillStyle = '#4a0a18'
    x.fillText(text, 20, size * 0.76)
    const tex = new CanvasTexture(c)
    tex.colorSpace = SRGBColorSpace
    tex.minFilter = LinearFilter
    tex.generateMipmaps = false
    this.word = new Mesh(
      new PlaneGeometry(c.width / c.height, 1),
      new MeshBasicMaterial({ map: tex, transparent: true, fog: false, depthWrite: false }),
    )
    this.word.position.z = -19
    this.scene.add(this.word)
    this.fitWord()
  }

  private fitWord() {
    if (!this.word) return
    // Fill the frame edge to edge at the word's distance from the opening camera.
    const dist = START.pz + 19
    const wide = 2 * Math.tan((this.fovFor(START.fov) * Math.PI) / 360) * dist * this.camera.aspect
    const ratio = (this.word.geometry.parameters as { width: number }).width
    // On short, wide screens leave room above for the headline.
    const tall = wide / this.camera.aspect
    this.word.scale.setScalar(Math.min((wide * 0.955) / ratio, tall * 0.385))
  }

  private fovFor(f: number) {
    const a = this.camera.aspect
    return a < 1.25 ? Math.min(82, f * (1 + (1.25 - a) * 0.75)) : f
  }

  measure() {
    const y = scrollY
    this.stops = this.keys.map((k) => {
      const el = document.querySelector<HTMLElement>(k.el)
      if (!el) return Infinity
      const b = el.getBoundingClientRect()
      const top = b.top + y
      return k.at < 0 ? top + k.at * innerHeight : top + k.at * Math.max(0, b.height - innerHeight)
    })
  }

  resize() {
    const w = innerWidth, h = innerHeight
    const q = LADDER[this.level]
    const dpr = Math.min(devicePixelRatio, q.dpr)
    this.key.castShadow = q.shadows
    this.renderer.setPixelRatio(dpr)
    this.renderer.setSize(w, h, false)
    if (this.frameTarget.samples !== q.samples) {
      this.frameTarget.dispose()
      this.frameTarget.samples = q.samples
    }
    this.frameTarget.setSize(Math.round(w * dpr), Math.round(h * dpr))
    this.bloom.setSize(Math.round(w * dpr), Math.round(h * dpr))
    this.camera.aspect = w / h
    this.finish.uniforms.uAspect.value = w / h
    this.fitWord()
    this.measure()
  }

  /** Frame a wall of w×h metres, clear of a control panel covering part of the screen. */
  frameWall(w: number, h: number, panel: { right: number; bottom: number }) {
    const M = 0.36 / 0.027 // world units per metre
    const tan = Math.tan((this.fovFor(34) * Math.PI) / 360)
    const freeX = 1 - panel.right, top = 92 / innerHeight // height of the navigation
    const freeY = 1 - panel.bottom - top
    const seen = Math.max((h * M * 1.08) / freeY, (w * M * 1.1) / freeX / this.camera.aspect)
    const py = seen / (2 * tan)
    const px = (panel.right / 2) * seen * this.camera.aspect
    const pz = ((panel.bottom - top) / 2) * seen
    for (const k of this.keys) if (k.el === '#build') Object.assign(k.s, { px, tx: px, py, pz: pz + 0.6, tz: pz })
  }

  setGrout(hex: string) { this.groutColour.set(hex) }

  /** Which tile is under this screen point, when looking at the flat floor? */
  pick(clientX: number, clientY: number) {
    const p = new Vector2((clientX / innerWidth) * 2 - 1, 1 - (clientY / innerHeight) * 2)
    this.ray.setFromCamera(p, this.camera)
    this.floor.constant = -0.13
    const hit = this.ray.ray.intersectPlane(this.floor, this.at)
    return hit ? this.field.hit(hit.x, hit.z) : -1
  }

  paint(look: Look, origin?: { x: number; y: number } | null, spread?: number, instant?: boolean) {
    this.field.paint(look, origin, spread, instant)
  }

  /** Save the current frame, for downloading a wall. */
  snapshot() {
    this.draw(0)
    return this.o.canvas.toDataURL('image/png')
  }

  private target(): { s: Shot; look: LookName } {
    const y = scrollY
    let i = 0
    while (i < this.stops.length - 1 && y >= this.stops[i + 1]) i++
    let look: LookName = 'sea'
    for (let k = i; k >= 0; k--) if (this.keys[k].look) { look = this.keys[k].look!; break }
    const a = this.keys[i], b = this.keys[Math.min(i + 1, this.keys.length - 1)]
    const span = this.stops[i + 1] - this.stops[i]
    const t = span > 0 && isFinite(span) ? smooth(Math.min(1, Math.max(0, (y - this.stops[i]) / span))) : 0
    const s = {} as Shot
    for (const k in a.s) {
      const n = k as keyof Shot
      s[n] = a.s[n] + (b.s[n] - a.s[n]) * t
    }
    return { s, look }
  }

  private frame(now: number) {
    const dt = Math.min(0.05, (now - this.last) / 1000)
    const raw = now - this.last
    this.last = now
    if (this.paused || document.hidden) return
    this.tune(raw)

    const { s: goal, look } = this.target()
    if (look !== this.look) { this.look = look; this.onLook(look) }
    const S = this.shot
    const k = this.first || this.o.still ? 1 : 1 - Math.exp(-dt * 9)
    this.first = false
    for (const n in goal) S[n as keyof Shot] += (goal[n as keyof Shot] - S[n as keyof Shot]) * k

    const u = this.field.uniforms
    const time = (u.uTime.value += dt)
    u.uWave.value = this.o.still ? S.wave * 0.4 : S.wave
    if (this.o.still) u.uWave.value = 0
    u.uBend.value = S.bend < 0.0005 ? 0 : S.bend
    u.uArc.value = S.arc
    u.uDrop.value = S.drop
    u.uFar.value = S.fogF + 4
    this.field.group.visible = S.drop < 33.9

    // Camera, with a small amount of parallax from the pointer.
    const c = this.camera
    const open = 1 - this.intro
    const px = this.pointerOn * (this.o.still ? 0 : 1)
    this.sway.x += (this.pointer.x * px * 0.35 - this.sway.x) * (1 - Math.exp(-dt * 3))
    this.sway.y += (this.pointer.y * px * 0.2 - this.sway.y) * (1 - Math.exp(-dt * 3))
    // On a tall screen the single tile is centred in the upper half, above the text.
    const tall = Math.min(1, Math.max(0, (1 - c.aspect) * 2.4)) * S.hero
    const side = S.px * (1 - tall)
    c.position.set(side + this.sway.x, S.py + open * 13 + this.sway.y, S.pz + open * 9)
    c.up.copy(UP)
    c.lookAt(S.tx * (1 - tall), S.ty - open * 5, S.tz + open * 8)
    if (S.roll) c.rotateZ(S.roll)
    const fov = this.fovFor(S.fov)
    if (Math.abs(c.fov - fov) > 0.001 || c.aspect !== this.aspect || tall !== this.tall) {
      c.fov = fov
      this.tall = tall
      if (tall) c.setViewOffset(1000 * c.aspect, 1000, 0, 150 * tall, 1000 * c.aspect, 1000)
      else c.clearViewOffset()
      this.aspect = c.aspect
      c.updateProjectionMatrix()
    }
    c.updateMatrixWorld()

    // Pointer pressure on the floor.
    this.ray.setFromCamera(this.pointer, c)
    this.floor.constant = 0
    const hit = S.cursor > 0.01 && S.bend === 0 ? this.ray.ray.intersectPlane(this.floor, this.at) : null
    const cur = u.uCursor.value
    if (hit && hit.length() < 80) {
      const j = 1 - Math.exp(-dt * 10)
      if (cur.x > 900) { cur.x = hit.x; cur.y = hit.z }
      cur.x += (hit.x - cur.x) * j
      cur.y += (hit.z - cur.y) * j
    }
    cur.z += (((hit && this.pointerOn ? S.cursor : 0) as number) - cur.z) * (1 - Math.exp(-dt * 6))

    // The tile that leaves the floor.
    const H = this.hero, g = H.group, home = H.home
    g.visible = S.hero > 0.001
    u.uHero.value = g.visible ? 1 : 0
    if (g.visible) {
      const e = S.hero
      g.position.set(home.x + (S.hx - home.x) * e, S.hy * e, -home.y + (S.hz + home.y) * e)
      g.rotation.set(S.rx * e, home.rot + (S.ry - home.rot) * e + (this.o.still ? 0 : Math.sin(time * 0.4) * 0.05 * e), S.rz * e)
      g.scale.setScalar(1 + (S.hs * (1 - tall * 0.34) - 1) * e)
      H.explode(S.explode, this.o.still ? 0 : time)
      H.uniforms.uFire.value = S.fire
      H.uniforms.uHeat.value = S.heat
    }
    this.onHeat(S.fire, S.heat)

    // Air and light.
    this.airNow.lerp(this.air, 1 - Math.exp(-dt * 3.5))
    this.bg.setRGB(S.r, S.g, S.b, SRGBColorSpace).lerp(this.airNow, S.air)
    const dark = this.bg.r * 0.21 + this.bg.g * 0.72 + this.bg.b * 0.07 < 0.19
    if (dark !== this.dark) this.onTone((this.dark = dark))
    const fog = this.scene.fog as Fog
    fog.color.copy(this.bg)
    fog.near = S.fogN
    fog.far = S.fogF
    this.scene.environmentIntensity = S.env
    this.key.intensity = S.key
    this.hemi.intensity = S.fill
    const span = Math.min(46, Math.max(9, Math.hypot(S.px - S.tx, S.py - S.ty, S.pz - S.tz) * 0.9))
    this.key.target.position.set(S.tx, S.hero > 0.5 ? S.hy : 0, Math.max(S.tz, S.pz - span))
    this.key.position.copy(this.key.target.position).add(this.tmp.set(-14, 24, -13))
    const cam = this.key.shadow.camera
    if (cam.right !== span) {
      cam.left = -span; cam.right = span; cam.top = span; cam.bottom = -span; cam.near = 1; cam.far = 90
      cam.updateProjectionMatrix()
    }
    // Keep the bed below the lowest trough of the swell.
    this.grout.position.y = -0.09 - (u.uWave.value as number) * 2.6
    this.grout.visible = S.grout > 0.02 && S.drop < 0.5 && this.intro > 0.55
    this.grout.material.color.copy(this.groutColour).lerp(this.bg, 1 - S.grout)

    if (this.word) {
      this.word.visible = S.word > 0.01
      const h = this.word.scale.y
      this.word.position.y = 0.5 + h * 0.5 - (1 - this.wordRise) * h * 1.6 - (1 - S.word) * 9
      this.word.material.opacity = Math.min(1, S.word * 1.6)
    }

    this.bloom.enabled = S.bloom > 0.01
    this.bloom.strength = S.bloom
    this.finish.uniforms.uTime.value = this.o.still ? 0 : time
    this.finish.uniforms.uVig.value = S.vig
    this.draw(dt)
  }

  private draw(dt: number) {
    const r = this.renderer
    r.setRenderTarget(this.frameTarget)
    r.render(this.scene, this.camera)
    if (this.bloom.enabled) this.bloom.render(r, this.frameTarget, this.frameTarget, dt, false)
    r.setRenderTarget(null)
    this.quad.render(r)
  }
  private sway = new Vector2()
  private tmp = new Vector3()
  private aspect = 0
  private tall = 0

  /** Give up resolution before giving up smoothness. */
  private tune(ms: number) {
    // Ignore stalls and the first seconds, when shaders are still compiling.
    if (ms > 200 || (this.field.uniforms.uTime.value as number) < 4) return
    this.slow += ms
    if (++this.frames < 50) return
    const avg = this.slow / this.frames
    this.slow = this.frames = 0
    this.strikes = avg > 21 ? this.strikes + 1 : 0
    if (this.strikes > 1 && this.level < LADDER.length - 1) {
      this.strikes = 0
      this.level++
      this.resize()
    }
  }

  /** Integrated and phone graphics start lower instead of stuttering their way down. */
  private guessLevel() {
    const gl = this.renderer.getContext()
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    const name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ''
    if (/swiftshader|llvmpipe|basic render/i.test(name)) return 5
    if (/intel|mali|adreno|powervr/i.test(name)) return 3
    return this.o.small ? 1 : 0
  }
}
