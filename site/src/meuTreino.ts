import type { Bi } from '../../motor/tipos.ts'

export type Pergunta = { id: string; golpe: boolean; texto: string; origem?: Bi; en?: string; es?: string; porque?: Bi }
export const MAX_MENSAGENS = 12
export const MAX_LETRAS = 500

/** O treino de quem acessa vai inteiro no endereço, depois do #. Essa parte o navegador não manda para servidor nenhum. */
export function empacotar(lista: Pergunta[]): string {
  const bytes = new TextEncoder().encode(JSON.stringify(lista.map((p) => [p.golpe ? 1 : 0, p.texto])))
  return btoa(Array.from(bytes, (x) => String.fromCharCode(x)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** Link quebrado ou mexido devolve null, e a página abre o treino pronto. */
export function desempacotar(hash: string): Pergunta[] | null {
  const m = /[?&]t=([\w-]+)/.exec(hash)
  if (!m) return null
  try {
    const bruto = atob((m[1] as string).replace(/-/g, '+').replace(/_/g, '/'))
    const lista: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bruto, (c) => c.charCodeAt(0))))
    if (!Array.isArray(lista)) return null
    const boas = lista.slice(0, MAX_MENSAGENS).flatMap((x: unknown, i): Pergunta[] => (Array.isArray(x) && typeof x[1] === 'string' && x[1].trim() ? [{ id: `m${i}`, golpe: x[0] === 1, texto: x[1].slice(0, MAX_LETRAS) }] : []))
    return boas.length ? boas : null
  } catch {
    return null
  }
}
