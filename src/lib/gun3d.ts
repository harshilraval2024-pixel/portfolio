import {
  AdditiveBlending,
  AmbientLight,
  CanvasTexture,
  CatmullRomCurve3,
  CylinderGeometry,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Path,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Scene,
  Shape,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
  type Material,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

/* The blaster rifle as a real 3D object, built from boxes, cylinders and rings (no model file). It turns about
   the grip to follow the pointer, leaning into the screen the further away the aim is, rocks gently as it idles,
   kicks back when fired, and its core and barrel arc glow. Everything is drawn in one transparent canvas. */

export type Gun3D = {
  /** Turn towards a point on the screen. `snap` skips the easing so a shot leaves exactly where it is aimed. */
  aim: (x: number, y: number, snap?: boolean) => void
  /** Where the shot leaves, ejected parts come from, and the hand holds it, in screen pixels. */
  muzzle: () => { x: number; y: number }
  eject: () => { x: number; y: number }
  pivot: () => { x: number; y: number }
  recoil: (kick: number, rise: number) => void
  /** Screw a suppressor onto the muzzle: the shot then leaves from its end and the flash is almost gone. */
  setSilencer: (on: boolean) => void
  dispose: () => void
}

const CYAN = 0x66e0ff
const W = 340
const H = 212
const PPU = 17 // screen pixels per world unit at the gun
/** The gun turns about the middle of its body, so it stays centred on the screen as it follows the pointer. */
const HOLD = new Vector3(0, 0, 0)
/** How far in front of the gun the pointer is taken to be, in screen pixels. */
const DEPTH = 190
const MUZZLE = new Vector3(5.98, 1, 0)
const EJECT = new Vector3(-0.4, 1.9, 0)

/** A soft round glow, or the same with spikes through it (a muzzle burst). Drawn once, so there is no image file. */
function glowTexture(spikes: boolean) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  r.addColorStop(0, 'rgba(255,255,255,1)')
  r.addColorStop(0.16, 'rgba(255,230,170,0.92)')
  r.addColorStop(0.45, 'rgba(255,150,70,0.3)')
  r.addColorStop(1, 'rgba(255,110,40,0)')
  g.fillStyle = r
  g.fillRect(0, 0, 128, 128)
  if (spikes) {
    g.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 7; i++) {
      g.save()
      g.translate(64, 64)
      g.rotate(i * ((Math.PI * 2) / 7) + 0.3)
      const l = g.createLinearGradient(0, 0, 62, 0)
      l.addColorStop(0, 'rgba(255,240,200,0.95)')
      l.addColorStop(1, 'rgba(255,160,60,0)')
      g.fillStyle = l
      g.beginPath()
      g.moveTo(0, -3.2)
      g.lineTo(63, 0)
      g.lineTo(0, 3.2)
      g.fill()
      g.restore()
    }
  }
  return new CanvasTexture(c)
}

/** Painted white metal: a speckled, scratched surface drawn once on a canvas, so there is no image file. */
function wornTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const g = c.getContext('2d')!
  g.fillStyle = '#e6e8e8'
  g.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 2800; i++) {
    g.fillStyle = `rgba(${40 + Math.random() * 40},${40 + Math.random() * 30},36,${0.1 + Math.random() * 0.35})`
    const r = Math.random() * 1.8 + 0.3
    g.beginPath()
    g.arc(Math.random() * 512, Math.random() * 512, r, 0, Math.PI * 2)
    g.fill()
  }
  g.lineWidth = 0.7
  for (let i = 0; i < 170; i++) {
    g.strokeStyle = `rgba(60,55,50,${0.12 + Math.random() * 0.25})`
    const x = Math.random() * 512
    const y = Math.random() * 512
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x + (Math.random() - 0.5) * 46, y + (Math.random() - 0.5) * 14)
    g.stroke()
  }
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return t
}

