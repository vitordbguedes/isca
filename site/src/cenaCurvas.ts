import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export type CenaCurvas = { depois: (sim: boolean) => void; marcador: (nota: number | null) => void; tamanho: () => void; quadro: (dt: number) => boolean; fim: () => void; ponteiro: (x: number) => void }

/** Duas fileiras de barras: atrás, os golpes reais; na frente, os modelos de marca. A altura é a parte de cada grupo naquela nota. */
export function montarCurvas(canvas: HTMLCanvasElement, golpes: number[], marcas: number[], revisadas: number[]): CenaCurvas {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  r.shadowMap.enabled = true
  r.shadowMap.type = THREE.PCFShadowMap
  r.toneMapping = THREE.ACESFilmicToneMapping
  const cena = new THREE.Scene()
  const pm = new THREE.PMREMGenerator(r)
  const amb = pm.fromScene(new RoomEnvironment(), 0.03).texture
  cena.environment = amb
  cena.environmentIntensity = 0.6
  const sol = new THREE.DirectionalLight('#fff', 2.6)
  sol.position.set(-6, 10, 7); sol.castShadow = true
  Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 8, bottom: -8 })
  sol.shadow.bias = -0.0006
  cena.add(sol)
  const g = new THREE.Group()
  cena.add(g)
  const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 100)
  const tex = document.createElement('canvas'); tex.width = tex.height = 128
  const c2 = tex.getContext('2d') as CanvasRenderingContext2D
  for (let y = 0; y < 128; y++) { c2.fillStyle = `rgb(${Array(3).fill(100 + Math.random() * 70).join()})`; c2.fillRect(0, y, 128, 1) }
  const risco = new THREE.CanvasTexture(tex)
  const mesa = new THREE.Mesh(new RoundedBoxGeometry(12.4, 0.3, 3.4, 3, 0.1), new THREE.MeshStandardMaterial({ color: '#22221e', roughness: 0.6, metalness: 0.4, bumpMap: risco, bumpScale: 0.6 }))
  mesa.position.y = -0.15; mesa.receiveShadow = true
  g.add(mesa)
  const p = (a: number[]) => { const s = a.reduce((x, y) => x + y, 0); return a.map((x) => x / s) }
  // Raiz quadrada: sem ela, as notas mais cheias escondem o meio, que é onde mora o erro.
  const alt = (v: number) => Math.max(0.03, Math.sqrt(v) * 3.6)
  const [G, M, R] = [p(golpes), p(marcas), p(revisadas)] as [number[], number[], number[]]
  const fila = (vs: number[], z: number, cor: string, metal: number) => vs.map((v, i) => {
    const m = new THREE.Mesh(new RoundedBoxGeometry(0.46, 1, 0.8, 2, 0.05), new THREE.MeshStandardMaterial({ color: cor, roughness: 0.42, metalness: metal, bumpMap: risco, bumpScale: 0.7 }))
    m.position.set(-5.7 + i * 0.6, 0, z); m.castShadow = m.receiveShadow = true
    m.scale.y = alt(v); m.position.y = alt(v) / 2
    g.add(m)
    return m
  })
  fila(G, -0.75, '#ffd21f', 0.05)
  const frente = fila(M, 0.65, '#f4f4ee', 0)
  const pino = new THREE.Group()
  const haste = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.6, 10), new THREE.MeshStandardMaterial({ color: '#ddd', metalness: 1, roughness: 0.2 }))
  haste.position.y = 1.8
  const bola = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 18), new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 0.1, roughness: 0.25 }))
  bola.position.y = 3.65
  pino.add(haste, bola); pino.position.z = 1.35; pino.visible = false
  g.add(pino)
  let alvo = M
  let px = 0
  let giro = 0
  let destino = 0
  let mudou = true
  return {
    depois: (sim) => { alvo = sim ? R : M; mudou = true },
    marcador: (n) => { pino.visible = n !== null; if (n !== null) destino = -5.95 + n * 12; mudou = true },
    ponteiro: (x) => { px = x; mudou = true },
    tamanho: () => {
      const c = canvas.parentElement
      if (!c?.clientWidth) return
      r.setPixelRatio(Math.min(1.75, devicePixelRatio || 1)); r.setSize(c.clientWidth, c.clientHeight, false)
      cam.aspect = c.clientWidth / c.clientHeight
      const d = Math.max(13.4 / (2 * Math.tan((14 * Math.PI) / 180) * cam.aspect), 12)
      cam.position.set(0, d * 0.42 + 1, d * 0.92); cam.lookAt(0, 1.05, 0); cam.updateProjectionMatrix(); mudou = true
    },
    quadro: (dt) => {
      if (!mudou) return false
      const k = dt >= 1 ? 1 : 1 - Math.exp(-dt * 6)
      let resto = 0
      frente.forEach((m, i) => { const h = alt(alvo[i] as number); const n = m.scale.y + (h - m.scale.y) * k; resto += Math.abs(h - n); m.scale.y = n; m.position.y = n / 2 })
      pino.position.x += (destino - pino.position.x) * k; resto += Math.abs(destino - pino.position.x)
      giro += (px * 0.2 - giro) * k; resto += Math.abs(px * 0.2 - giro)
      g.rotation.y = -0.16 + giro
      r.render(cena, cam)
      if (resto < 0.002) mudou = false
      return true
    },
    fim: () => { g.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); if (m.material) [m.material].flat().forEach((x) => x.dispose()) }); amb.dispose(); pm.dispose(); r.dispose() },
  }
}
