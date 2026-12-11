/**
 * The hero sculpture: one closed band on a knot-shaped path, brushed silver on one face and
 * burnt orange on the other. Raw WebGL, so it costs a few KB instead of a 3D library.
 */
type Vec = [number, number, number]

const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const mul = (a: Vec, s: number): Vec => [a[0] * s, a[1] * s, a[2] * s]
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const norm = (a: Vec): Vec => mul(a, 1 / (Math.hypot(...a) || 1))

const path = (t: number): Vec => {
  const r = 1 + 0.42 * Math.cos(3 * t)
  return [r * Math.cos(2 * t), r * Math.sin(2 * t) * 1.04, 0.58 * Math.sin(3 * t)]
}

function point(u: number, v: number): Vec {
  const t = u * Math.PI * 2
  const along = norm(sub(path(t + 0.001), path(t - 0.001)))
  const n = norm(cross(along, [0, 0, 1]))
  const b = norm(cross(along, n))
  const twist = t * 3 + 0.6
  const x = add(mul(n, Math.cos(twist)), mul(b, Math.sin(twist)))
  const y = cross(along, x)
  const a = v * Math.PI * 2
  const width = 0.25 + 0.07 * Math.sin(t * 2 + 1)
  const px = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.35 * width
  const py = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.8 * 0.032
  return add(path(t), add(mul(x, px), mul(y, py)))
}

const VERTEX = `
attribute vec3 p, n; attribute float s; uniform vec3 pose; varying vec3 N, P; varying float S;
mat3 rx(float a){return mat3(1,0,0, 0,cos(a),sin(a), 0,-sin(a),cos(a));}
mat3 ry(float a){return mat3(cos(a),0,-sin(a), 0,1,0, sin(a),0,cos(a));}
mat3 rz(float a){return mat3(cos(a),sin(a),0, -sin(a),cos(a),0, 0,0,1);}
void main(){
  mat3 R = rx(pose.x) * ry(pose.y) * rz(pose.z); P = R * p; N = R * n; S = s;
  float f = 4.6 / (4.6 - P.z); gl_Position = vec4(P.xy * f * .527, -P.z * .2, 1.);
}`

const FRAGMENT = `
precision highp float; varying vec3 N, P; varying float S;
float strip(vec3 r, vec3 d, float sharp){ return pow(max(dot(r, normalize(d)), 0.), sharp); }
vec3 env(vec3 r){
  vec3 c = mix(vec3(.035,.04,.045), vec3(.30,.32,.35), smoothstep(-.5, .9, r.y));
  c += vec3(1.,.97,.93) * strip(r, vec3(-.55,.65,.5), 26.) * 1.5;
  c += vec3(.82,.87,.95) * strip(r, vec3(.7,.2,.65), 60.) * 1.1;
  c += vec3(.85,.45,.25) * strip(r, vec3(.65,-.65,.35), 7.) * .85;
  c += vec3(.9) * smoothstep(.06, 0., abs(r.y - .18)) * smoothstep(-.2, .7, -r.x) * .55;
  return c;
}
void main(){
  vec3 n = normalize(N), v = normalize(vec3(0,0,4.6) - P); if (dot(n, v) < 0.) n = -n;
  float face = smoothstep(.485, .515, S) * (1. - smoothstep(.985, 1., S));
  vec3 base = mix(vec3(.80,.82,.84), vec3(.85,.45,.27), face);
  float brush = 1. + .035 * sin(S * 900.) + .02 * sin(S * 2300.);
  float fresnel = pow(1. - max(dot(n, v), 0.), 4.);
  vec3 col = env(reflect(-v, n)) * base * brush * 1.25
    + base * max(dot(n, normalize(vec3(-.4,.7,.6))), 0.) * .16 * (1. + face * 1.6)
    + vec3(fresnel) * .28;
  col *= mix(.45, 1., smoothstep(-1.3, .5, P.z));
  col = col / (1. + col * .22) * 1.12;
  gl_FragColor = vec4(pow(col, vec3(.95)), 1.);
}`

