import type { Achado, Eixo } from '../../motor/tipos.ts'
import { alturaDe, montarFolha, type Bloco, type Folha } from './folha.ts'

/** De onde se olha a folha: 0 é a mensagem vista de cima; 1 é a maquete vista de lado. */
export type Camera = {
  inclinacao: number
  /** Giro extra, em radianos, que o ponteiro dá. */
  giro: number
  /** Quanto os blocos já subiram, de 0 a 1. */
  sobe: number
  largura: number
  altura: number
}

type Cor = readonly [number, number, number]
export type Paleta = { folha: Cor; lateral: Cor; tinta: string; texto: string; topo: Record<Eixo, Cor>; traco: Record<Eixo, string> }

/** Medidas da folha. Um caractere tem largura 1. */
const LINHA = 2.3
const MARGEM = 2.4
const ESPESSURA = 0.8
/** Quanto sobe 1 de log-chance, em larguras de caractere. O bloco mais alto fica perto de uma linha e meia. */
const ALTO = 0.9
const FOLGA_BLOCO = { x: 0.16, y: 0.26 }
const VIRADA = (-18 * Math.PI) / 180
const ACHATA = 0.64
const LUZ = { x: -0.8, y: -0.6 }
/** A sombra cai para a direita e para a frente da folha, por unidade de altura. */
const SOMBRA = { x: 0.4, y: 0.26 }

type Ponto = readonly [number, number]
type Plano = readonly [number, number, number, number, number, number]
type Projecao = { plano: Plano; sobe: number; no: (x: number, y: number, z?: number) => Ponto }

const mix = (de: number, para: number, parte: number) => de + (para - de) * parte

/**
 * Quanto de um bloco fica escondido atrás de outro mais alto, já com a folha inclinada. Ajuda a
 * escolher onde quebrar as linhas: a mensagem é a mesma, só muda a largura da folha.
 */
export function escondido(f: Folha): number {
  const razao = Math.sqrt(1 - ACHATA * ACHATA) / ACHATA
  // A sombra de vista de um bloco cai para trás e um pouco para a direita, pelo giro da folha.
  const desvio = Math.tan(-VIRADA)
  const fundo = LINHA - 2 * FOLGA_BLOCO.y
  let soma = 0
  for (const a of f.blocos) {
    for (const b of f.blocos) {
      const linhas = a.linha - b.linha
      const diferenca = alturaDe(a) - alturaDe(b)
      if (linhas <= 0 || diferenca <= 0) continue
      const distancia = linhas * LINHA - fundo
      const parte = Math.min(1, Math.max(0, (diferenca * ALTO * razao - distancia) / fundo))
      const cruza = Math.min(a.col + a.n + linhas * LINHA * desvio, b.col + b.n) - Math.max(a.col + distancia * desvio, b.col)
      if (cruza > 0) soma += cruza * parte
    }
  }
  return soma
}

const cortaPalavra = (f: Folha, texto: string) => {
  let i = 0
  return f.linhas.some((l) => {
    i = texto.indexOf(l, i) + l.length
    return i < texto.length && !/\s/.test(texto[i]!)
  })
}

/** Larguras que cabem em cada tela. Fica a que não esconde bloco nem corta palavra; no empate, a mais perto da preferida. */
export function folhaPara(texto: string, achados: Achado[], largura: number): Folha {
  const [de, ate, preferida] = largura >= 620 ? [30, 44, 40] : largura >= 440 ? [24, 34, 31] : [18, 26, 23]
  let melhor: { f: Folha; nota: number } | null = null
  for (let c = de; c <= ate; c++) {
    const f = montarFolha(texto, achados, c)
    const nota = escondido(f) * 10 + (cortaPalavra(f, texto) ? 1000 : 0) + Math.abs(c - preferida) * 0.1
    if (!melhor || nota < melhor.nota) melhor = { f, nota }
  }
  return melhor!.f
}

export function medidas(f: Folha): { largura: number; fundo: number } {
  const maior = Math.max(1, ...f.linhas.map((l) => l.length))
  return { largura: maior + 2 * MARGEM, fundo: f.linhas.length * LINHA + 2 * MARGEM }
}

