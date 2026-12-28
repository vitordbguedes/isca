import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Bi } from '../../motor/tipos.ts'

export type Lingua = 'pt' | 'en' | 'es'
type Valor = { l: Lingua; mudar: (l: Lingua) => void; t: (pt: string, en: string, es: string) => string; b: (x: Bi) => string; num: (n: number, casas?: number) => string; pct: (n: number, casas?: number) => string }

const Contexto = createContext<Valor | null>(null)
const LINGUAS: Lingua[] = ['pt', 'en', 'es']

function ehLingua(x: string | null): x is Lingua {
  return x === 'pt' || x === 'en' || x === 'es'
}

/** `?lang=` vem do portfólio. Depois vale a última escolha, que os sites da mesma origem dividem. Sem escolha, português. */
function primeira(): Lingua {
  const q = new URLSearchParams(location.search).get('lang')
  if (ehLingua(q)) {
    try { localStorage.setItem('vg-lang', q) } catch { /* armazenamento bloqueado */ }
    return q
  }
  // O portfólio também fala italiano e francês; aqui a língua mais próxima é o inglês.
  if (q === 'it' || q === 'fr') return 'en'
  let g: string | null = null
  try { g = localStorage.getItem('vg-lang') } catch { /* armazenamento bloqueado */ }
  return ehLingua(g) ? g : 'pt'
}

const TITULO: Record<Lingua, string> = {
  pt: 'Isca: leia a mensagem antes que ela leia você',
  en: 'Isca: read the message before it reads you',
  es: 'Isca: lea el mensaje antes de que el mensaje lo lea a usted',
}

const HTML_LANG: Record<Lingua, string> = { pt: 'pt-BR', en: 'en', es: 'es' }
const LOCALE: Record<Lingua, string> = { pt: 'pt-BR', en: 'en-US', es: 'es' }

export function ProvedorLingua({ children }: { children: ReactNode }) {
  const [l, setL] = useState<Lingua>(primeira)
  useEffect(() => {
    document.documentElement.lang = HTML_LANG[l]
    document.title = TITULO[l]
    const meta = document.querySelector('meta[name="description"]')
    if (meta) {
      meta.setAttribute('content', l === 'pt'
        ? 'Cole uma mensagem suspeita. A Isca mostra como ela empurra, o que ela pede e o que dá para conferir. O texto não sai do seu aparelho.'
        : l === 'es'
          ? 'Pegue un mensaje sospechoso. Isca muestra cómo empuja, qué pide y qué se puede comprobar. El texto no sale de su aparato.'
          : 'Paste a suspicious message. Isca shows how it pushes, what it asks for and what can be checked. The text never leaves your device.')
    }
  }, [l])
  const mudar = (n: Lingua) => {
    setL(n)
    try { localStorage.setItem('vg-lang', n) } catch { /* segue sem guardar */ }
    const u = new URL(location.href)
    u.searchParams.set('lang', n)
    history.replaceState(null, '', `${u.pathname}${u.search}${u.hash}`)
  }
  const num = (n: number, casas = 0) => n.toLocaleString(LOCALE[l], { minimumFractionDigits: casas, maximumFractionDigits: casas })
  const v: Valor = { l, mudar, t: (pt, en, es) => (l === 'pt' ? pt : l === 'es' ? es : en), b: (x) => x[l], num, pct: (n, casas = 0) => `${num(n * 100, casas)}%` }
  return <Contexto value={v}>{children}</Contexto>
}

export function useLingua(): Valor {
  const v = useContext(Contexto)
  if (!v) throw new Error('fora do provedor de língua')
  return v
}

export { LINGUAS }
