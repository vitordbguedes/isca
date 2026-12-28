import { useLingua } from './lingua.tsx'

const PORTFOLIO = 'https://vitordbguedes.github.io/vitor-guedes-portfolio/'
const LINKEDIN = 'https://www.linkedin.com/in/vitormbguedes'

/** Lettering da assinatura: Instrument Serif, V em itálico e estrela azul. */
export function Selo({ cheio = false }: { cheio?: boolean }) {
  return (
    <span className="selo" aria-label={cheio ? 'Vitor Guedes' : 'Vitor'}>
      <i>V</i>itor{cheio && ' Guedes'}
      <sup aria-hidden="true">✦</sup>
    </span>
  )
}

export function Autoria() {
  const { t } = useLingua()
  return (
    <a className="autoria" href={PORTFOLIO} target="_blank" rel="noopener">
      {t('por', 'by', 'de')} <Selo />
    </a>
  )
}

export function FaixaAutoral() {
  const { t } = useLingua()
  return (
    <div className="faixa-autoral">
      <a className="faixa-selo" href={PORTFOLIO} target="_blank" rel="noopener">
        <Selo cheio />
      </a>
      <p className="faixa-copy">
        {t(
          '© 2026 Vitor Guedes · Isca, projeto autoral. Todos os direitos reservados.',
          '© 2026 Vitor Guedes · Isca, an original project. All rights reserved.',
          '© 2026 Vitor Guedes · Isca, proyecto de autoría propia. Todos los derechos reservados.',
        )}
      </p>
      <p className="faixa-links">
        <a href={PORTFOLIO} target="_blank" rel="noopener">{t('Portfólio', 'Portfolio', 'Portafolio')} ↗</a>
        <a href={LINKEDIN} target="_blank" rel="noopener">LinkedIn ↗</a>
      </p>
    </div>
  )
}