/** Encaixa a folha, já girada e inclinada, na área do canvas, com lugar para os blocos e os nomes. */
function projetar(f: Folha, cam: Camera, reserva: number): Projecao {
  const { largura: W, fundo: H } = medidas(f)
  const angulo = VIRADA * cam.inclinacao + cam.giro
  const achata = mix(1, ACHATA, cam.inclinacao)
  const elevacao = Math.sqrt(1 - achata * achata)
  const cos = Math.cos(angulo)
  const sin = Math.sin(angulo)
  const cantos = [[0, 0], [W, 0], [W, H], [0, H]].map(([x, y]) => [x! * cos - y! * sin, (x! * sin + y! * cos) * achata] as const)
  const xs = cantos.map(([x]) => x)
  const ys = cantos.map(([, y]) => y)
  const esquerda = Math.min(...xs)
  const topo = Math.min(...ys)
  const vaoX = Math.max(...xs) - esquerda
  const vaoY = Math.max(...ys) - topo
  // A altura é reservada pelo bloco mais alto já de pé, para a escala não pulsar enquanto eles sobem.
  const cabeca = f.maior * ALTO * elevacao
  const base = ESPESSURA * elevacao
  const folga = 10
  const nomes = reserva * cam.inclinacao
  const escala = Math.min((cam.largura - 2 * folga) / vaoX, (cam.altura - 2 * folga - nomes) / (vaoY + cabeca + base))
  const dx = (cam.largura - vaoX * escala) / 2 - esquerda * escala
  const dy = folga + nomes + (cam.altura - 2 * folga - nomes - (vaoY + cabeca + base) * escala) / 2 + (cabeca - topo) * escala
  const plano: Plano = [cos * escala, sin * achata * escala, -sin * escala, cos * achata * escala, dx, dy]
  const sobe = elevacao * escala
  return { plano, sobe, no: (x, y, z = 0) => [plano[0] * x + plano[2] * y + plano[4], plano[1] * x + plano[3] * y + plano[5] - z * sobe] }
}

const css = ([r, g, b]: Cor, alfa = 1) => (alfa === 1 ? `rgb(${r} ${g} ${b})` : `rgb(${r} ${g} ${b} / ${alfa})`)
const sombrear = ([r, g, b]: Cor, quanto: number): Cor => {
  const alvo = quanto > 0 ? 255 : 0
  const m = (c: number) => Math.round(c + (alvo - c) * Math.abs(quanto))
  return [m(r), m(g), m(b)]
}

/** Lê as cores da folha de estilo, para não haver duas versões delas. */
export function lerPaleta(el: Element): Paleta {
  const s = getComputedStyle(el)
  const v = (n: string) => s.getPropertyValue(n).trim()
  const cor = (n: string): Cor => {
    const h = v(n).replace('#', '')
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
  }
  return {
    folha: cor('--m-folha'),
    lateral: cor('--m-lateral'),
    tinta: v('--tinta'),
    texto: v('--suave'),
    topo: { pressao: cor('--m-pressao'), pedido: cor('--m-pedido'), prova: cor('--m-prova') },
    traco: { pressao: v('--pressao'), pedido: v('--pedido'), prova: v('--prova') },
  }
}

const caixa = (b: Bloco): [number, number, number, number] => [
  MARGEM + b.col - FOLGA_BLOCO.x,
  MARGEM + b.linha * LINHA + FOLGA_BLOCO.y,
  MARGEM + b.col + b.n + FOLGA_BLOCO.x,
  MARGEM + (b.linha + 1) * LINHA - FOLGA_BLOCO.y,
]

function contornar(ctx: CanvasRenderingContext2D, pontos: readonly Ponto[]): void {
  ctx.beginPath()
  pontos.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  ctx.closePath()
}

/** Laterais de uma caixa entre duas alturas. Só as que dão para quem olha, com a luz de cada lado. */
function paredes(ctx: CanvasRenderingContext2D, p: Projecao, [x0, y0, x1, y1]: [number, number, number, number], z0: number, z1: number, cor: Cor): void {
  const chao = [p.no(x0, y0), p.no(x1, y0), p.no(x1, y1), p.no(x0, y1)]
  let area = 0
  for (let i = 0; i < 4; i++) {
    const [ax, ay] = chao[i]!
    const [bx, by] = chao[(i + 1) % 4]!
    area += ax * by - bx * ay
  }
  const giro = Math.sign(area) || 1
  for (let i = 0; i < 4; i++) {
    const [ax, ay] = chao[i]!
    const [bx, by] = chao[(i + 1) % 4]!
    const comp = Math.hypot(bx - ax, by - ay)
    if (comp < 1e-6) continue
    const nx = (giro * (by - ay)) / comp
    const ny = (-giro * (bx - ax)) / comp
    if (ny < -0.02) continue
    const luz = (nx * LUZ.x + ny * LUZ.y + 1) / 2
    const a = z0 * p.sobe
    const b = z1 * p.sobe
    contornar(ctx, [[ax, ay - a], [bx, by - a], [bx, by - b - 0.3], [ax, ay - b - 0.3]])
    ctx.fillStyle = css(sombrear(cor, -0.4 + luz * 0.34))
    ctx.fill()
  }
}

