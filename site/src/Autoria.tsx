import { useLingua } from './lingua.tsx'

export const PORTFOLIO = 'https://vitordbguedes.github.io/vitor-guedes-portfolio/'
export const REPO = 'https://github.com/vitordbguedes/isca'
/** Repositório público desde 29/12/2026. Trocar para false esconde os links do código e dos documentos. */
export const REPO_ABERTO = true as boolean

/** Símbolo de autoria de Vitor Guedes. O desenho é o mesmo em todos os projetos. */
export function Simbolo({ lado = 22 }: { lado?: number }) {
  return <svg viewBox="0 0 100 100" width={lado} height={lado} fill="currentColor" aria-hidden="true"><path d="M23.07 10.26L50 86L66 48H97.96A48 48 0 1 1 23.07 10.26ZM38.52 3.39A48 48 0 0 1 66.32 4.86L51 50Z" /></svg>
}

export function Rodape() {
  const { t, l } = useLingua()
  return (
    <footer className="rodape">
      <div className="autoria">
        <a href={l === 'pt' ? PORTFOLIO : `${PORTFOLIO}${l}/`} aria-label="Vitor Guedes"><Simbolo lado={30} /><span>Vitor Guedes</span></a>
        <p>{t('© 2026 Vitor Guedes. Todos os direitos reservados.', '© 2026 Vitor Guedes. All rights reserved.', '© 2026 Vitor Guedes. Todos los derechos reservados.')}</p>
      </div>
      <p>{t('Construído com agentes de IA; a regra de negócio, a decisão de produto e a validação são minhas.', 'Built with AI agents; the business rules, product decisions and validation are mine.', 'Construido con agentes de IA; la regla de negocio, la decisión de producto y la validación son mías.')}</p>
      <p>{t('A Isca não é ligada a nenhum banco, empresa ou órgão citado. O nome deles aparece só para conferir endereços.', 'Isca is not linked to any bank, company or agency mentioned. Their names appear only to check addresses.', 'Isca no está vinculada a ningún banco, empresa u organismo citado. Sus nombres aparecen solo para comprobar direcciones.')}</p>
    </footer>
  )
}
