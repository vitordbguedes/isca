import type { Trecho } from './tipos.ts'

/**
 * Letras de outros alfabetos que passam por letras latinas. Golpe usa isso para furar filtro
 * e para fazer um endereço falso parecer o verdadeiro.
 */
const SOSIAS: Record<string, string> = {
  'а': 'a', 'е': 'e', 'о': 'o', 'р': 'p', 'с': 'c', 'у': 'y', 'х': 'x', 'і': 'i', 'ј': 'j', 'ѕ': 's', 'ԁ': 'd', 'ɡ': 'g',
  'һ': 'h', 'к': 'k', 'м': 'm', 'н': 'h', 'т': 't', 'в': 'b', 'г': 'r', 'п': 'n', 'ь': 'b', 'α': 'a', 'ο': 'o', 'ν': 'v',
  'ρ': 'p', 'τ': 't', 'υ': 'u', 'ι': 'i', 'κ': 'k', 'ε': 'e', 'ı': 'i', 'ł': 'l', 'ø': 'o', 'đ': 'd', 'ß': 'ss',
}
const INVISIVEL = /[\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180e\u200b-\u200f\u202a-\u202e\u2060-\u2064\u206a-\u206f\ufeff]/
const LETRA_ESTRANHA = /[\u0370-\u03ff\u0400-\u052f\u0251-\u02af]/

export type Plano = {
  /** Texto em minúsculas, sem acento, sem letra disfarçada. As regras leem este. */
  texto: string
  /** Para cada posição de `texto`, a posição no original. */
  mapa: number[]
  sosias: number
  invisiveis: number
  /** Trechos com letras separadas por espaço ("B L O Q U E A D A"). */
  espacadas: Trecho[]
}

export function dobrar(c: string): string {
  let s = ''
  for (const d of c.normalize('NFKD')) {
    if (/\p{M}/u.test(d)) continue
    const l = d.toLowerCase()
    s += SOSIAS[l] ?? l
  }
  return s
}

/** Achata o texto sem perder o caminho de volta para o original. */
export function aplanar(original: string): Plano {
  let texto = ''
  const mapa: number[] = []
  let sosias = 0
  let invisiveis = 0
  let i = 0
  for (const c of original) {
    const aqui = i
    i += c.length
    if (INVISIVEL.test(c)) {
      invisiveis++
      continue
    }
    if (LETRA_ESTRANHA.test(c)) sosias++
    const d = c === '_' ? ' ' : /\s/.test(c) ? ' ' : /[\u2018\u2019\u00b4`]/.test(c) ? "'" : /[\u201c\u201d]/.test(c) ? '"' : dobrar(c)
    for (const x of d) {
      texto += x
      for (let k = 0; k < x.length; k++) mapa.push(aqui)
    }
  }
  const espacadas: Trecho[] = []
  const junto = juntarEspacadas(texto, mapa, original, espacadas)
  return { texto: junto.texto, mapa: junto.mapa, sosias, invisiveis, espacadas }
}

/** "I T A U" vira "itau". Precisa de quatro letras soltas em seguida para não juntar "a e o". */
function juntarEspacadas(texto: string, mapa: number[], original: string, achadas: Trecho[]): { texto: string; mapa: number[] } {
  const re = /(?<![a-z0-9])(?:[a-z] ){3,}[a-z](?![a-z0-9])/g
  let fim = 0
  let t = ''
  const m: number[] = []
  for (const g of texto.matchAll(re)) {
    t += texto.slice(fim, g.index)
    m.push(...mapa.slice(fim, g.index))
    for (let k = 0; k < g[0].length; k += 2) {
      t += g[0][k]
      m.push(mapa[g.index + k] as number)
    }
    fim = g.index + g[0].length
    achadas.push({ inicio: mapa[g.index] as number, fim: fimNoOriginal(mapa, fim, original) })
  }
  return { texto: t + texto.slice(fim), mapa: m.concat(mapa.slice(fim)) }
}

function fimNoOriginal(mapa: number[], fim: number, original: string): number {
  const ultimo = mapa[fim - 1]
  if (ultimo === undefined) return original.length
  const c = original.codePointAt(ultimo)
  return ultimo + (c !== undefined && c > 0xffff ? 2 : 1)
}

/** Leva um trecho do texto achatado de volta ao original. */
export function voltar(p: Plano, original: string, inicio: number, fim: number): Trecho {
  return { inicio: p.mapa[inicio] ?? 0, fim: fimNoOriginal(p.mapa, fim, original) }
}

/** Junta trechos que se tocam, para o destaque não sair picado. */
export function unir(trechos: Trecho[]): Trecho[] {
  const r: Trecho[] = []
  for (const t of [...trechos].sort((a, b) => a.inicio - b.inicio || a.fim - b.fim)) {
    const u = r.at(-1)
    if (u && t.inicio <= u.fim) u.fim = Math.max(u.fim, t.fim)
    else r.push({ ...t })
  }
  return r
}

const PT = new Set('a o e de da do que em para com um uma os as no na se por mais sua seu voce nao foi esta sao pelo ate ola oi bom boa dia tem ja aqui hoje agora meu minha te eu ao dos das conta pagamento codigo compra pedido link clique acesse cliente entrega valor evite obrigado obrigada mensagem'.split(' '))

/** Mede se dá para ler: o motor só entende português. */
export function pareceportugues(plano: string): boolean {
  const p = plano.match(/[a-z]+/g) ?? []
  if (p.length < 3) return false
  const n = p.filter((x) => PT.has(x)).length
  return n / p.length >= (p.length < 8 ? 0.12 : 0.16)
}