/** Envoltória convexa, para a sombra de uma caixa sobre a folha. */
function envoltoria(pontos: Ponto[]): Ponto[] {
  const p = [...pontos].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const virada = (o: Ponto, a: Ponto, b: Ponto) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const metade = (lista: Ponto[]) => {
    const h: Ponto[] = []
    for (const q of lista) {
      while (h.length >= 2 && virada(h[h.length - 2]!, h[h.length - 1]!, q) <= 0) h.pop()
      h.push(q)
    }
    h.pop()
    return h
  }
  return [...metade(p), ...metade(p.reverse())]
}

function imprimir(ctx: CanvasRenderingContext2D, p: Projecao, z: number, desenho: () => void): void {
  ctx.save()
  ctx.translate(0, -z * p.sobe)
  ctx.transform(...p.plano)
  desenho()
  ctx.restore()
}

const ancora = (p: Projecao, b: Bloco, sobe: number): Ponto => {
  const [x0, y0, x1, y1] = caixa(b)
  return p.no((x0 + x1) / 2, (y0 + y1) / 2, alturaDe(b) * ALTO * sobe)
}

export function desenhar(ctx: CanvasRenderingContext2D, f: Folha, cam: Camera, cores: Paleta, nomes: Nomes, fontes: { mono: string; sans: string }): void {
  const p = projetar(f, cam, reservaDe(nomes))
  const { largura: W, fundo: H } = medidas(f)

  ctx.font = `100px ${fontes.mono}`
  const tamanho = 100 / ctx.measureText('0').width
  const meio = (linha: number) => MARGEM + linha * LINHA + LINHA / 2

  paredes(ctx, p, [0, 0, W, H], -ESPESSURA, 0, cores.lateral)
  contornar(ctx, [p.no(0, 0), p.no(W, 0), p.no(W, H), p.no(0, H)])
  ctx.fillStyle = css(cores.folha)
  ctx.fill()
  ctx.strokeStyle = css(sombrear(cores.lateral, -0.08))
  ctx.lineWidth = 0.8
  ctx.stroke()

  const corrido = f.linhas.map((l) => [...l])
  for (const b of f.blocos) for (let i = 0; i < b.n; i++) corrido[b.linha]![b.col + i] = ' '
  imprimir(ctx, p, 0, () => {
    ctx.font = `${tamanho}px ${fontes.mono}`
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'left'
    ctx.fillStyle = cores.texto
    corrido.forEach((l, i) => ctx.fillText(l.join(''), MARGEM, meio(i)))
  })

  for (const b of f.blocos) {
    const z = alturaDe(b) * ALTO * cam.sobe
    if (z * p.sobe < 0.5) continue
    const [x0, y0, x1, y1] = caixa(b)
    const pe = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]] as const
    contornar(ctx, envoltoria(pe.flatMap(([x, y]) => [p.no(x, y), p.no(x + SOMBRA.x * z, y + SOMBRA.y * z)])))
    ctx.fillStyle = 'rgb(40 28 16 / 0.12)'
    ctx.fill()
  }

  // De trás para a frente: linha por linha, e dentro da linha pela profundidade na tela.
  const fundoDe = (b: Bloco) => ancora(p, b, 0)[1]
  const ordem = f.blocos.map((_, i) => i).sort((a, c) => f.blocos[a]!.linha - f.blocos[c]!.linha || fundoDe(f.blocos[a]!) - fundoDe(f.blocos[c]!))
  for (const i of ordem) {
    const b = f.blocos[i]!
    const cx = caixa(b)
    let z = 0
    for (const c of b.camadas) {
      const topo = z + c.altura * ALTO * cam.sobe
      if ((topo - z) * p.sobe > 0.3) paredes(ctx, p, cx, z, topo, cores.topo[c.eixo])
      z = topo
    }
    const cima = b.camadas.at(-1)!.eixo
    const [x0, y0, x1, y1] = cx
    contornar(ctx, [p.no(x0, y0, z), p.no(x1, y0, z), p.no(x1, y1, z), p.no(x0, y1, z)])
    ctx.fillStyle = css(cores.topo[cima])
    ctx.fill()
    ctx.strokeStyle = css(sombrear(cores.topo[cima], -0.3))
    ctx.lineWidth = 0.7
    ctx.stroke()
    imprimir(ctx, p, z, () => {
      ctx.font = `${tamanho}px ${fontes.mono}`
      ctx.textBaseline = 'middle'
      ctx.textAlign = 'left'
      ctx.fillStyle = cores.tinta
      ctx.fillText(b.texto, MARGEM + b.col, meio(b.linha))
    })
  }

  const alfa = Math.min(1, Math.max(0, (cam.sobe - 0.55) / 0.45)) * Math.min(1, cam.inclinacao * 1.5)
  if (alfa > 0) rotular(ctx, nomes, (bloco) => ancora(p, f.blocos[bloco]!, cam.sobe), cam.largura, cores, fontes.sans, alfa)
}

