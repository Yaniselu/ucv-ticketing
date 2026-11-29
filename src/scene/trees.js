// Copacii de aproape, construiți ca arborii reali (nu volume colțuroase):
//  – foioasele: trunchi cu 5 ramuri groase și coroana din zeci de mănunchiuri de frunze (plane cu
//    frunze decupate, orientate în toate direcțiile), luminate ca un volum: normalele pornesc din
//    centrul coroanei, iar mănunchiurile din interior sunt mai închise (umbra proprie);
//  – coniferele: trunchi drept și 13 etaje de ramuri cu ace, aplecate în jos, tot mai scurte spre vârf.
// Geometriile sunt la scară unitară; fiecare copac le întinde după raza coroanei măsurată pe satelit.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

function rng(seed) {
  let s = seed >>> 0
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
}

// mănunchi de frunze: crenguțe subțiri și ~90 de frunze ovale cu nervura mediană, pe fond transparent
export function leafClusterTexture() {
  const S = 512
  const c = document.createElement('canvas')
  c.width = c.height = S
  const g = c.getContext('2d')
  const r = rng(29)
  g.clearRect(0, 0, S, S)
  const twigs = []
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2 + r() * 0.5
    twigs.push([S / 2, S / 2, S / 2 + Math.cos(a) * S * 0.44, S / 2 + Math.sin(a) * S * 0.44])
  }
  g.strokeStyle = '#4a3d30'
  g.lineCap = 'round'
  for (const [x0, y0, x1, y1] of twigs) {
    g.lineWidth = 3
    g.beginPath()
    g.moveTo(x0, y0)
    g.quadraticCurveTo((x0 + x1) / 2 + (r() - 0.5) * 40, (y0 + y1) / 2 + (r() - 0.5) * 40, x1, y1)
    g.stroke()
  }
  for (let k = 0; k < 95; k++) {
    const [x0, y0, x1, y1] = twigs[Math.floor(r() * twigs.length)]
    const f = 0.15 + r() * 0.85
    const x = x0 + (x1 - x0) * f + (r() - 0.5) * 50
    const y = y0 + (y1 - y0) * f + (r() - 0.5) * 50
    if (Math.hypot(x - S / 2, y - S / 2) > S * 0.47) continue
    const len = 26 + r() * 22
    const wid = len * (0.42 + r() * 0.16)
    const ang = Math.atan2(y1 - y0, x1 - x0) + (r() - 0.5) * 2.2
    const v = 150 + r() * 95
    g.save()
    g.translate(x, y)
    g.rotate(ang)
    const gr = g.createLinearGradient(0, -wid, 0, wid)
    gr.addColorStop(0, `rgb(${v * 0.82},${v * 0.82},${v * 0.82})`)
    gr.addColorStop(0.5, `rgb(${v},${v},${v})`)
    gr.addColorStop(1, `rgb(${v * 0.7},${v * 0.7},${v * 0.7})`)
    g.fillStyle = gr
    g.beginPath()
    g.moveTo(-len / 2, 0)
    g.quadraticCurveTo(0, -wid, len / 2, 0)
    g.quadraticCurveTo(0, wid, -len / 2, 0)
    g.fill()
    g.strokeStyle = `rgba(40,40,40,0.35)`
    g.lineWidth = 1.2
    g.beginPath()
    g.moveTo(-len / 2, 0)
    g.lineTo(len / 2, 0)
    g.stroke()
    g.restore()
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

// ramură de conifer: tulpină cu ace scurte pe ambele părți, ca un evantai turtit (vârful la dreapta)
export function needleTexture() {
  const W = 512
  const H = 256
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')
  const r = rng(53)
  g.clearRect(0, 0, W, H)
  const stem = (x0, y0, x1, y1, n, len, w) => {
    g.strokeStyle = '#3e3328'
    g.lineWidth = w
    g.beginPath()
    g.moveTo(x0, y0)
    g.lineTo(x1, y1)
    g.stroke()
    const a = Math.atan2(y1 - y0, x1 - x0)
    for (let k = 0; k < n; k++) {
      const f = k / n
      const x = x0 + (x1 - x0) * f
      const y = y0 + (y1 - y0) * f
      const l = len * (1 - f * 0.55) * (0.8 + r() * 0.4)
      for (const s of [-1, 1]) {
        const b = a + s * (0.9 + r() * 0.5)
        const v = 120 + r() * 110
        g.strokeStyle = `rgb(${v},${v},${v})`
        g.lineWidth = 1.6
        g.beginPath()
        g.moveTo(x, y)
        g.lineTo(x + Math.cos(b) * l, y + Math.sin(b) * l)
        g.stroke()
      }
    }
  }
  stem(6, H / 2, W - 10, H / 2, 160, 70, 4)
  for (let k = 0; k < 9; k++) {
    const x = 50 + k * 50
    const s = k % 2 ? -1 : 1
    stem(x, H / 2, x + 70 - k * 4, H / 2 + s * (70 - k * 5), 50, 34 - k * 2, 2)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

// scoarță: dungi verticale neregulate
export function barkTexture() {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 256
  const g = c.getContext('2d')
  const r = rng(71)
  g.fillStyle = '#6a5848'
  g.fillRect(0, 0, 128, 256)
  for (let k = 0; k < 260; k++) {
    const v = 60 + r() * 70
    g.strokeStyle = `rgb(${v},${v * 0.86},${v * 0.72})`
    g.lineWidth = 1 + r() * 3
    const x = r() * 128
    const y = r() * 256
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x + (r() - 0.5) * 6, y + 20 + r() * 50)
    g.stroke()
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

// un plan (card) centrat în p, cu normala n, mărimea s; normalele vârfurilor pornesc din `center`
function pushCard(out, p, n, up, s, center, shade, uvRect = [0, 0, 1, 1]) {
  const t = new THREE.Vector3().crossVectors(up, n).normalize()
  const b = new THREE.Vector3().crossVectors(n, t).normalize()
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
  const v = corners.map(([i, j]) => p.clone().addScaledVector(t, (i * s) / 2).addScaledVector(b, (j * s) / 2))
  const [u0, v0, u1, v1] = uvRect
  const uvs = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]
  for (const k of [0, 1, 2, 0, 2, 3]) {
    out.pos.push(v[k].x, v[k].y, v[k].z)
    out.uv.push(...uvs[k])
    const nn = v[k].clone().sub(center).normalize().multiplyScalar(0.75).addScaledVector(n, 0.25).normalize()
    out.nrm.push(nn.x, nn.y, nn.z)
    out.shade.push(shade)
  }
}
function finish(out) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(out.pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(out.nrm, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(out.uv, 2))
  g.setAttribute('aShade', new THREE.Float32BufferAttribute(out.shade, 1))
  return g
}

// coroana unei foioase: `n` mănunchiuri într-un elipsoid de rază 1 (centrul în origine)
export function deciduousCrown(n, seed = 1) {
  const r = rng(seed)
  const out = { pos: [], uv: [], nrm: [], shade: [] }
  const center = new THREE.Vector3(0, 0, 0)
  const up = new THREE.Vector3(0, 1, 0)
  for (let k = 0; k < n; k++) {
    // puncte mai dese spre marginea coroanei (acolo e frunzișul)
    let p
    do p = new THREE.Vector3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1)
    while (p.lengthSq() > 1)
    const d = Math.pow(p.length(), 0.45)
    p.setLength(d * 0.88)
    p.y *= 0.82
    // fiecare mănunchi e întors aproximativ spre exterior, cu o abatere
    const nrm = p.clone().normalize().add(new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(1.3)).normalize()
    const ref = Math.abs(nrm.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : up
    const s = 0.7 + r() * 0.38
    const shade = 0.5 + 0.38 * d + 0.18 * (p.y + 0.8) / 1.6
    pushCard(out, p, nrm, ref, s, center, Math.min(1.1, shade))
  }
  return finish(out)
}

// trunchiul și ramurile groase ale unei foioase (înălțimea 1 = de la sol la centrul coroanei)
export function deciduousWood(seed = 1) {
  const r = rng(seed)
  const parts = []
  const trunk = new THREE.CylinderGeometry(0.06, 0.1, 1.0, 7, 1, true).translate(0, 0.5, 0)
  parts.push(trunk)
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 + r() * 0.6
    const y0 = 0.62 + r() * 0.25
    const len = 0.32 + r() * 0.22
    const b = new THREE.CylinderGeometry(0.012, 0.04, len, 5, 1, true).translate(0, len / 2, 0)
    b.rotateZ(-(0.55 + r() * 0.35))
    b.rotateY(a)
    b.translate(0, y0, 0)
    parts.push(b)
  }
  const g = mergeGeometries(parts.map((p) => p.toNonIndexed()))
  g.computeVertexNormals()
  return g
}

// conifer: 13 etaje de ramuri (câte 10 carduri cu ace), de la 0,16 la vârf; înălțime 1, rază 1
export function coniferCrown(seed = 1, { tiers = 13, cards = 10 } = {}) {
  const r = rng(seed)
  const out = { pos: [], uv: [], nrm: [], shade: [] }
  for (let i = 0; i < tiers; i++) {
    const f = i / (tiers - 1)
    const y = 0.16 + f * 0.8
    const rad = (1 - f) * 0.95 + 0.08
    const m = cards
    for (let k = 0; k < m; k++) {
      const a = (k / m) * Math.PI * 2 + (i % 2) * 0.35 + r() * 0.2
      const dir = new THREE.Vector3(Math.cos(a), -0.32 - r() * 0.15, Math.sin(a)).normalize()
      // cardul: de la trunchi spre exterior, aplecat; normala aproape în sus
      const L = rad * 1.05
      const W = Math.max(0.14, rad * 0.7)
      const p0 = new THREE.Vector3(0, y, 0)
      const p1 = p0.clone().addScaledVector(dir, L)
      const side = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(W / 2)
      const v = [p0.clone().sub(side), p1.clone().sub(side), p1.clone().add(side), p0.clone().add(side)]
      const uvs = [[0, 0], [1, 0], [1, 1], [0, 1]]
      const shade = 0.55 + 0.45 * f
      for (const j of [0, 1, 2, 0, 2, 3]) {
        out.pos.push(v[j].x, v[j].y, v[j].z)
        out.uv.push(...uvs[j])
        const nn = new THREE.Vector3(v[j].x, 0.6, v[j].z).normalize()
        out.nrm.push(nn.x, nn.y, nn.z)
        out.shade.push(shade)
      }
    }
  }
  return finish(out)
}

// materialele: frunzișul are aceeași normală pe ambele fețe (lumina vine din volumul coroanei),
// iar `aShade` întunecă mănunchiurile din interior
export function foliageMaterial(map, { alphaTest = 0.45 } = {}) {
  const m = new THREE.MeshStandardMaterial({ map, alphaTest, side: THREE.DoubleSide, roughness: 0.82, metalness: 0 })
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aShade;\nvarying float vShade;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvShade = aShade;')
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vShade;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vShade;')
      .replace('#include <normal_fragment_begin>', 'float faceDirection = gl_FrontFacing ? 1.0 : -1.0;\nvec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;')
  }
  m.customProgramCacheKey = () => 'foliage-v1'
  return m
}

// smoc de iarbă ornamentală înaltă: fire lungi, arcuite, pe fond transparent
export function grassTuftTexture() {
  const S = 256
  const c = document.createElement('canvas')
  c.width = c.height = S
  const g = c.getContext('2d')
  const r = rng(91)
  g.clearRect(0, 0, S, S)
  for (let k = 0; k < 140; k++) {
    const x0 = S / 2 + (r() - 0.5) * 40
    const lean = (r() - 0.5) * 160
    const h = S * (0.6 + r() * 0.38)
    const v = 150 + r() * 100
    g.strokeStyle = `rgb(${v},${v},${v * 0.92})`
    g.lineWidth = 1.2 + r() * 1.6
    g.beginPath()
    g.moveTo(x0, S)
    g.quadraticCurveTo(x0 + lean * 0.3, S - h * 0.6, x0 + lean, S - h)
    g.stroke()
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
// trei carduri verticale încrucișate (înălțime 1, lățime 1)
export function grassTuftGeometry() {
  const out = { pos: [], uv: [], nrm: [], shade: [] }
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI
    const dx = Math.cos(a) * 0.5, dz = Math.sin(a) * 0.5
    const v = [[-dx, 0, -dz], [dx, 0, dz], [dx, 1, dz], [-dx, 1, -dz]]
    const uvs = [[0, 0], [1, 0], [1, 1], [0, 1]]
    for (const j of [0, 1, 2, 0, 2, 3]) {
      out.pos.push(...v[j])
      out.uv.push(...uvs[j])
      out.nrm.push(0, 1, 0)
      out.shade.push(0.75 + 0.3 * v[j][1])
    }
  }
  return finish(out)
}
