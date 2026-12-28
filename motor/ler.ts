import { lerLinks, marcasCitadas } from './dominios.ts'
import { GOLPES, reconhecer, type Golpe } from './golpes.ts'
import { COMBINACOES, lerTexto, PESOS, sigmoide, type Pesos } from './modelo.ts'
import { NADA_PEDE, PEDIDO_FORTE, REGRAS } from './sinais.ts'
import { aplanar, pareceportugues, unir, voltar, type Plano } from './texto.ts'
import type { Achado, Bi, Contexto, Eixo, Leitura, Nivel } from './tipos.ts'

const bi = (pt: string, en: string, es: string): Bi => ({ pt, en, es })

/**
 * O que a pessoa sabe e a mensagem não conta. Não há base pública para aprender estes valores:
 * são decisão de projeto, em log-chance, e estão documentados em docs/decisoes/0004.
 */
export const CONTEXTO = { desconhecido: 0.6, naoEsperava: 0.8, esperava: -0.8 }

export type LeituraCompleta = Leitura & {
  golpe: Golpe | null
  combinacoes: { id: string; nome: Bi; peso: number }[]
  /** Soma em log-chance: de onde saiu cada parte da conta. */
  conta: { base: number; sinais: number; combinacoes: number; texto: number; contexto: number; total: number }
  palavras: [string, number][]
}

/** Só as regras, sem peso. É o que o treino usa. */
export function sinaisDe(texto: string): { plano: Plano; ids: string[]; combinacoes: string[]; achados: Omit<Achado, 'peso'>[]; links: Leitura['links']; marcas: string[] } {
  const plano = aplanar(texto)
  const marcas = marcasCitadas(plano.texto)
  const links = lerLinks(texto, plano, marcas)
  const achados: Omit<Achado, 'peso'>[] = []
  for (const { achar, ...sinal } of REGRAS) {
    const a = achar({ p: plano, links, marcas })
    if (!a) continue
    const trechos = unir([...(a.original ?? []), ...(a.plano ?? []).map(([i, f]) => voltar(plano, texto, i, f))])
    achados.push({ ...sinal, trechos })
  }
  if (!achados.some((a) => a.eixo === 'pedido')) achados.push({ ...NADA_PEDE, trechos: [] })
  const ids = new Set(achados.map((x) => x.id))
  return { plano, ids: [...ids], combinacoes: COMBINACOES.filter((c) => c.tem(ids)).map((c) => c.id), achados, links, marcas: marcas.map((x) => x.nome) }
}

/** Pedidos que nunca são legítimos numa mensagem. Aqui a regra manda, não o modelo. */
function travar(s: Set<string>, imita: boolean): Bi | null {
  if (s.has('dar-codigo') && !s.has('protege-codigo')) return bi('Pede código ou senha. Nenhuma empresa precisa que você mande isso.', 'It asks for a code or password. No company needs you to send that.', 'Pide un código o una contraseña. Ninguna empresa necesita que usted envíe eso.')
  if (imita) return bi('O link usa o nome de uma marca, mas o endereço não é dela.', 'The link uses a brand name, but the address is not theirs.', 'El enlace usa el nombre de una marca, pero la dirección no es de ella.')
  if (s.has('instalar') && (s.has('ameaca') || s.has('alarme') || s.has('autoridade'))) return bi('Assusta e pede para instalar um programa. É assim que tomam o controle do aparelho.', 'It scares you and asks you to install software. That is how they take over a device.', 'Asusta y pide instalar un programa. Así toman el control del aparato.')
  return null
}

export function ler(texto: string, contexto: Contexto = {}, pesos: Pesos = PESOS): LeituraCompleta {
  const s = sinaisDe(texto)
  const ids = new Set(s.ids)
  const achados: Achado[] = s.achados.map((a) => ({ ...a, peso: pesos.sinais[a.id] ?? 0 }))
  const combinacoes = COMBINACOES.filter((c) => s.combinacoes.includes(c.id)).map((c) => ({ id: c.id, nome: c.nome, peso: pesos.combinacoes[c.id] ?? 0 }))
  const t = lerTexto(s.plano.texto, pesos)
  const ctx = (contexto.remetente === 'desconhecido' ? CONTEXTO.desconhecido : 0) + (contexto.esperava === 'nao' ? CONTEXTO.naoEsperava : contexto.esperava === 'sim' ? CONTEXTO.esperava : 0)
  const conta = { base: pesos.intercepto, sinais: achados.reduce((x, a) => x + a.peso, 0), combinacoes: combinacoes.reduce((x, c) => x + c.peso, 0), texto: pesos.texto.peso * t.z, contexto: ctx, total: 0 }
  conta.total = conta.base + conta.sinais + conta.combinacoes + conta.texto + conta.contexto
  const chance = sigmoide(conta.total)

  const imita = s.links.some((l) => l.situacao === 'imita')
  const trava = travar(ids, imita)
  let nivel: Nivel = chance >= pesos.limiares.golpe ? 'golpe' : chance >= pesos.limiares.confira ? 'confira' : 'sem-sinal'
  if (trava) nivel = 'golpe'
  // Contexto bom não apaga pedido perigoso: na dúvida, a leitura sobe e nunca desce.
  else if (nivel === 'sem-sinal' && (s.links.some((l) => l.situacao === 'outra-marca') || ids.has('numero-novo') || ids.has('devolver'))) nivel = 'confira'

  const forca = (eixo: Eixo): number => {
    const x = achados.filter((a) => a.eixo === eixo && a.sentido === 'contra').reduce((v, a) => v + pesoDesenho(a), 0)
    const f = achados.filter((a) => a.eixo === eixo && a.sentido === 'favor').reduce((v, a) => v + Math.max(-a.peso, 0.25), 0)
    return Math.max(0, 1 - Math.exp(-(x - f) / 1.4))
  }
  return {
    texto, nivel, chance, achados, combinacoes, links: s.links, marcas: s.marcas, trava, conta, palavras: t.termos,
    golpe: nivel === 'sem-sinal' ? null : reconhecer(s.plano.texto, ids),
    eixos: { pressao: forca('pressao'), pedido: forca('pedido'), prova: forca('prova') },
    legivel: pareceportugues(s.plano.texto),
  }
}

// O modelo não aprende peso de endereço, porque a base pública esconde os links. Aqui ele só serve para o desenho.
const PISO: Record<string, number> = { 'imita-marca': 3, 'outra-marca': 1.6, 'link-escondido': 0.9 }

/** Quanto um sinal contra pesa no desenho: o peso aprendido, ou o piso quando o modelo não aprende aquele sinal. */
export const pesoDesenho = (a: Achado): number => Math.max(a.peso, PISO[a.id] ?? 0.25)

export const pedeAlgo = (l: Leitura): boolean => l.achados.some((a) => PEDIDO_FORTE.includes(a.id))
export { GOLPES }
