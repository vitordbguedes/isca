import { useMemo, type ReactNode } from 'react'
import type { Achado } from '../../motor/tipos.ts'

type Pedaco = { inicio: number; fim: number; ids: string[]; tipos: Set<string> }

/** Corta o texto nas bordas de cada trecho. Trechos sobrepostos dividem o mesmo pedaço. */
export function pedacos(texto: string, achados: Achado[]): Pedaco[] {
  const bordas = new Set([0, texto.length])
  const marcas = achados.flatMap((a) => a.trechos.map((t) => ({ ...t, id: a.id, tipo: a.sentido === 'favor' ? 'favor' : a.eixo })))
  for (const m of marcas) bordas.add(Math.min(m.inicio, texto.length)).add(Math.min(m.fim, texto.length))
  const b = [...bordas].sort((x, y) => x - y)
  return b.slice(0, -1).map((inicio, i) => {
    const fim = b[i + 1] as number
    const m = marcas.filter((x) => x.inicio <= inicio && x.fim >= fim)
    return { inicio, fim, ids: [...new Set(m.map((x) => x.id))], tipos: new Set(m.map((x) => x.tipo)) }
  })
}

/** O texto com as marcas. Cada eixo tem um traço próprio, para a cor nunca ser a única pista. */
export function Anotada({ texto, achados, foco, semPressao }: { texto: string; achados: Achado[]; foco?: string | null; semPressao?: boolean }) {
  const ps = useMemo(() => pedacos(texto, achados), [texto, achados])
  return ps.map((p): ReactNode => {
    const s = texto.slice(p.inicio, p.fim)
    if (!p.ids.length) return s
    const classe = ['m', ...[...p.tipos].map((t) => `m-${t}`), foco && p.ids.includes(foco) ? 'm-foco' : '', semPressao && p.tipos.has('pressao') && !p.tipos.has('pedido') ? 'm-some' : ''].filter(Boolean).join(' ')
    return <mark key={p.inicio} className={classe}>{s}</mark>
  })
}