export function createGun3D(host: HTMLElement): Gun3D | null {
  let renderer: WebGLRenderer
  try {
    renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' })
  } catch {
    return null
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2) * 1.5)
  renderer.setSize(W, H)
  renderer.outputColorSpace = SRGBColorSpace
  const canvas = renderer.domElement
  canvas.style.cssText = 'display:block;width:100%;height:100%'
  host.appendChild(canvas)

  const scene = new Scene()
  const pmrem = new PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.add(new AmbientLight(0xffffff, 0.3))
  const key = new DirectionalLight(0xfff4e8, 1.6)
  key.position.set(3, 5, 6)
  scene.add(key)
  const rim = new DirectionalLight(0xa8e8ff, 1.3)
  rim.position.set(-5, 1, -3)
  scene.add(rim)

  const fov = 30
  const camera = new PerspectiveCamera(fov, W / H, 0.1, 100)
  const dist = H / (2 * PPU * Math.tan((fov * Math.PI) / 360))
  camera.position.set(0, 0, dist)
  camera.lookAt(0, 0, 0)

  const owned: { geo: BufferGeometry; mat: Material }[] = []
  const tex = wornTexture()
  const shell = new MeshPhysicalMaterial({ color: 0xc4c8ca, map: tex, metalness: 0.35, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.4, bumpMap: tex, bumpScale: 0.6 })
  const dark = new MeshStandardMaterial({ color: 0x15181b, metalness: 0.65, roughness: 0.42 })
  const gunmetal = new MeshStandardMaterial({ color: 0x3a4046, metalness: 0.85, roughness: 0.35 })
  const chrome = new MeshStandardMaterial({ color: 0xdde3e8, metalness: 1, roughness: 0.16 })
  const cyan = new MeshStandardMaterial({ color: 0x2aa8c8, emissive: CYAN, emissiveIntensity: 1.5, roughness: 0.4 })
  const amber = new MeshStandardMaterial({ color: 0xffb020, emissive: 0xff9a00, emissiveIntensity: 0.25, roughness: 0.5 })
  const red = new MeshStandardMaterial({ color: 0xff3b2e, emissive: 0xff2210, emissiveIntensity: 0.9, roughness: 0.5 })
  const copper = new MeshStandardMaterial({ color: 0xd98255, metalness: 0.9, roughness: 0.3 })
  const green = new MeshStandardMaterial({ color: 0x6dffb0, emissive: 0x3dff9a, emissiveIntensity: 1.4, roughness: 0.5 })
  const glass = new MeshPhysicalMaterial({ color: 0xaed4e4, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.16, clearcoat: 1, depthWrite: false })
  owned.push(...[tex, shell, dark, gunmetal, chrome, cyan, amber, red, copper, green, glass].map((mat) => ({ geo: null as unknown as BufferGeometry, mat: mat as unknown as Material })))

  /** The rifle is built facing +X with its middle at the origin, so turning it about the origin is turning it in the hand. */
  const gun = new Group()
  const part = (geo: BufferGeometry, mat: Material, x: number, y: number, z = 0, parent: Group = gun) => {
    const m = new Mesh(geo, mat)
    m.position.set(x, y, z)
    parent.add(m)
    owned.push({ geo, mat })
    return m
  }
  const box = (w: number, h: number, d: number, r = 0.04) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001))
  /** A straight bar between two points in the side view, for the stock frame and the glowing strips. */
  const bar = (x1: number, y1: number, x2: number, y2: number, t: number, d: number, mat: Material, z = 0, r = 0.06) => {
    const m = part(box(Math.hypot(x2 - x1, y2 - y1), t, d, r), mat, (x1 + x2) / 2, (y1 + y2) / 2, z)
    m.rotation.z = Math.atan2(y2 - y1, x2 - x1)
    return m
  }
  /** Something fixed to both flanks of the rifle. */
  const both = (make: (z: number) => void) => {
    make(1)
    make(-1)
  }

  /** A flat shape seen from the side, pushed out to a thickness and bevelled, for the curved parts of the frame. */
  const slab = (outer: [number, number][], depth: number, holes: [number, number][][] = [], bevel = 0.05) => {
    const sh = new Shape()
    outer.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)))
    for (const h of holes) {
      const hp = new Path()
      h.forEach(([x, y], i) => (i ? hp.lineTo(x, y) : hp.moveTo(x, y)))
      sh.holes.push(hp)
    }
    const g = new ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 8 })
    g.translate(0, 0, -depth / 2)
    return g
  }

  // the dark core, and white plates on each side with a window cut for the turbine
  part(box(8.2, 1.6, 0.5, 0.05), dark, 1.6, 1.1)
  both((s) => {
    part(box(8.2, 0.45, 0.2, 0.07), shell, 1.6, 1.675, s * 0.36)
    part(box(8.2, 0.22, 0.2, 0.05), shell, 1.6, 0.41, s * 0.36)
    part(box(2.4, 1.0, 0.2, 0.07), shell, -1.3, 0.95, s * 0.36)
    part(box(1.1, 1.0, 0.2, 0.07), shell, 5.15, 0.95, s * 0.36)
    part(box(4.52, 0.96, 0.03, 0.01), glass, 2.25, 0.96, s * 0.48)
  })
  // upper rail with teeth, rear and front sights
  part(box(7.2, 0.2, 0.5, 0.04), dark, 1.9, 2.0)
  for (let i = 0; i < 34; i++) part(box(0.08, 0.12, 0.52, 0.01), dark, -1.55 + i * 0.205, 2.14)
  part(box(0.85, 0.42, 0.42, 0.05), dark, -1.3, 2.25)
  for (const x of [-1.55, -1.05]) part(box(0.1, 0.34, 0.4, 0.02), gunmetal, x, 2.55)
  part(box(0.6, 0.08, 0.44, 0.02), gunmetal, -1.3, 2.45)
  part(box(0.5, 0.4, 0.3, 0.05), dark, 5.2, 2.2)
  part(box(0.08, 0.3, 0.1, 0.02), gunmetal, 5.2, 2.5)
  for (const z of [0.2, -0.2]) part(box(0.4, 0.2, 0.06, 0.02), gunmetal, 5.2, 2.28, z)
  part(box(1.5, 0.42, 0.74, 0.08), shell, -1.4, 1.9)
  // heat vents slanting across the top of the receiver, and the glowing block beside them
  for (let i = 0; i < 4; i++) {
    const v = part(box(0.09, 0.5, 0.54, 0.01), dark, -0.85 + i * 0.3, 1.66)
    v.rotation.z = -0.6
  }
  both((s) => {
    part(box(0.55, 0.36, 0.025, 0.02), cyan, -1.3, 1.62, s * 0.475)
    for (let i = 0; i < 6; i++) part(box(0.09, 0.05, 0.54, 0.01), dark, 3.9 + i * 0.13, 1.93)
  })

  // the turbine: a chrome cone, ribbed drum and fins turning inside the window, with a shaft running forward
  const coil = new Group()
  coil.position.set(0, 0.95, 0)
  gun.add(coil)
  const along = (geo: BufferGeometry, mat: Material, x: number) => {
    const m = part(geo, mat, x, 0, 0, coil)
    m.rotation.z = Math.PI / 2
    return m
  }
  along(new CylinderGeometry(0.05, 0.43, 0.55, 32), chrome, 0.28)
  for (let i = 0; i < 11; i++) along(new CylinderGeometry(0.44, 0.44, 0.11, 28), chrome, 0.72 + i * 0.2)
  along(new CylinderGeometry(0.3, 0.3, 2.3, 20), gunmetal, 1.7)
  for (let i = 0; i < 5; i++) {
    const fin = part(box(2.3, 0.035, 0.14, 0.01), chrome, 1.7, 0, 0, coil)
    fin.position.y = Math.sin((i / 5) * Math.PI * 2) * 0.45
    fin.position.z = Math.cos((i / 5) * Math.PI * 2) * 0.45
    fin.rotation.x = (i / 5) * Math.PI * 2
  }
  along(new CylinderGeometry(0.09, 0.09, 2.3, 16), gunmetal, 3.45)
  along(new CylinderGeometry(0.14, 0.14, 0.16, 16), chrome, 2.9)

  // the glowing strips that run along both flanks, and the lamps on the stock
  const path: [number, number][] = [[-1.55, 0.98], [-0.5, 0.82], [0.05, 0.25], [0.2, 0.0], [3.0, 0.0], [3.6, 0.68], [5.05, 0.68]]
  both((s) => {
    for (let i = 0; i < path.length - 1; i++) {
      bar(path[i][0], path[i][1], path[i + 1][0], path[i + 1][1], 0.17, 0.02, dark, s * 0.468, 0.05)
      bar(path[i][0], path[i][1], path[i + 1][0], path[i + 1][1], 0.085, 0.02, cyan, s * 0.478, 0.03)
    }
    bar(-4.5, 1.42, -3.2, 1.42, 0.11, 0.02, cyan, s * 0.42, 0.03)
    bar(-4.7, 0.64, -3.6, 0.64, 0.07, 0.02, cyan, s * 0.42, 0.02)
    // a raised rim around the turbine window, and a second rim step on the end caps
    for (const y of [1.5, 0.46]) part(box(4.8, 0.075, 0.07, 0.02), shell, 2.25, y, s * 0.47)
    for (const x of [-0.12, 4.62]) part(box(0.075, 1.1, 0.07, 0.02), shell, x, 0.98, s * 0.47)
    part(box(2.2, 0.7, 0.05, 0.05), shell, -1.3, 0.95, s * 0.48)
    part(box(0.8, 0.7, 0.05, 0.05), shell, 5.15, 0.95, s * 0.48)
    // the slats high on the right, the curved slots on the stock top and the small lights beside the knob
    for (let i = 0; i < 4; i++) part(box(0.95, 0.03, 0.02, 0.005), dark, 4.35, 1.6 + i * 0.07, s * 0.462)
    for (let i = 0; i < 3; i++) {
      const sl = part(box(0.6, 0.04, 0.02, 0.01), dark, -3.2 + i * 0.1, 1.48 - i * 0.07, s * 0.405)
      sl.rotation.z = 0.25
    }
    part(box(0.14, 0.14, 0.02, 0.01), cyan, -2.75, 0.95, s * 0.47)
    part(box(0.06, 0.14, 0.02, 0.01), cyan, -2.5, 0.95, s * 0.47)
    for (let i = 0; i < 4; i++) part(box(0.07, 0.05, 0.02, 0.005), amber, -4.62 + i * 0.1, 0.78, s * 0.41)
  })
  // the lower receiver, with a recessed slot lit in cyan, and the ribbed black handguard
  part(box(3.6, 1.2, 0.72, 0.1), shell, 1.2, -0.2)
  part(box(1.4, 0.2, 0.74, 0.04), dark, 1.25, -0.45)
  both((s) => bar(0.6, -0.45, 1.9, -0.45, 0.04, 0.02, cyan, s * 0.375, 0.01))
  part(slab([[2.95, 0.42], [5.7, 0.42], [5.7, -0.5], [4.7, -0.5], [4.3, -0.98], [3.0, -0.98], [2.95, -0.4]], 0.62, [], 0.07), dark, 0, 0)
  for (let i = 0; i < 7; i++) {
    const r = part(box(0.1, 0.5, 0.8, 0.02), gunmetal, 3.4 + i * 0.22, -0.74)
    r.rotation.z = -0.45
  }
  for (let i = 0; i < 6; i++) part(box(0.09, 0.26, 0.8, 0.02), gunmetal, 4.9 + i * 0.15, -0.22)
  part(box(1.4, 0.07, 0.8, 0.02), copper, 4.0, -0.98)
  part(box(0.9, 0.07, 0.5, 0.02), gunmetal, 4.75, 0.5)
  // muzzle end: layered caps, a bore and a ring
  part(box(0.3, 1.7, 0.72, 0.05), dark, 5.85, 1.05)
  part(box(0.14, 1.45, 0.62, 0.04), gunmetal, 6.0, 1.05)
  part(box(0.1, 0.56, 0.5, 0.04), dark, 6.1, 1.0)
  const bore = part(new CylinderGeometry(0.15, 0.15, 0.1, 20), dark, 6.14, 1.0)
  bore.rotation.z = Math.PI / 2
  const ring = part(new TorusGeometry(0.21, 0.035, 8, 24), chrome, 6.1, 1.0)
  ring.rotation.y = Math.PI / 2
  part(box(0.08, 0.9, 0.78, 0.02), copper, 5.69, 1.05)

  // the stock: a butt plate, a block on top, and one swept frame with a cut-out, the grip falling away from the receiver
  part(box(0.5, 2.6, 0.82, 0.06), dark, -5.72, 0.4)
  for (let i = 0; i < 6; i++) part(box(0.08, 0.1, 0.84, 0.01), gunmetal, -5.74, -0.55 + i * 0.32)
  part(box(3.2, 1.2, 0.8, 0.12), shell, -3.95, 1.1)
  part(
    slab(
      [[-5.4, 0.62], [-2.05, 0.62], [-2.18, -0.35], [-2.0, -1.4], [-2.2, -2.3], [-3.5, -2.3], [-5.45, -1.15]],
      0.56,
      [[[-4.7, 0.3], [-4.7, -0.95], [-3.5, -1.5], [-2.75, 0.3]]],
      0.07,
    ),
    shell,
    0,
    0,
  )
  const cap = part(box(1.3, 0.3, 0.6, 0.06), dark, -2.9, -2.3)
  cap.rotation.z = -0.1
  part(box(0.9, 0.06, 0.62, 0.02), gunmetal, -2.85, -2.12)
  // finger grooves and a grip panel
  for (let i = 0; i < 3; i++) {
    const gr = part(new CylinderGeometry(0.09, 0.09, 0.6, 12), dark, -2.02 - i * 0.02, -0.55 - i * 0.4)
    gr.rotation.x = Math.PI / 2
  }
  for (let i = 0; i < 6; i++) {
    const g2 = part(box(0.34, 0.035, 0.6, 0.01), dark, -2.9 + i * -0.1, 0.0 - i * 0.28)
    g2.rotation.z = -0.35
  }
  part(box(0.4, 0.12, 0.64, 0.02), gunmetal, -4.1, 0.55)
  // trigger guard and trigger
  const guard = part(new TorusGeometry(0.4, 0.06, 8, 28, Math.PI), gunmetal, -1.05, 0.34)
  guard.rotation.z = Math.PI
  guard.scale.y = 0.9
  part(box(0.12, 0.42, 0.22, 0.03), gunmetal, -1.45, 0.13)
  part(box(0.12, 0.42, 0.22, 0.03), gunmetal, -0.65, 0.13)
  const trig = part(box(0.08, 0.36, 0.12, 0.02), dark, -1.02, 0.18)
  trig.rotation.z = 0.25

  // knobs, bolts and the small panels that make it read as a machined object
  both((s) => {
    for (const [x, y] of [[-5.05, 0.95], [-1.9, 0.95]]) {
      const knob = part(new CylinderGeometry(0.34, 0.34, 0.14, 28), chrome, x, y, s * 0.46)
      knob.rotation.x = Math.PI / 2
      const lamp = part(new TorusGeometry(0.22, 0.03, 8, 24), cyan, x, y, s * 0.54)
      lamp.rotation.x = 0
    }
    for (const [x, y] of [[-5.1, -0.55], [-0.35, -0.55]]) {
      const bolt = part(new CylinderGeometry(0.2, 0.2, 0.12, 24), gunmetal, x, y, s * 0.38)
      bolt.rotation.x = Math.PI / 2
      const slot = part(box(0.22, 0.04, 0.02, 0.005), dark, x, y, s * 0.45)
      slot.rotation.z = 0.5
    }
    for (const x of [-2.1, 0.1, 2.1, 4.1, 5.3]) {
      const screw = part(new CylinderGeometry(0.05, 0.05, 0.04, 12), gunmetal, x, 1.74, s * 0.47)
      screw.rotation.x = Math.PI / 2
    }
    part(box(0.5, 0.36, 0.02, 0.02), dark, 5.3, 1.15, s * 0.475)
    part(box(0.3, 0.06, 0.025, 0.005), red, 5.3, 1.05, s * 0.49)
    part(box(0.4, 0.26, 0.02, 0.02), amber, -0.2, 0.09, s * 0.37)
    for (let i = 0; i < 3; i++) part(box(0.09, 0.07, 0.025, 0.005), red, 4.1 + i * 0.2, 0.7, s * 0.49)
  })

  // panel seams, so the plates read as separate pieces bolted together
  both((s) => {
    for (const y of [1.45, 0.5]) part(box(8.2, 0.022, 0.02, 0.005), dark, 1.6, y, s * 0.465)
    for (const x of [-0.1, 4.6, -2.5]) part(box(0.022, 1.0, 0.02, 0.005), dark, x, 0.95, s * 0.465)
    for (const x of [-0.6, 3.0]) part(box(0.022, 1.2, 0.02, 0.005), dark, x, -0.2, s * 0.365)
    part(box(0.022, 1.2, 0.02, 0.005), dark, -2.4, 1.1, s * 0.405)
    part(box(3.2, 0.022, 0.02, 0.005), dark, -3.95, 0.82, s * 0.405)
    // the power gauge on the stock and the status lamps beside the window
    for (let i = 0; i < 6; i++) part(box(0.12, 0.22, 0.02, 0.01), i < 5 ? cyan : dark, -4.65 + i * 0.19, 1.28, s * 0.41)
    part(new CylinderGeometry(0.04, 0.04, 0.03, 12), green, -0.7, 1.22, s * 0.47).rotation.x = Math.PI / 2
    part(new CylinderGeometry(0.04, 0.04, 0.03, 12), amber, -0.52, 1.22, s * 0.47).rotation.x = Math.PI / 2
    part(new CylinderGeometry(0.04, 0.04, 0.03, 12), red, -0.34, 1.22, s * 0.47).rotation.x = Math.PI / 2
  })
  // copper trim, picking up the site colour, and a rubber cheek rest on the stock
  part(box(7.2, 0.05, 0.52, 0.01), copper, 1.9, 1.9)
  part(box(3.6, 0.05, 0.74, 0.01), copper, 1.2, -0.8)
  part(box(0.06, 0.95, 0.8, 0.01), copper, 5.74, -0.02)
  part(box(1.6, 0.3, 0.62, 0.08), dark, -3.9, 1.85)
  // a feed hose arching from the stock to the receiver
  for (const z of [0.42, -0.42]) {
    const curve = new CatmullRomCurve3([new Vector3(-4.3, 1.72, z), new Vector3(-3.6, 2.2, z * 1.05), new Vector3(-2.9, 2.25, z * 1.05), new Vector3(-2.35, 1.86, z)])
    part(new TubeGeometry(curve, 28, 0.055, 8), dark, 0, 0)
  }

  // printed markings: hazard patch, labels, a barcode and a warning sign, drawn on canvases
  const decal = (w: number, h: number, x: number, y: number, z: number, draw: (g: CanvasRenderingContext2D, cw: number, ch: number) => void) => {
    const cw = Math.round(w * 300)
    const ch = Math.round(h * 300)
    const c = document.createElement('canvas')
    c.width = cw
    c.height = ch
    const g = c.getContext('2d')!
    draw(g, cw, ch)
    const t = new CanvasTexture(c)
    t.colorSpace = SRGBColorSpace
    t.anisotropy = 4
    const mat = new MeshStandardMaterial({ map: t, transparent: true, roughness: 0.6, metalness: 0.1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
    const geo = new PlaneGeometry(w, h)
    const m = new Mesh(geo, mat)
    m.position.set(x, y, z)
    if (z < 0) m.rotation.y = Math.PI
    gun.add(m)
    owned.push({ geo, mat }, { geo: null as unknown as BufferGeometry, mat: t as unknown as Material })
  }
  const text = (str: string, colour: string, bold = true) => (g: CanvasRenderingContext2D, cw: number, ch: number) => {
    g.fillStyle = colour
    g.font = `${bold ? 'bold ' : ''}${Math.round(ch * 0.7)}px "JetBrains Mono", monospace`
    g.textBaseline = 'middle'
    g.textAlign = 'center'
    g.fillText(str, cw / 2, ch / 2 + 1)
  }
  both((s) => {
    decal(0.44, 0.3, -0.2, 0.09, s * 0.376, (g, cw, ch) => {
      g.fillStyle = '#f2b21a'
      g.fillRect(0, 0, cw, ch)
      g.fillStyle = '#16181a'
      for (let i = -ch; i < cw; i += 26) {
        g.beginPath()
        g.moveTo(i, ch)
        g.lineTo(i + 13, ch)
        g.lineTo(i + 13 + ch, 0)
        g.lineTo(i + ch, 0)
        g.fill()
      }
      g.fillStyle = '#16181a'
      g.fillRect(cw * 0.15, ch * 0.3, cw * 0.7, ch * 0.4)
      g.fillStyle = '#f2b21a'
      g.font = `bold ${Math.round(ch * 0.3)}px monospace`
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText('CAUTION', cw / 2, ch / 2 + 1)
    })
    decal(1.9, 0.2, 2.7, 1.68, s * 0.462, text('ARC-7  PULSE  RIFLE  /  MK II', '#3a4046'))
    decal(1.0, 0.16, 5.05, 0.64, s * 0.462, text('DIVISION 16', '#3a4046'))
    decal(1.5, 0.2, -3.95, 1.02, s * 0.406, text('SERIAL 0417-AR', '#566069', false))
    decal(0.5, 0.36, 5.3, 1.15, s * 0.487, (g, cw, ch) => {
      g.fillStyle = '#ff3b2e'
      g.beginPath()
      g.moveTo(cw / 2, ch * 0.1)
      g.lineTo(cw * 0.88, ch * 0.9)
      g.lineTo(cw * 0.12, ch * 0.9)
      g.closePath()
      g.fill()
      g.fillStyle = '#16181a'
      g.font = `bold ${Math.round(ch * 0.55)}px monospace`
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText('!', cw / 2, ch * 0.62)
    })
    decal(1.0, 0.22, 2.4, -0.18, s * 0.366, (g, cw, ch) => {
      g.fillStyle = '#16181a'
      for (let x = 4; x < cw - 4; ) {
        const w = 1 + Math.floor(Math.random() * 4)
        g.fillRect(x, 4, w, ch - 8)
        x += w + 1 + Math.floor(Math.random() * 4)
      }
    })
  })

  // the suppressor: a long dark tube with baffle rings and a copper band, hidden until it is switched on
  const sup = new Group()
  sup.visible = false
  gun.add(sup)
  const tube = part(new CylinderGeometry(0.26, 0.26, 1.9, 28), dark, 7.1, 1.0, 0, sup)
  tube.rotation.z = Math.PI / 2
  for (let i = 0; i < 6; i++) {
    const r = part(new CylinderGeometry(0.285, 0.285, 0.07, 28), gunmetal, 6.4 + i * 0.28, 1.0, 0, sup)
    r.rotation.z = Math.PI / 2
  }
  const band = part(new CylinderGeometry(0.29, 0.29, 0.09, 28), copper, 6.2, 1.0, 0, sup)
  band.rotation.z = Math.PI / 2
  const tip = part(new CylinderGeometry(0.21, 0.21, 0.12, 24), gunmetal, 8.08, 1.0, 0, sup)
  tip.rotation.z = Math.PI / 2
  const hole = part(new CylinderGeometry(0.1, 0.1, 0.14, 16), dark, 8.1, 1.0, 0, sup)
  hole.rotation.z = Math.PI / 2
  const muzzlePt = MUZZLE.clone()
  let fx = 1 // how strong the flash is: almost none with the suppressor on

  const cyanLight = new PointLight(CYAN, 1.2, 7, 1.6)
  cyanLight.position.set(1.8, 0.9, 1.1)
  gun.add(cyanLight)

  // the muzzle flash: a soft bloom and a burst that always face the camera, and a light that rises with them
  const bloomTex = glowTexture(false)
  const burstTex = glowTexture(true)
  const bloom = new Sprite(new SpriteMaterial({ map: bloomTex, blending: AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }))
  const burst = new Sprite(new SpriteMaterial({ map: burstTex, blending: AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }))
  bloom.position.copy(MUZZLE).add(new Vector3(0.35, 0, 0))
  burst.position.copy(MUZZLE).add(new Vector3(0.45, 0, 0))
  gun.add(bloom, burst)
  const flashLight = new PointLight(0xffb36b, 0, 9, 1.4)
  flashLight.position.copy(MUZZLE).add(new Vector3(0.5, 0, 0))
  gun.add(flashLight)

  // aimGroup turns about the grip; kick moves it along its own barrel
  const aimGroup = new Group()
  // upright always: first the gun lifts its muzzle, then the whole thing turns about the vertical axis
  aimGroup.rotation.order = 'YZX'
  gun.position.copy(HOLD).negate()
  aimGroup.add(gun)
  scene.add(aimGroup)

  let tyaw = 0 // where the gun should face and lift to, and where it is now
  let tpitch = 0
  let yaw = 0
  let pitch = 0
  let kick = 0
  let rise = 0
  // the recoil is a damped spring, so the gun slams back and settles with no hard stop
  let pushed = 0
  let pv = 0
  // the light of a shot: `energy` jumps with each shot, `flash` follows it smoothly, `warm` builds up and fades slowly
  let energy = 0
  let flash = 0
  let warm = 0
  let spin = 0
  let rect = canvas.getBoundingClientRect()
  const v = new Vector3()
  const toScreen = (p: Vector3) => {
    aimGroup.updateMatrixWorld(true)
    v.copy(p)
    gun.localToWorld(v)
    v.project(camera)
    return { x: rect.left + ((v.x + 1) / 2) * rect.width, y: rect.top + ((1 - v.y) / 2) * rect.height }
  }
  const pivotAt = () => {
    aimGroup.updateMatrixWorld(true)
    v.set(0, 0, 0)
    aimGroup.localToWorld(v)
    v.project(camera)
    return { x: rect.left + ((v.x + 1) / 2) * rect.width, y: rect.top + ((1 - v.y) / 2) * rect.height }
  }
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

  const apply = (t: number) => {
    // the kick runs back along the barrel and the muzzle climbs; a slow sway keeps it alive
    gun.position.set(-HOLD.x - pushed * kick * 0.03, -HOLD.y, 0)
    aimGroup.rotation.y = yaw + Math.sin(t * 1.1) * 0.008
    aimGroup.rotation.z = pitch + rise * pushed * 0.02
  }

  let last = performance.now()
  let raf = 0
  const frame = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.05)
    last = now
    // ease towards the wanted pose, never faster than a steady turn, so quick pointer moves read as smooth swings
    const e = 1 - Math.exp(-11 * dt)
    const cap = 9 * dt
    yaw += clamp((tyaw - yaw) * e, -cap, cap)
    pitch += clamp((tpitch - pitch) * e, -cap, cap)
    pv += (-240 * pushed - 20 * pv) * dt
    pushed = clamp(pushed + pv * dt, -0.25, 1.4)
    energy *= Math.exp(-7.5 * dt)
    flash += (energy - flash) * (1 - Math.exp(-(energy > flash ? 38 : 11) * dt))
    warm = Math.min(1, warm + energy * dt * 4.5) * Math.exp(-1.6 * dt)
    bloom.material.opacity = flash * 0.85 * fx
    burst.material.opacity = flash * fx
    bloom.scale.setScalar(2.6 + flash * 2.2)
    burst.scale.setScalar(1.5 + flash * 1.5)
    flashLight.intensity = flash * 16 * fx
    // at rest the cyan lines hum softly; a shot floods them, the turbine spins up and the heat lingers
    cyan.emissiveIntensity = 1.5 + Math.sin(now / 900) * 0.15 + warm * 2.2 + flash * 2
    cyanLight.intensity = 1.2 + warm * 4 + flash * 5
    spin += dt * (1.4 + warm * 16 + flash * 9)
    coil.rotation.x = spin
    apply(now / 1000)
    renderer.render(scene, camera)
    raf = requestAnimationFrame(frame)
  }
  raf = requestAnimationFrame(frame)
  const onResize = () => (rect = canvas.getBoundingClientRect())
  addEventListener('resize', onResize)
  addEventListener('scroll', onResize, { passive: true })

  return {
    aim(x, yPx, snap) {
      rect = canvas.getBoundingClientRect()
      const p = pivotAt()
      const dx = x - p.x
      const up = -(yPx - p.y)
      // The pointer is treated as a point a fixed distance in front of the gun, and the gun turns to face it. Facing a
      // point in 3D puts the barrel on exactly the line to the pointer on the screen, and because the angles are continuous
      // there is no jump anywhere: far to the right it is side-on facing right, straight above it is seen from behind,
      // far to the left it is side-on facing left, and it swings smoothly between.
      tyaw = Math.atan2(DEPTH, dx)
      tpitch = clamp(Math.atan2(up, Math.hypot(dx, DEPTH)), -0.5, 1.2)
      if (snap) {
        yaw = tyaw
        pitch = tpitch
      }
      apply(performance.now() / 1000)
    },
    muzzle() {
      apply(performance.now() / 1000)
      return toScreen(muzzlePt)
    },
    eject() {
      apply(performance.now() / 1000)
      return toScreen(EJECT)
    },
    pivot() {
      return pivotAt()
    },
    recoil(k, r) {
      kick = k
      rise = r
      pv += 26
      energy = fx < 1 ? 0.3 : 1
      bloom.material.rotation = burst.material.rotation = Math.random() * Math.PI * 2
    },
    setSilencer(on) {
      sup.visible = on
      fx = on ? 0.06 : 1
      muzzlePt.x = on ? 8.2 : MUZZLE.x
      const dx = on ? 2.2 : 0
      bloom.position.x = MUZZLE.x + 0.35 + dx
      burst.position.x = MUZZLE.x + 0.45 + dx
      flashLight.position.x = MUZZLE.x + 0.5 + dx
    },
    dispose() {
      cancelAnimationFrame(raf)
      removeEventListener('resize', onResize)
      removeEventListener('scroll', onResize)
      for (const o of owned) {
        o.geo?.dispose()
        o.mat.dispose()
      }
      pmrem.dispose()
      renderer.dispose()
      canvas.remove()
    },
  }
}