/** Onde fica cada nome na faixa acima da maquete. A fileira 0 é a mais perto dela. */
export type Nomes = {
  fileiras: number
  fonte: number
  alto: number
  postos: { bloco: number; texto: string; eixo: Eixo; fileira: number; dx: number; w: number }[]
}
type Item = Omit<Nomes['postos'][number], 'fileira' | 'dx'>

const VAO = 6
const PAD = 7
const reservaDe = (n: Nomes) => (n.postos.length ? n.fileiras * (n.alto + VAO) + 20 : 0)

/**
 * Arruma os nomes uma vez por tamanho, com a maquete parada e de pé. Durante o movimento cada nome
 * só acompanha o seu bloco, sem trocar de fileira.
 */
export function arrumarNomes(ctx: CanvasRenderingContext2D, f: Folha, largura: number, altura: number, nomeDe: (ids: string[]) => string, sans: string): Nomes {
  const fonte = largura < 480 ? 11 : 12.5
  const alto = Math.round(fonte * 1.75)
  ctx.save()
  ctx.font = `600 ${fonte}px ${sans}`
  const itens: Item[] = f.rotulos.map((r) => {
    const texto = nomeDe(r.ids)
    const eixo = f.blocos[r.bloco]!.camadas.filter((c) => r.ids.includes(c.id)).at(-1)!.eixo
    return { bloco: r.bloco, texto, eixo, w: Math.ceil(ctx.measureText(texto).width) + 2 * PAD + 4 }
  })
  ctx.restore()
  let nomes: Nomes = { fileiras: 1, fonte, alto, postos: [] }
  for (let volta = 0; volta < 4; volta++) {
    const p = projetar(f, { inclinacao: 1, giro: 0, sobe: 1, largura, altura }, nomes.fileiras * (alto + VAO) + 20)
    const ax = itens.map((i) => ancora(p, f.blocos[i.bloco]!, 1)[0])
    const postos = umaFileira(itens, ax, largura) ?? empilhar(itens, ax, largura)
    const usadas = Math.max(1, ...postos.map((q) => q.fileira + 1))
    const antes = nomes.fileiras
    nomes = { fileiras: Math.max(antes, usadas), fonte, alto, postos }
    if (usadas <= antes) break
  }
  return nomes
}

/**
 * Todos numa fileira só, na mesma ordem dos blocos da esquerda para a direita. Os fios dobram para
 * chegar ao nome e, como a ordem é a mesma, não se cruzam.
 */
function umaFileira(itens: Item[], ax: number[], largura: number): Nomes['postos'] | null {
  const VAO_X = 8
  const ordem = itens.map((_, i) => i).sort((a, b) => ax[a]! - ax[b]!)
  const total = ordem.reduce((s, i) => s + itens[i]!.w, 0) + VAO_X * (ordem.length - 1)
  if (total > largura - 8) return null
  const x = ordem.map((i) => ax[i]! - itens[i]!.w / 2)
  for (let k = 0; k < x.length; k++) x[k] = Math.max(x[k]!, k ? x[k - 1]! + itens[ordem[k - 1]!]!.w + VAO_X : 4)
  for (let k = x.length - 1; k >= 0; k--) x[k] = Math.min(x[k]!, k < x.length - 1 ? x[k + 1]! - VAO_X - itens[ordem[k]!]!.w : largura - 4 - itens[ordem[k]!]!.w)
  return ordem.map((i, k) => ({ ...itens[i]!, fileira: 0, dx: x[k]! - ax[i]! }))
}

