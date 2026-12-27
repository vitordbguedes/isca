import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Bi } from '../../motor/tipos.ts'

export type Lingua = 'pt' | 'en'
type Valor = { l: Lingua; mudar: (l: Lingua) => void; t: (pt: string, en: string) => string; b: (x: Bi) => string; num: (n: number, casas?: number) => string; pct: (n: number, casas?: number) => string }

const Contexto = createContext<Valor | null>(null)

/** `?lang=` vem do portfólio. Depois vale a última escolha, que os sites da mesma origem dividem. */
function primeira(): Lingua {
  const q = new URLSearchParams(location.search).get('lang')
  let g: string | null = null
  try { g = localStorage.getItem('vg-lang') } catch { /* armazenamento bloqueado */ }
  const x = q ?? g ?? navigator.language.slice(0, 2)
  return x === 'pt' ? 'pt' : 'en'
}

export function ProvedorLingua({ children }: { children: ReactNode }) {
  const [l, setL] = useState<Lingua>(primeira)
  useEffect(() => {
    document.documentElement.lang = l === 'pt' ? 'pt-BR' : 'en'
    document.title = l === 'pt' ? 'Isca: leia a mensagem antes que ela leia você' : 'Isca: read the message before it reads you'
  }, [l])
  const mudar = (n: Lingua) => {
    setL(n)
    try { localStorage.setItem('vg-lang', n) } catch { /* segue sem guardar */ }
  }
  const num = (n: number, casas = 0) => n.toLocaleString(l === 'pt' ? 'pt-BR' : 'en-US', { minimumFractionDigits: casas, maximumFractionDigits: casas })
  const v: Valor = { l, mudar, t: (pt, en) => (l === 'pt' ? pt : en), b: (x) => x[l], num, pct: (n, casas = 0) => `${num(n * 100, casas)}%` }
  return <Contexto value={v}>{children}</Contexto>
}

export function useLingua(): Valor {
  const v = useContext(Contexto)
  if (!v) throw new Error('fora do provedor de língua')
  return v
}
