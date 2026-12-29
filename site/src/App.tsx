import { useEffect, useState } from 'react'
import { PORTFOLIO, REPO, REPO_ABERTO, Rodape, Simbolo } from './Autoria.tsx'
import { Cai } from './Cai.tsx'
import { Estudo } from './Estudo.tsx'
import { Leitor } from './Leitor.tsx'
import { LINGUAS, useLingua } from './lingua.tsx'
import { Marcas } from './Marcas.tsx'
import { Treino } from './Treino.tsx'

const PAGINAS = ['ler', 'cai', 'marcas', 'treino', 'estudo'] as const
type Pagina = (typeof PAGINAS)[number]

function paginaDe(hash: string): Pagina {
  const h = hash.replace(/^#\/?/, '')
  // `envia` era o endereço antigo da página de marcas.
  return h === 'envia' ? 'marcas' : (PAGINAS.find((p) => p === h) ?? 'ler')
}

export function App() {
  const { t, l, mudar } = useLingua()
  const [pagina, setPagina] = useState<Pagina>(() => paginaDe(location.hash))
  useEffect(() => {
    const sync = () => {
      if (location.hash === '#conteudo') return
      setPagina(paginaDe(location.hash))
      scrollTo(0, 0)
    }
    addEventListener('hashchange', sync)
    return () => removeEventListener('hashchange', sync)
  }, [])
  const nomes: Record<Pagina, string> = { ler: t('Ler', 'Read', 'Leer'), cai: t('Já caí', 'I fell for it', 'Ya caí'), marcas: t('Marcas', 'Brands', 'Marcas'), treino: t('Treino', 'Training', 'Práctica'), estudo: t('Evidência', 'Evidence', 'Evidencia') }
  return (
    <>
      <a className="pular" href="#conteudo" onClick={(e) => { e.preventDefault(); document.getElementById('conteudo')?.focus() }}>{t('Pular para o conteúdo', 'Skip to content', 'Saltar al contenido')}</a>
      <header className="topo">
        <a className="volta" href={l === 'pt' ? PORTFOLIO : `${PORTFOLIO}${l}/`}><Simbolo lado={24} /><span>Vitor Guedes</span></a>
        <nav className="abas" aria-label={t('Páginas', 'Pages', 'Páginas')}>
          {PAGINAS.map((p) => <a key={p} href={p === 'ler' ? '#/' : `#/${p}`} aria-current={pagina === p ? 'page' : undefined}>{nomes[p]}</a>)}
        </nav>
        <div className="lado">
          <div className="lang" role="group" aria-label={t('Idioma', 'Language', 'Idioma')}>
            {LINGUAS.map((id) => <button key={id} type="button" aria-pressed={l === id} onClick={() => mudar(id)}>{id.toUpperCase()}</button>)}
          </div>
          {REPO_ABERTO && <a className="codigo" href={REPO}>{t('Código', 'Code', 'Código')}</a>}
        </div>
      </header>
      <main id="conteudo" tabIndex={-1}>
        {pagina === 'cai' ? <Cai /> : pagina === 'marcas' ? <Marcas /> : pagina === 'treino' ? <Treino /> : pagina === 'estudo' ? <Estudo /> : <Leitor />}
      </main>
      <Rodape />
    </>
  )
}

export function Autor() {
  const { t } = useLingua()
  return <p className="autor"><Simbolo lado={16} /> {t('Projeto de Vitor Guedes', 'A project by Vitor Guedes', 'Proyecto de Vitor Guedes')}</p>
}
