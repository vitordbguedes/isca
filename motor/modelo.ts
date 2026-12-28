import pesosJson from './pesos.json' with { type: 'json' }
import type { Bi } from './tipos.ts'

/** Pesos aprendidos em modelo/treinar.py. Nada aqui é ajustado à mão. */
export type Pesos = {
  versao: string
  sinais: Record<string, number>
  combinacoes: Record<string, number>
  texto: { intercepto: number; peso: number; palavras: Record<string, number> }
  intercepto: number
  limiares: { confira: number; golpe: number }
}

export const PESOS = pesosJson as Pesos

const VAZIAS = /<[^<>]{1,40}>|\[[^[\]]{1,40}\]|\{\{?[^{}]{1,40}\}?\}|\((?:nome|numero|valor|data|dia|mes|telefone|codigo|cargo|seu nome)[^()]{0,40}\)/g
const ENDERECO = /(?:https?:\/\/)?(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/\S*)?/g

/** Palavras e pares de palavras que o modelo de texto enxerga. Marcas de preenchimento e endereços saem. */
export function termos(plano: string): string[] {
  const p = plano.replace(VAZIAS, ' ').replace(ENDERECO, ' ').replace(/\d[\d.,:/-]*/g, ' 0 ').match(/[a-z]+|0/g) ?? []
  const s = new Set<string>()
  p.forEach((x, i) => {
    if (x.length > 1 || x === '0') s.add(x)
    const y = p[i + 1]
    if (y) s.add(`${x} ${y}`)
  })
  return [...s].sort()
}

/** Regressão logística sobre termos presentes, com o vetor normalizado pelo tamanho. */
export function lerTexto(plano: string, pesos = PESOS): { z: number; termos: [string, number][] } {
  const vistos = termos(plano).flatMap((t): [string, number][] => {
    const w = pesos.texto.palavras[t]
    return w === undefined ? [] : [[t, w]]
  })
  const norma = Math.sqrt(vistos.length) || 1
  return { z: pesos.texto.intercepto + vistos.reduce((s, [, w]) => s + w, 0) / norma, termos: vistos.map(([t, w]) => [t, w / norma]) }
}

export const sigmoide = (z: number): number => 1 / (1 + Math.exp(-z))

export type Combinacao = { id: string; nome: Bi; tem: (ids: Set<string>) => boolean }

const algum = (ids: Set<string>, ...x: string[]): boolean => x.some((i) => ids.has(i))
const bi = (pt: string, en: string, es: string): Bi => ({ pt, en, es })

/** Um sinal sozinho aparece em mensagem honesta. O golpe costuma estar na combinação. */
export const COMBINACOES: Combinacao[] = [
  { id: 'ameaca+acao', nome: bi('Ameaça com saída imediata', 'Threat with an instant way out', 'Amenaza con salida inmediata'), tem: (s) => algum(s, 'ameaca', 'alarme', 'pendencia') && algum(s, 'abrir-link', 'dar-dados', 'dar-codigo', 'instalar') },
  { id: 'alarme+ligar', nome: bi('Susto com telefone pronto', 'Scare with a phone number ready', 'Susto con teléfono listo'), tem: (s) => s.has('alarme') && algum(s, 'ligar', 'responder') },
  { id: 'ganho+acao', nome: bi('Prêmio que pede algo antes', 'Prize that asks for something first', 'Premio que pide algo antes'), tem: (s) => algum(s, 'ganho', 'dinheiro-facil') && algum(s, 'pagar', 'dar-dados', 'dar-codigo', 'mudar-canal', 'ligar') },
  { id: 'familia+dinheiro', nome: bi('Parente com número novo e pressa', 'Relative with a new number and a rush', 'Pariente con número nuevo y prisa'), tem: (s) => algum(s, 'afeto', 'comocao', 'numero-novo') && algum(s, 'pagar', 'emprestar', 'devolver', 'mudar-canal') },
  { id: 'autoridade+acao', nome: bi('Autoridade que cobra na hora', 'Authority demanding action now', 'Autoridad que cobra en el momento'), tem: (s) => s.has('autoridade') && algum(s, 'pagar', 'ligar', 'dar-dados', 'dar-codigo', 'abrir-link', 'instalar') },
  { id: 'pressa+pagar', nome: bi('Pagamento com pressa', 'Rushed payment', 'Pago con prisa'), tem: (s) => algum(s, 'prazo', 'ameaca') && s.has('pagar') },
]
