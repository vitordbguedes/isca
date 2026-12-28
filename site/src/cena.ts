import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { LeituraCompleta } from '../../motor/ler.ts'
import { alturaDe, montarFolha } from './folha.ts'

const AMARELO = '#ffd21f'
const PRETO = '#11110f'
const MONO = '"Atkinson Hyperlegible Mono Variable", ui-monospace, monospace'
const L = 0.2
const H = 0.46
const suave = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x))

function tela(w: number, h: number, pinta: (c: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = Math.max(2, Math.round(w))
  c.height = Math.max(2, Math.round(h))
  pinta(c.getContext('2d') as CanvasRenderingContext2D)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

/** Grão para relevo e aspereza: tira a cara de plástico liso. */
function grao(tamanho: number, riscos: boolean): THREE.CanvasTexture {
  const t = tela(tamanho, tamanho, (c) => {
    const d = c.createImageData(tamanho, tamanho)
    for (let y = 0; y < tamanho; y++) {
      const linha = Math.random() * 60
      for (let x = 0; x < tamanho; x++) {
        const v = 128 + (Math.random() - 0.5) * (riscos ? 40 : 110) + (riscos ? linha - 30 : 0)
        d.data.set([v, v, v, 255], (y * tamanho + x) * 4)
      }
    }
    c.putImageData(d, 0, 0)
  })
  t.colorSpace = THREE.NoColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

export type Cena = { mensagem: (l: LeituraCompleta) => void; tamanho: () => void; ponteiro: (x: number, y: number) => void; quadro: (dt: number) => void; fim: () => void; parar: (sim: boolean) => void }

/**
 * A mensagem sendo lida, em três placas. Cada placa mostra um passo de verdade do motor:
 * em cima, o texto com os trechos marcados; no meio, as palavras; embaixo, a conta que vira nota.
 * O anzol só desce quando a mensagem pede alguma coisa.
 */
export function montarCena(canvas: HTMLCanvasElement): Cena {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' })
  r.shadowMap.enabled = true
  r.shadowMap.type = THREE.PCFShadowMap
  r.toneMapping = THREE.NeutralToneMapping
  r.toneMappingExposure = 0.92
  const cena = new THREE.Scene()
  const pm = new THREE.PMREMGenerator(r)
  const ambiente = pm.fromScene(new RoomEnvironment(), 0.03).texture
  cena.environment = ambiente
  cena.environmentIntensity = 0.55
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100)
  const sol = new THREE.DirectionalLight('#fff6dc', 2.5)
  sol.position.set(-5, 11, 6)
  sol.castShadow = true
  sol.shadow.mapSize.set(1024, 1024)
  Object.assign(sol.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 })
  sol.shadow.bias = -0.0006
  sol.shadow.radius = 5
  cena.add(sol)
  const raiz = new THREE.Group()
  cena.add(raiz)
  const g = new THREE.Group()
  raiz.add(g)
  const rugoso = grao(256, false)
  const escovado = grao(256, true)
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.2 }))
  chao.rotation.x = -Math.PI / 2
  chao.position.y = -4.1
  chao.receiveShadow = true
  raiz.add(chao)

  const placa = (w: number, d: number, topo: THREE.Texture, claro = false) => {
    const lado = new THREE.MeshStandardMaterial({ color: claro ? '#f4f4ef' : PRETO, roughness: 0.55, metalness: claro ? 0 : 0.35, bumpMap: escovado, bumpScale: 0.6 })
    const cima = new THREE.MeshStandardMaterial({ map: topo, roughness: 0.72, metalness: 0.05, bumpMap: rugoso, bumpScale: 0.5 })
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, 0.24, d, 3, 0.09), [lado, lado, cima, lado, lado, lado])
    m.castShadow = m.receiveShadow = true
    return m
  }

  // Anzol de aço, com linha.
  const aco = new THREE.MeshStandardMaterial({ color: '#d9dbdc', metalness: 1, roughness: 0.24, roughnessMap: escovado })
  const anzol = new THREE.Group()
  const curva = new THREE.CatmullRomCurve3([[0, 2.5, 0], [0, 1.2, 0], [0, 0.35, 0], [0.12, -0.12, 0], [0.45, -0.33, 0], [0.8, -0.12, 0], [0.9, 0.25, 0], [0.86, 0.5, 0]].map((p) => new THREE.Vector3(...(p as [number, number, number]))))
  const corpo = new THREE.Mesh(new THREE.TubeGeometry(curva, 90, 0.062, 14), aco)
  const ponta = new THREE.Mesh(new THREE.ConeGeometry(0.066, 0.3, 14), aco)
  ponta.position.set(0.84, 0.63, 0)
  ponta.rotation.z = 0.12
  const farpa = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.24, 10), aco)
  farpa.position.set(0.76, 0.45, 0)
  farpa.rotation.z = 2.5
  const olho = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.045, 10, 26), aco)
  olho.position.y = 2.62
  const linha = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 9, 6), new THREE.MeshBasicMaterial({ color: '#2a2a26' }))
  linha.position.y = 7.2
  anzol.add(corpo, ponta, farpa, olho, linha)
  anzol.traverse((o) => { o.castShadow = true })
  g.add(anzol)

  const luzLeitura = new THREE.Mesh(new THREE.BoxGeometry(1, 0.02, 0.07), new THREE.MeshBasicMaterial({ color: AMARELO }))
  g.add(luzLeitura)

  let conteudo = new THREE.Group()
  g.add(conteudo)
  let blocos: { o: THREE.Object3D; h: number; quando: number; base: number }[] = []
  let celulas: { m: THREE.MeshStandardMaterial; quando: number; forca: number }[] = []
  let barras: { o: THREE.Mesh; h: number; quando: number }[] = []
  let fios: THREE.Line[] = []
  let alvo = new THREE.Vector3()
  let temIsca = false
  let largura = 5
  let fundo = 3
  let tempo = 0
  let parado = false
  const pt = { x: 0, y: 0, ax: 0, ay: 0 }

  const limpar = () => {
    conteudo.traverse((o) => {
      const m = o as THREE.Mesh
      m.geometry?.dispose()
      for (const x of m.material ? [m.material].flat() : []) {
        (x as THREE.MeshStandardMaterial).map?.dispose()
        x.dispose()
      }
    })
    g.remove(conteudo)
    conteudo = new THREE.Group()
    g.add(conteudo)
    blocos = []; celulas = []; barras = []; fios = []
  }

  const mensagem = (l: LeituraCompleta) => {
    limpar()
    const cols = l.texto.length > 260 ? 36 : 27
    const f = montarFolha(l.texto.slice(0, 420), l.achados, cols)
    const linhas = f.linhas.slice(0, 11)
    largura = cols * L + 0.9
    fundo = Math.max(2.4, linhas.length * H + 0.8)
    const X = (c: number) => -largura / 2 + 0.45 + c * L
    const Z = (i: number) => -fundo / 2 + 0.4 + (i + 0.5) * H
    const E = 150
    const topo = placa(largura, fundo, tela(largura * E, fundo * E, (c) => {
      c.fillStyle = '#191916'; c.fillRect(0, 0, largura * E, fundo * E)
      c.font = `450 ${L * E / 0.61}px ${MONO}`; c.textBaseline = 'middle'; c.fillStyle = '#f2f1ea'
      linhas.forEach((s, i) => [...s].forEach((ch, k) => c.fillText(ch, (X(k) + largura / 2) * E, (Z(i) + fundo / 2) * E)))
    }))
    conteudo.add(topo)

    let melhor = -1
    temIsca = false
    for (const b of f.blocos) {
      if (b.linha >= linhas.length) continue
      const eixo = b.camadas.some((x) => x.eixo === 'pedido') ? 'pedido' : b.camadas.some((x) => x.eixo === 'prova') ? 'prova' : 'pressao'
      const h = Math.min(0.72, 0.16 + alturaDe(b) * 0.13)
      const w = b.n * L + 0.1
      const fundoCor = eixo === 'pedido' ? AMARELO : eixo === 'prova' ? '#f7f7f2' : '#2b2a24'
      const tinta = eixo === 'pressao' ? AMARELO : PRETO
      const cima = new THREE.MeshStandardMaterial({ roughness: 0.6, bumpMap: rugoso, bumpScale: 0.4, map: tela(w * E, 0.42 * E, (c) => {
        c.fillStyle = fundoCor; c.fillRect(0, 0, w * E, 0.42 * E)
        if (eixo === 'prova') { c.setLineDash([12, 8]); c.lineWidth = 6; c.strokeStyle = PRETO; c.strokeRect(5, 5, w * E - 10, 0.42 * E - 10) }
        if (eixo === 'pressao') { c.strokeStyle = AMARELO; c.lineWidth = 4; c.beginPath(); for (let x = 0; x < w * E; x += 2) c.lineTo(x, 0.355 * E + Math.sin(x / 5) * 3); c.stroke() }
        c.font = `650 ${L * E / 0.61}px ${MONO}`; c.textBaseline = 'middle'; c.fillStyle = tinta
        ;[...b.texto].forEach((ch, k) => c.fillText(ch, (0.05 + k * L) * E, 0.2 * E))
      }) })
      const lado = new THREE.MeshStandardMaterial({ color: eixo === 'pressao' ? '#ffffff' : fundoCor, roughness: 0.5, metalness: 0.1, bumpMap: escovado, bumpScale: 0.8, map: eixo === 'pressao' ? tela(64, 64, (c) => { c.fillStyle = '#2b2a24'; c.fillRect(0, 0, 64, 64); c.strokeStyle = AMARELO; c.lineWidth = 9; for (let k = -64; k < 128; k += 32) { c.beginPath(); c.moveTo(k, 64); c.lineTo(k + 64, 0); c.stroke() } }) : null })
      const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, 0.42, 2, 0.04), [lado, lado, cima, lado, lado, lado])
      m.position.set(X(b.col) + (b.n * L) / 2, 0, Z(b.linha))
      m.castShadow = m.receiveShadow = true
      conteudo.add(m)
      blocos.push({ o: m, h, quando: (b.linha + 0.5) / linhas.length, base: 0.12 })
      const valor = (eixo === 'pedido' ? 100 : eixo === 'prova' ? 50 : 0) + h
      if (valor > melhor && l.nivel !== 'sem-sinal') { melhor = valor; temIsca = true; alvo = new THREE.Vector3(m.position.x + Math.min(w / 2, 0.4), h + 0.42, m.position.z) }
    }

    // Placa do meio: cada palavra é uma célula; a marcada acende na força do sinal.
    const meio = placa(largura, fundo, tela(largura * 60, fundo * 60, (c) => {
      c.fillStyle = '#20201c'; c.fillRect(0, 0, largura * 60, fundo * 60); c.strokeStyle = '#3a3a33'; c.lineWidth = 1
      for (let x = 0; x < largura * 60; x += 15) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, fundo * 60); c.stroke() }
      for (let y = 0; y < fundo * 60; y += 15) { c.beginPath(); c.moveTo(0, y); c.lineTo(largura * 60, y); c.stroke() }
    }))
    meio.position.y = -1.75
    conteudo.add(meio)
    linhas.forEach((s, i) => {
      for (const p of s.matchAll(/\S+/g)) {
        const b = f.blocos.find((x) => x.linha === i && x.col < p.index + p[0].length && x.col + x.n > p.index)
        const forca = b ? 1 : 0.12
        const mat = new THREE.MeshStandardMaterial({ color: b ? '#8a7414' : '#4a4a42', emissive: AMARELO, emissiveIntensity: 0, roughness: 0.5, metalness: 0.4, bumpMap: escovado, bumpScale: 0.5 })
        const c = new THREE.Mesh(new RoundedBoxGeometry(p[0].length * L - 0.05, b ? 0.2 : 0.1, 0.26, 2, 0.03), mat)
        c.position.set(X(p.index) + (p[0].length * L) / 2, -1.75 + 0.14 + (b ? 0.06 : 0), Z(i))
        c.castShadow = c.receiveShadow = true
        conteudo.add(c)
        celulas.push({ m: mat, quando: (i + 0.5) / linhas.length, forca })
        if (b && fios.length < 14) {
          const li = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(c.position.x, -0.13, c.position.z), new THREE.Vector3(c.position.x, -1.5, c.position.z)]), new THREE.LineBasicMaterial({ color: '#8a7414', transparent: true }))
          conteudo.add(li); fios.push(li)
        }
      }
    })

    // Placa de baixo: a conta do modelo. Barra para cima aproxima de golpe; deitada, afasta.
    const nota = String(Math.round(l.chance * 100))
    const baixo = placa(largura, fundo, tela(largura * 100, fundo * 100, (c) => {
      c.fillStyle = l.nivel === 'golpe' ? AMARELO : '#f5f5f0'; c.fillRect(0, 0, largura * 100, fundo * 100)
      c.fillStyle = PRETO; c.font = `800 ${Math.min(fundo * 58, 230)}px "Atkinson Hyperlegible Next Variable", sans-serif`; c.textBaseline = 'alphabetic'; c.textAlign = 'right'
      c.fillText(nota, largura * 100 - 34, fundo * 100 - 34)
    }), true)
    baixo.position.y = -3.4
    conteudo.add(baixo)
    const parcelas = [l.conta.base, ...l.achados.map((a) => a.peso), ...l.combinacoes.map((x) => x.peso), l.conta.texto].filter((v) => Math.abs(v) > 0.05).slice(0, 9)
    parcelas.forEach((v, i) => {
      const h = Math.max(0.06, Math.min(1.15, Math.abs(v) * 0.42))
      const b = new THREE.Mesh(new RoundedBoxGeometry(0.24, v > 0 ? h : 0.08, v > 0 ? 0.24 : Math.min(1, 0.24 + h), 2, 0.03), new THREE.MeshStandardMaterial({ color: v > 0 ? PRETO : '#8d8d84', roughness: 0.35, metalness: 0.6, bumpMap: escovado, bumpScale: 0.8 }))
      b.position.set(-largura / 2 + 0.5 + i * 0.36, -3.4 + 0.12, fundo / 2 - 0.65)
      b.castShadow = true
      conteudo.add(b)
      barras.push({ o: b, h: v > 0 ? h : 0.08, quando: i / parcelas.length })
    })
    luzLeitura.scale.x = largura - 0.3
    tempo = 0
    tamanho()
    quadro(0)
  }

  const tamanho = () => {
    const c = canvas.parentElement
    if (!c || !c.clientWidth) return
    r.setPixelRatio(Math.min(1.75, devicePixelRatio || 1))
    r.setSize(c.clientWidth, c.clientHeight, false)
    cam.aspect = c.clientWidth / c.clientHeight
    const alto = Math.max(6.4, fundo + 4.2)
    const dist = Math.max(alto / (2 * Math.tan((15 * Math.PI) / 180)), (largura * 1.16) / (2 * Math.tan((15 * Math.PI) / 180) * cam.aspect)) * 1.04
    cam.position.set(0, dist * 0.56, dist * 0.83)
    cam.lookAt(0, -1.35, 0)
    cam.updateProjectionMatrix()
  }

  /** Um ciclo: a luz lê a mensagem, os trechos sobem, as palavras acendem e a conta fecha. Depois tudo fica montado. */
  const quadro = (dt: number) => {
    tempo += dt
    const s = parado ? 99 : tempo % 16
    const volta = parado ? 0 : suave((s - 14.6) / 1.4)
    const lido = suave(s / 3.2)
    for (const b of blocos) {
      const k = suave((s / 3.2 - b.quando * 0.9) * 3) * (1 - volta)
      b.o.scale.y = Math.max(0.02, k)
      b.o.position.y = b.base + (b.h * k) / 2
    }
    for (const c of celulas) c.m.emissiveIntensity = c.forca * suave((s - 1.4 - c.quando * 2.2) * 2) * (1 - volta) * 0.9
    fios.forEach((f, i) => { (f.material as THREE.LineBasicMaterial).opacity = suave(s - 1.6 - i * 0.15) * (1 - volta) })
    for (const b of barras) {
      const k = suave((s - 3.6 - b.quando * 1.6) * 1.6) * (1 - volta)
      b.o.scale.y = Math.max(0.02, k)
      b.o.position.y = -3.4 + 0.12 + (b.h * Math.max(0.02, k)) / 2
    }
    luzLeitura.position.set(0, 0.16, -fundo / 2 + 0.2 + lido * (fundo - 0.4))
    luzLeitura.visible = !parado && s < 3.4
    const desce = temIsca ? suave((s - 2.6) / 1.8) * (1 - volta) : 0
    anzol.position.set(alvo.x - 0.45, alvo.y + 0.02 + (1 - desce) * 7 + Math.sin(tempo * 1.1) * 0.05, alvo.z)
    anzol.rotation.y = -0.5 + Math.sin(tempo * 0.7) * 0.16
    anzol.visible = temIsca && desce > 0.01
    pt.x += (pt.ax - pt.x) * 0.06
    pt.y += (pt.ay - pt.y) * 0.06
    raiz.rotation.y = -0.42 + pt.x * 0.3 + (parado ? 0 : Math.sin(tempo * 0.28) * 0.05)
    raiz.rotation.x = pt.y * 0.12
    r.render(cena, cam)
  }

  return {
    mensagem, tamanho, quadro,
    ponteiro: (x, y) => { pt.ax = x; pt.ay = y },
    parar: (sim) => { parado = sim; quadro(0) },
    fim: () => { limpar(); ambiente.dispose(); pm.dispose(); rugoso.dispose(); escovado.dispose(); r.dispose() },
  }
}
