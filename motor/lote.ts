import { ler } from './ler.ts'
import { revisar } from './revisar.ts'
import type { Nivel } from './tipos.ts'

export type Linha = { mensagem: string; volume: number }
export type LinhaRevista = Linha & { antes: Nivel; notaAntes: number; depois: Nivel; notaDepois: number; sugestao: string; trocas: number }

/** Lê CSV com vírgula ou ponto e vírgula, com ou sem aspas. Sem cabeçalho conhecido, cada linha é uma mensagem. */
export function lerLote(csv: string): Linha[] {
  const bruto = csv.replace(/^\uFEFF/, '')
  const primeira = bruto.split(/\r?\n/, 1)[0] ?? ''
  const temCabecalho = /(^|[;,"])\s*(mensagem|texto|message|mensaje)\s*($|[;,"])/i.test(primeira)
  if (!temCabecalho) return bruto.split(/\r?\n/).map((m) => m.trim().replace(/^"(.*)"$/, '$1').replaceAll('""', '"')).filter(Boolean).map((mensagem) => ({ mensagem, volume: 1 }))
  const sep = (primeira.match(/;/g)?.length ?? 0) >= (primeira.match(/,/g)?.length ?? 0) ? ';' : ','
  const linhas: string[][] = [[]]
  let campo = ''
  let aspas = false
  for (let i = 0; i < bruto.length; i++) {
    const c = bruto[i] as string
    if (aspas) {
      if (c === '"' && bruto[i + 1] === '"') { campo += '"'; i++ } else if (c === '"') aspas = false
      else campo += c
    } else if (c === '"') aspas = true
    else if (c === sep || c === '\n') {
      (linhas.at(-1) as string[]).push(campo.trim())
      campo = ''
      if (c === '\n') linhas.push([])
    } else if (c !== '\r') campo += c
  }
  (linhas.at(-1) as string[]).push(campo.trim())
  const cab = (linhas.shift() as string[]).map((x) => x.toLowerCase())
  const iM = cab.findIndex((x) => /^(mensagem|texto|message|mensaje)$/.test(x))
  const iV = cab.findIndex((x) => /^(volume|envios|sends|envíos)$/.test(x))
  return linhas.filter((l) => l[iM]).map((l) => ({ mensagem: l[iM] as string, volume: Math.max(0, Number((l[iV] ?? '1').replace(/\D/g, '')) || (iV < 0 ? 1 : 0)) }))
}

export function revisarLote(linhas: Linha[]): LinhaRevista[] {
  return linhas.map((l) => {
    const r = revisar(l.mensagem)
    return { ...l, antes: r.antes.nivel, notaAntes: Math.round(r.antes.chance * 100), depois: r.depois.nivel, notaDepois: Math.round(r.depois.chance * 100), sugestao: r.texto, trocas: r.trocas.length }
  })
}

export function resumo(rs: LinhaRevista[]) {
  const soma = (f: (r: LinhaRevista) => boolean) => rs.filter(f).reduce((s, r) => s + r.volume, 0)
  return { mensagens: rs.length, envios: soma(() => true), alertaAntes: rs.filter((r) => r.antes !== 'sem-sinal').length, alertaDepois: rs.filter((r) => r.depois !== 'sem-sinal').length, enviosAntes: soma((r) => r.antes !== 'sem-sinal'), enviosDepois: soma((r) => r.depois !== 'sem-sinal') }
}

/** Planilha executa célula que começa com =, +, - ou @. O apóstrofo faz ela ler como texto. */
const celula = (x: string | number) => { const s = String(x); return `"${(/^[=+\-@\t]/.test(s) && typeof x === 'string' ? `'${s}` : s).replaceAll('"', '""')}"` }
export function exportar(rs: LinhaRevista[]): string {
  return '\uFEFF' + [['mensagem', 'volume', 'leitura_antes', 'nota_antes', 'leitura_depois', 'nota_depois', 'sugestao'], ...rs.map((r) => [r.mensagem, r.volume, r.antes, r.notaAntes, r.depois, r.notaDepois, r.sugestao])].map((l) => l.map(celula).join(';')).join('\r\n')
}

/** Para barrar no CI: devolve as mensagens acima do limite. */
export const reprovadas = (linhas: Linha[], limite: number) => linhas.map((l) => ({ ...l, nota: Math.round(ler(l.mensagem).chance * 100) })).filter((l) => l.nota >= limite)