/**
 * Fileira por fileira, de baixo para cima. Um nome só entra numa fileira se não cobrir o fio de quem
 * ainda vai subir, assim nenhum fio atravessa um nome.
 */
function empilhar(itens: Item[], ax: number[], largura: number): Nomes['postos'] {
  const resta = itens.map((_, i) => i)
  const postos: Nomes['postos'] = []
  for (let fileira = 0; resta.length; fileira++) {
    const nesta: { i: number; x: number; w: number }[] = []
    const ordem = [...resta].sort((a, b) => itens[a]!.w - itens[b]!.w)
    for (const i of ordem) {
      const { w } = itens[i]!
      const a = ax[i]!
      const outros = resta.filter((j) => j !== i && !nesta.some((q) => q.i === j)).map((j) => ax[j]!)
      const centro = a - w / 2
      const tentativas = [centro, 4, largura - 4 - w, ...outros.flatMap((o) => [o + 6, o - 6 - w]), ...nesta.flatMap((q) => [q.x + q.w + 6, q.x - w - 6])]
        .sort((x, y) => Math.abs(x - centro) - Math.abs(y - centro))
      const x = tentativas.find((x) =>
        x >= 4 && x + w <= largura - 4 && x <= a - 9 && x + w >= a + 9 &&
        !nesta.some((q) => x < q.x + q.w + 6 && q.x < x + w + 6) &&
        !outros.some((o) => o > x - 4 && o < x + w + 4))
      if (x !== undefined) nesta.push({ i, x, w })
    }
    if (!nesta.length) {
      const i = ordem[0]!
      const w = itens[i]!.w
      nesta.push({ i, x: Math.min(largura - 4 - w, Math.max(4, ax[i]! - w / 2)), w })
    }
    for (const q of nesta) {
      postos.push({ ...itens[q.i]!, fileira, dx: q.x - ax[q.i]! })
      resta.splice(resta.indexOf(q.i), 1)
    }
  }
  return postos
}

function rotular(ctx: CanvasRenderingContext2D, nomes: Nomes, ancoraDe: (bloco: number) => Ponto, largura: number, cores: Paleta, sans: string, alfa: number): void {
  const { fileiras, fonte, alto } = nomes
  ctx.save()
  ctx.globalAlpha = alfa
  const postos = nomes.postos.map((n) => {
    const [ax, ay] = ancoraDe(n.bloco)
    const x = Math.round(Math.min(largura - n.w - 4, Math.max(4, ax + n.dx)))
    const y = 10 + (fileiras - 1 - n.fileira) * (alto + VAO)
    return { ...n, ax, ay, x, y }
  })
  ctx.strokeStyle = cores.tinta
  ctx.fillStyle = cores.tinta
  ctx.lineWidth = 1
  for (const n of postos) {
    const fio = Math.round(Math.min(n.x + n.w - 6, Math.max(n.x + 6, n.ax))) + 0.5
    const reto = Math.round(n.ax) + 0.5
    const dobra = Math.min(n.ay - 2, n.y + alto + 16)
    ctx.beginPath()
    ctx.moveTo(reto, n.ay - 2)
    ctx.lineTo(reto, dobra)
    ctx.lineTo(fio, n.y + alto)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(n.ax, n.ay, 2.4, 0, 2 * Math.PI)
    ctx.fill()
  }
  ctx.font = `600 ${fonte}px ${sans}`
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  for (const n of postos) {
    ctx.fillStyle = css(cores.folha)
    ctx.fillRect(n.x, n.y, n.w, alto)
    ctx.strokeStyle = cores.traco[n.eixo]
    ctx.strokeRect(n.x + 0.5, n.y + 0.5, n.w - 1, alto - 1)
    ctx.fillStyle = cores.traco[n.eixo]
    ctx.fillRect(n.x, n.y, 4, alto)
    ctx.fillStyle = cores.tinta
    ctx.fillText(n.texto, n.x + 4 + PAD, n.y + alto / 2 + 0.5)
  }
  ctx.restore()
}
