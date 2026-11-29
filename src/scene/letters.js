// Literele mari „CRAIOVA – CETATEA – BANIEI” din fața stadionului (pe esplanadă, sus, lângă cele trei
// jardiniere): litere bloc condensate, albe, ca în fotografiile Street View. Fiecare literă e
// construită din dreptunghiuri, poligoane și „supercercuri” (unite / scăzute cu polygon-clipping),
// apoi extrudată; înălțimea literei = 1, lățimea ≈ 0,6.
import * as THREE from 'three'
import polygonClipping from 'polygon-clipping'

const W = 0.16 // grosimea liniei
const rect = (x0, y0, x1, y1) => [[[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]]
const poly = (pts) => [[...pts, pts[0]]]
// supercerc (n = 4): cercul „pătrățos” al literelor condensate
function sq(cx, cy, a, b, n = 4, N = 56) {
  const pts = []
  for (let k = 0; k < N; k++) {
    const t = (k / N) * Math.PI * 2
    const c = Math.cos(t), s = Math.sin(t)
    pts.push([cx + a * Math.sign(c) * Math.abs(c) ** (2 / n), cy + b * Math.sign(s) * Math.abs(s) ** (2 / n)])
  }
  return poly(pts)
}
const U = (...p) => polygonClipping.union(...p)
const D = (a, ...b) => polygonClipping.difference(a, ...b)
// burta literelor B și R: jumătatea dreaptă a unui supercerc, lipită de tijă
function bowl(y0, y1, right) {
  const cy = (y0 + y1) / 2
  const h = (y1 - y0) / 2
  const cx = right - h * 0.9
  const outer = U(rect(0.08, y0, cx, y1), D(sq(cx, cy, h * 0.9, h), rect(-1, -1, cx, 2)))
  const ih = h - W
  const inner = U(rect(W, y0 + W, cx, y1 - W), D(sq(cx, cy, Math.max(0.05, h * 0.9 - W), ih), rect(-1, -1, cx, 2)))
  return D(outer, inner)
}

const GLYPHS = {
  I: { w: W, g: () => rect(0, 0, W, 1) },
  T: { w: 0.6, g: () => U(rect(0, 1 - W, 0.6, 1), rect(0.3 - W / 2, 0, 0.3 + W / 2, 1)) },
  E: { w: 0.5, g: () => poly([[0, 0], [0.5, 0], [0.5, W], [W, W], [W, 0.42], [0.44, 0.42], [0.44, 0.58], [W, 0.58], [W, 1 - W], [0.5, 1 - W], [0.5, 1], [0, 1]]) },
  N: { w: 0.58, g: () => poly([[0, 0], [W, 0], [W, 0.66], [0.42, 0], [0.58, 0], [0.58, 1], [0.42, 1], [0.42, 0.34], [W, 1], [0, 1]]) },
  V: { w: 0.62, g: () => poly([[0, 1], [0.17, 1], [0.31, 0.26], [0.45, 1], [0.62, 1], [0.4, 0], [0.22, 0]]) },
  A: { w: 0.62, g: () => D(poly([[0, 0], [0.17, 0], [0.21, 0.2], [0.41, 0.2], [0.45, 0], [0.62, 0], [0.4, 1], [0.22, 1]]), poly([[0.24, 0.34], [0.38, 0.34], [0.31, 0.72]])) },
  O: { w: 0.6, g: () => D(sq(0.3, 0.5, 0.3, 0.5), sq(0.3, 0.5, 0.3 - W, 0.5 - W)) },
  C: { w: 0.58, g: () => D(sq(0.3, 0.5, 0.3, 0.5), sq(0.3, 0.5, 0.3 - W, 0.5 - W), rect(0.34, 0.37, 1, 0.63)) },
  R: { w: 0.6, g: () => U(rect(0, 0, W, 1), bowl(0.44, 1, 0.56), poly([[0.2, 0.44], [0.38, 0.44], [0.6, 0], [0.42, 0]])) },
  B: { w: 0.58, g: () => U(rect(0, 0, W, 1), bowl(0.46, 1, 0.52), bowl(0, 0.54, 0.58)) },
}

function glyphShapes(ch) {
  const mp = polygonClipping.union(GLYPHS[ch].g()) // întotdeauna MultiPolygon
  return mp.map((p) => {
    const ring = (r) => r.slice(0, -1).map(([x, y]) => new THREE.Vector2(x, y))
    const sh = new THREE.Shape(ring(p[0]))
    for (const h of p.slice(1)) sh.holes.push(new THREE.Path(ring(h)))
    return sh
  })
}

const SPACE = 0.11
// lățimea unui cuvânt (înălțimea literelor = 1)
export const wordWidth = (word) => [...word].reduce((a, ch) => a + GLYPHS[ch].w, 0) + SPACE * (word.length - 1)

// literele unui cuvânt: pentru fiecare, geometria (centrată pe x = 0, baza pe y = 0, fața spre +z) și
// poziția centrului ei față de mijlocul cuvântului (în unități de înălțime)
export function wordGlyphs(word, depth = 0.15) {
  const out = []
  let x = -wordWidth(word) / 2
  for (const ch of word) {
    const w = GLYPHS[ch].w
    const geos = glyphShapes(ch).map((sh) => {
      const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 4 })
      g.translate(-w / 2, 0, -depth / 2)
      return g.index ? g.toNonIndexed() : g
    })
    out.push({ geos, x: x + w / 2 })
    x += w + SPACE
  }
  return out
}
