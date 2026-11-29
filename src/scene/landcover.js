// Solul din jurul stadionului, ca materiale reale în loc de fotografia satelit întinsă pe jos.
// Imaginea satelit (Esri, ≈ 0,4 m/pixel) spune doar CE e în fiecare punct: iarbă verde, iarbă uscată /
// pământ, tartan, pavaj sau asfalt (clasificare după culoare, pe imaginea ușor estompată; în umbre
// după nuanță, nu după luminozitate). Ce se vede e textura materialului respectiv la scară reală, cu
// relief (normal map) și lumina scenei; din fotografie rămâne doar o nuanță discretă (petele mai
// verzi sau mai uscate), fără umbrele și neclaritatea ei. Departe (peste ~400 m) rămâne fotografia.
import * as THREE from 'three'
import { grassSet, asphaltSet, paverSet } from './paving.js'

function rng(seed) {
  let s = seed >>> 0
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
}

// pământ uscat cu iarbă rară și pietriș mărunt (2 m × 2 m)
let _soil = null
function soilTexture(size) {
  if (_soil) return _soil
  const S = size
  const c = document.createElement('canvas')
  c.width = c.height = S
  const g = c.getContext('2d')
  const img = g.createImageData(S, S)
  const r = rng(17)
  const cells = 16
  const grid = new Float32Array(cells * cells).map(() => r())
  const noise = (x, y) => {
    const fx = (x / S) * cells, fy = (y / S) * cells
    const x0 = Math.floor(fx), y0 = Math.floor(fy)
    const tx = fx - x0, ty = fy - y0
    const v = (i, j) => grid[((j % cells) * cells) + (i % cells)]
    const a = v(x0, y0) + (v(x0 + 1, y0) - v(x0, y0)) * tx
    const b = v(x0, y0 + 1) + (v(x0 + 1, y0 + 1) - v(x0, y0 + 1)) * tx
    return a + (b - a) * ty
  }
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4
      const n = noise(x, y)
      const k = (r() - 0.5) * 26
      const tuft = n > 0.62 ? (n - 0.62) * 2.2 : 0 // smocuri de iarbă uscată
      img.data[i] = 150 + k + (n - 0.5) * 30 - tuft * 30
      img.data[i + 1] = 132 + k + (n - 0.5) * 24 + tuft * 4
      img.data[i + 2] = 96 + k * 0.8 + (n - 0.5) * 16 - tuft * 24
      img.data[i + 3] = 255
    }
  }
  g.putImageData(img, 0, 0)
  // pietricele
  for (let k = 0; k < S * S * 0.004; k++) {
    const v = 90 + r() * 110
    g.fillStyle = `rgb(${v},${v * 0.95},${v * 0.86})`
    const rad = 0.6 + r() * 1.8
    g.beginPath()
    g.arc(r() * S, r() * S, rad, 0, Math.PI * 2)
    g.fill()
  }
  _soil = new THREE.CanvasTexture(c)
  _soil.colorSpace = THREE.SRGBColorSpace
  _soil.wrapS = _soil.wrapT = THREE.RepeatWrapping
  _soil.anisotropy = 16
  return _soil
}

const plain = (t) => {
  // o copie fără `repeat` (scara o dăm în shader, în metri)
  const c = t.clone()
  c.repeat.set(1, 1)
  c.needsUpdate = true
  return c
}

