import { useEffect, useState } from 'react'
import { Autoria, FaixaAutoral } from './Assinatura.tsx'
import { Cai } from './Cai.tsx'
import { Envia } from './Envia.tsx'
import { Leitor } from './Leitor.tsx'
import { LINGUAS, useLingua, type Lingua } from './lingua.tsx'
import { Maquete } from './Maquete.tsx'

type Pagina = 'ler' | 'cai' | 'envia'

function paginaDe(hash: string): Pagina {
  const h = hash.replace(/^#\/?/, '')
  if (h === 'cai') return 'cai'
  if (h === 'envia') return 'envia'
  return 'ler'
}

export function App() {
  const { t, l, mudar } = useLingua()
  const [pagina, setPagina] = useState<Pagina>(() => paginaDe(location.hash))

  useEffect(() => {
    const sync = () => setPagina(paginaDe(location.hash))
    addEventListener('hashchange', sync)
    return () => removeEventListener('hashchange', sync)
  }, [])

  return (
    <>
      <a className="pular" href="#conteudo">{t('Pular para o conteúdo', 'Skip to content', 'Saltar al contenido')}</a>
      <header className="topo">
        <div className="marca">
          <a className="portfolio" href="https://vitordbguedes.github.io/vitor-guedes-portfolio/">{t('Portfólio', 'Portfolio', 'Portafolio')}</a>
          <p className="nome-linha">
            <span className="nome">Isca</span>
            <Autoria />
          </p>
        </div>
        <div className="lang" role="group" aria-label={t('Idioma', 'Language', 'Idioma')}>
          {LINGUAS.map((id: Lingua) => (
            <button key={id} type="button" className={l === id ? 'on' : undefined} aria-pressed={l === id} onClick={() => mudar(id)}>
              {id.toUpperCase()}
            </button>
          ))}
        </div>
      </header>
      {pagina === 'ler' && <p className="lema">{t('Cole uma mensagem em português do Brasil. A Isca mostra como ela empurra, o que ela pede e o que dá para conferir.', 'Paste a message in Brazilian Portuguese. Isca shows how it pushes, what it asks for and what can be checked.', 'Pegue un mensaje en portugués de Brasil. Isca muestra cómo empuja, qué pide y qué se puede comprobar.')}</p>}
      {pagina === 'ler' && <Maquete />}
      <nav className="abas" aria-label={t('Páginas', 'Pages', 'Páginas')}>
        <a href="#/" aria-current={pagina === 'ler' ? 'page' : undefined}>{t('Ler mensagem', 'Read a message', 'Leer un mensaje')}</a>
        <a href="#/cai" aria-current={pagina === 'cai' ? 'page' : undefined}>{t('Já caí, e agora?', 'I already fell for it', 'Ya caí, ¿y ahora?')}</a>
        <a href="#/envia" aria-current={pagina === 'envia' ? 'page' : undefined}>{t('Para quem envia', 'For people who send', 'Para quien envía')}</a>
      </nav>
      <main id="conteudo">
        {pagina === 'cai' ? <Cai /> : pagina === 'envia' ? <Envia /> : <Leitor />}
      </main>
      <footer className="rodape">
        <p>{t('A leitura acontece no seu aparelho. A Isca lê mensagens em português do Brasil. A interface abre em português, inglês e espanhol.', 'The reading happens on your device. Isca reads messages in Brazilian Portuguese. The interface opens in Portuguese, English and Spanish.', 'La lectura ocurre en su aparato. Isca lee mensajes en portugués de Brasil. La interfaz abre en portugués, inglés y español.')}</p>
        <FaixaAutoral />
      </footer>
    </>
  )
}