export interface RibbonOptions {
  /** draw one frame only (used to produce the static image) */
  still?: boolean
  /** called after the first frame is on screen */
  onReady?: () => void
  onLost?: () => void
}

/** Starts the sculpture on the canvas. Returns a cleanup function, or null if the device can't run it well. */
export function startRibbon(canvas: HTMLCanvasElement, { still, onReady, onLost }: RibbonOptions = {}) {
  const gl = canvas.getContext('webgl', {
    antialias: true,
    preserveDrawingBuffer: still,
    // no software rendering: those machines keep the static image
    failIfMajorPerformanceCaveat: !still,
    powerPreference: 'low-power',
  })
  if (!gl) return null

  const U = 420
  const V = 48
  const position: number[] = []
  const normal: number[] = []
  const side: number[] = []
  const index: number[] = []
  const e = 0.0006
  for (let i = 0; i <= U; i++)
    for (let j = 0; j <= V; j++) {
      const u = i / U
      const v = j / V
      position.push(...point(u, v))
      normal.push(...norm(cross(sub(point(u + e, v), point(u - e, v)), sub(point(u, v + e), point(u, v - e)))))
      side.push(v)
    }
  for (let i = 0; i < U; i++)
    for (let j = 0; j < V; j++) {
      const a = i * (V + 1) + j
      const b = a + V + 1
      index.push(a, b, a + 1, b, b + 1, a + 1)
    }

  const program = gl.createProgram()!
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)

  const attribute = (name: string, data: number[], size: number) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW)
    const location = gl.getAttribLocation(program, name)
    gl.enableVertexAttribArray(location)
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0)
  }
  attribute('p', position, 3)
  attribute('n', normal, 3)
  attribute('s', side, 1)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index), gl.STATIC_DRAW)
  gl.enable(gl.DEPTH_TEST)
  gl.clearColor(0, 0, 0, 0)
  const pose = gl.getUniformLocation(program, 'pose')

  let leanX = 0
  let leanY = 0
  let targetX = 0
  let targetY = 0
  let raf = 0
  let visible = true
  let elapsed = 0
  let last = 0

  const draw = () => {
    // the first frame (elapsed 0) is the same pose as the static image
    const t = elapsed / 1000
    gl.uniform3f(
      pose,
      -0.52 + Math.sin(t * 0.21) * 0.1 + leanY,
      0.46 + Math.sin(t * 0.15) * 0.16 + leanX,
      0.35 + t * 0.045,
    )
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0)
  }
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    const size = Math.round(canvas.clientWidth * dpr)
    if (size && canvas.width !== size) canvas.width = canvas.height = size
    gl.viewport(0, 0, canvas.width, canvas.height)
    draw()
  }
  const frame = (now: number) => {
    if (last) elapsed += Math.min(now - last, 50)
    last = now
    leanX += (targetX - leanX) * 0.04
    leanY += (targetY - leanY) * 0.04
    draw()
    raf = requestAnimationFrame(frame)
  }
  const play = () => {
    const run = visible && !document.hidden && !still
    if (run && !raf) raf = requestAnimationFrame(frame)
    if (!run) {
      cancelAnimationFrame(raf)
      raf = last = 0
    }
  }

  const onPointer = (event: PointerEvent) => {
    targetX = (event.clientX / window.innerWidth - 0.5) * 0.5
    targetY = (event.clientY / window.innerHeight - 0.5) * 0.35
  }
  const lost = (event: Event) => {
    event.preventDefault()
    cancelAnimationFrame(raf)
    onLost?.()
  }
  const sizes = new ResizeObserver(resize)
  const view = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    play()
  })

  resize()
  onReady?.()
  if (!still) {
    sizes.observe(canvas)
    view.observe(canvas)
    window.addEventListener('pointermove', onPointer, { passive: true })
    document.addEventListener('visibilitychange', play)
    canvas.addEventListener('webglcontextlost', lost)
    play()
  }

  return () => {
    cancelAnimationFrame(raf)
    sizes.disconnect()
    view.disconnect()
    window.removeEventListener('pointermove', onPointer)
    document.removeEventListener('visibilitychange', play)
    canvas.removeEventListener('webglcontextlost', lost)
  }
}