export function landcoverMaterial(satTex, { lowSpec = false, r0 = 380, r1 = 450 } = {}) {
  const size = lowSpec ? 512 : 1024
  const G = grassSet({ size })
  const A = asphaltSet({ size })
  const P = paverSet('spic', { size })
  const uniforms = {
    lcGrass: { value: plain(G.map) },
    lcGrassN: { value: plain(G.normalMap) },
    lcAsph: { value: plain(A.map) },
    lcAsphN: { value: plain(A.normalMap) },
    lcPave: { value: plain(P.map) },
    lcPaveN: { value: plain(P.normalMap) },
    lcSoil: { value: soilTexture(size) },
    lcR: { value: new THREE.Vector2(r0, r1) },
    lcTile: { value: new THREE.Vector4(G.tile, A.tile, P.tile, 2.0) },
  }
  const mat = new THREE.MeshStandardMaterial({ map: satTex, roughness: 0.94, metalness: 0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 4 })
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms)
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLcPos;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvLcPos = (modelMatrix * vec4(transformed, 1.0)).xyz;')
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vLcPos;
        uniform sampler2D lcGrass, lcGrassN, lcAsph, lcAsphN, lcPave, lcPaveN, lcSoil;
        uniform vec2 lcR;
        uniform vec4 lcTile;
        vec4 lcW; // ponderi: iarbă verde, iarbă uscată / pământ, pavaj, asfalt
        float lcRed, lcFade;
        vec3 lcSat;`,
      )
      .replace(
        '#include <map_fragment>',
        `vec4 satC = texture2D(map, vMapUv);
        vec3 satB = texture2D(map, vMapUv, 2.5).rgb;
        vec3 s = pow(max(satB, vec3(0.0)), vec3(1.0 / 2.2));
        float lum = (s.r + s.g + s.b) / 3.0;
        // în umbră (imaginea are umbra pictată) clasificăm după nuanță, nu după luminozitate
        float shade = 1.0 - smoothstep(0.16, 0.26, lum);
        vec3 sn = mix(s, s * (0.42 / max(lum, 0.03)) - vec3(0.0, 0.0, 0.035), shade);
        float veg = sn.g - max(sn.r, sn.b);
        float wG = smoothstep(0.004, 0.04, veg);
        float warm = min(sn.r, sn.g) - sn.b;
        float red = smoothstep(0.05, 0.12, sn.r - sn.g) * smoothstep(0.06, 0.14, sn.r - sn.b);
        // iarbă uscată / pământ: nuanță caldă pronunțată; betonul și pavajul bej sunt mai puțin saturate
        float wD = smoothstep(0.085, 0.15, warm) * (1.0 - smoothstep(0.58, 0.7, lum)) * (1.0 - wG) * (1.0 - red);
        float rest = clamp(1.0 - wG - wD - red, 0.0, 1.0);
        float light = mix(lum, 0.5, shade);
        float wP = rest * smoothstep(0.34, 0.48, light);
        float wA = rest - wP;
        // granițe nete, dar neregulate (iarba intră puțin în pavaj): zgomot pe fiecare pondere, apoi
        // aproape „câștigă cine e mai mare”
        vec2 q = vLcPos.xz;
        float n1 = texture2D(lcSoil, q / 9.0 + 0.13).g;
        float n2 = texture2D(lcSoil, q / 5.3 + 0.71).r;
        float n3 = texture2D(lcSoil, q / 13.0 + 0.47).b;
        vec4 wn = max(vec4(wG, wD, wP, wA) + (vec4(n1, n2, n3, n1 * 0.5 + n3 * 0.5) - 0.5) * 0.32, 0.0);
        float rn = max(red + (n2 - 0.5) * 0.32, 0.0);
        wn = pow(wn, vec4(6.0));
        rn = pow(rn, 6.0);
        float sumW = wn.x + wn.y + wn.z + wn.w + rn + 1e-5;
        wG = wn.x / sumW; wD = wn.y / sumW; wP = wn.z / sumW; wA = wn.w / sumW; red = rn / sumW;
        lcW = vec4(wG, wD, wP, wA);
        lcRed = red;
        lcFade = 1.0 - smoothstep(lcR.x, lcR.y, length(vLcPos.xz));
        vec2 wp = vLcPos.xz;
        vec3 cG = texture2D(lcGrass, wp / lcTile.x).rgb * 0.6 + texture2D(lcGrass, wp / (lcTile.x * 2.9) + 0.31).rgb * 0.4;
        vec3 cD = texture2D(lcSoil, wp / lcTile.w).rgb * 0.65 + cG * vec3(1.25, 1.05, 0.7) * 0.35;
        vec3 cP = texture2D(lcPave, wp / lcTile.z).rgb;
        vec3 cA = texture2D(lcAsph, wp / lcTile.y).rgb;
        vec3 cR = texture2D(lcSoil, wp / lcTile.w).rgb * vec3(1.15, 0.5, 0.38);
        vec3 alb = cG * wG + cD * wD + cP * wP + cA * wA + cR * red;
        // nuanța locală din satelit (fără luminozitatea ei): petele mai verzi, mai uscate
        vec3 satN = satB / max(dot(satB, vec3(0.3333)), 0.02);
        vec3 albN = alb / max(dot(alb, vec3(0.3333)), 0.02);
        float tintK = 0.25 * (wG + wD);
        alb *= clamp(mix(vec3(1.0), satN / max(albN, vec3(0.05)), tintK), vec3(0.75), vec3(1.3));
        lcSat = satC.rgb;
        diffuseColor = vec4(alb * lcFade, 1.0);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `{
          vec2 wp = vLcPos.xz;
          vec3 nG = texture2D(lcGrassN, wp / lcTile.x).xyz * 2.0 - 1.0;
          vec3 nP = texture2D(lcPaveN, wp / lcTile.z).xyz * 2.0 - 1.0;
          vec3 nA = texture2D(lcAsphN, wp / lcTile.y).xyz * 2.0 - 1.0;
          vec3 nT = nG * (lcW.x + lcW.y + lcRed) + nP * lcW.z + nA * lcW.w;
          vec3 nW = normalize(vec3(nT.x * 0.8, max(nT.z, 0.2), -nT.y * 0.8));
          nW = normalize(mix(vec3(0.0, 1.0, 0.0), nW, lcFade));
          normal = normalize((viewMatrix * vec4(nW, 0.0)).xyz);
        }`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        // departe: fotografia, neiluminată (ca stratul satelit de dedesubt)
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance += lcSat * (1.0 - lcFade);',
      )
  }
  mat.customProgramCacheKey = () => 'landcover-v3'
  return mat
}
