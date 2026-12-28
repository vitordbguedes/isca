import { useMemo, useState } from 'react'
import { agenda, CONFERIDO_EM, diasEntre, limiteMed, plano, SITUACOES, textos, type Caso, type Quando, type Situacao } from '../../motor/plano.ts'
import { useCopia } from './Leitor.tsx'
import { useLingua } from './lingua.tsx'

const hojeLocal = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10) }

function Pronto({ nome, texto }: { nome: string; texto: string }) {
  const { t } = useLingua()
  const [ok, copiar] = useCopia()
  return <article className="pronto"><h3>{nome}</h3><p lang="pt-BR">{texto}</p><button type="button" onClick={() => copiar(texto)} aria-label={`${t('Copiar', 'Copy', 'Copiar')}: ${nome}`}>{ok ? t('Copiado', 'Copied', 'Copiado') : t('Copiar', 'Copy', 'Copiar')}</button></article>
}

export function Cai() {
  const { t, b, l, num } = useLingua()
  const hoje = hojeLocal()
  const [s, setS] = useState<Situacao[]>(['pix'])
  const [c, setC] = useState<Caso>({ data: hoje })
  const [feitos, setFeitos] = useState<string[]>([])
  const passos = useMemo(() => plano(s), [s])
  const tem = (x: Situacao) => s.includes(x)
  const limite = c.data ? limiteMed(c.data) : null
  const faltam = limite ? diasEntre(hoje, limite) : null
  const data = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString(l === 'pt' ? 'pt-BR' : l, { day: 'numeric', month: 'long', year: 'numeric' })
  const quando: Record<Quando, string> = { agora: t('Agora, nos próximos minutos', 'Now, in the next few minutes', 'Ahora, en los próximos minutos'), hoje: t('Ainda hoje', 'Today', 'Hoy mismo'), semana: t('Nesta semana', 'This week', 'Esta semana') }
  const muda = (k: keyof Caso) => (e: { target: { value: string } }) => setC({ ...c, [k]: e.target.value })
  const baixar = () => {
    const u = URL.createObjectURL(new Blob([agenda(c.data as string, hoje)], { type: 'text/calendar' }))
    const a = Object.assign(document.createElement('a'), { href: u, download: 'isca-prazos.ics' })
    a.click()
    setTimeout(() => URL.revokeObjectURL(u), 1000)
  }
  return (
    <div className="pagina">
      <h1>{t('Já caí, e agora?', 'I fell for it. What now?', 'Ya caí, ¿y ahora?')}</h1>
      <p className="abertura">{t('A culpa é de quem aplicou o golpe. Marque o que aconteceu e siga na ordem.', 'The blame belongs to whoever ran the scam. Mark what happened and follow the order.', 'La culpa es de quien hizo el fraude. Marque lo que pasó y siga el orden.')}</p>
      <fieldset className="situacoes">
        <legend>{t('O que aconteceu?', 'What happened?', '¿Qué pasó?')}</legend>
        {SITUACOES.map((x) => <label key={x.id}><input type="checkbox" checked={tem(x.id)} onChange={() => setS(tem(x.id) ? s.filter((y) => y !== x.id) : [...s, x.id])} /><span>{b(x.nome)}</span></label>)}
      </fieldset>
      {tem('pix') && (
        <div className="painel prazo" data-testid="prazo">
          <label>{t('Dia do Pix', 'Date of the Pix', 'Día del Pix')}<input type="date" max={hoje} value={c.data ?? ''} onChange={muda('data')} /></label>
          {limite && faltam !== null && (faltam >= 0
            ? <p><b>{num(faltam)}</b> {t(`dias para contestar. O último é ${data(limite)}.`, `days left to dispute it. The last one is ${data(limite)}.`, `días para impugnar. El último es ${data(limite)}.`)}</p>
            : <p>{t('O prazo de 80 dias passou. Registre o boletim e fale com o banco mesmo assim.', 'The 80-day limit has passed. File the report and contact the bank anyway.', 'El plazo de 80 días pasó. Registre la denuncia y hable con el banco de todos modos.')}</p>)}
          {faltam !== null && faltam >= 0 && <button type="button" onClick={baixar}>{t('Pôr os prazos no calendário', 'Add deadlines to my calendar', 'Poner los plazos en el calendario')}</button>}
        </div>
      )}
      {(['agora', 'hoje', 'semana'] as Quando[]).map((q) => {
        const ps = passos.filter((p) => p.quando === q)
        return ps.length > 0 && (
          <section key={q} className={`etapa etapa-${q}`}>
            <h2>{quando[q]}</h2>
            <ol>
              {ps.map((p) => (
                <li key={p.id} className={feitos.includes(p.id) ? 'feito' : ''}>
                  <label><input type="checkbox" checked={feitos.includes(p.id)} onChange={() => setFeitos(feitos.includes(p.id) ? feitos.filter((x) => x !== p.id) : [...feitos, p.id])} /><strong>{b(p.faca)}</strong></label>
                  <p>{b(p.detalhe)}{p.fonte && <> <a href={p.fonte.url} rel="noopener">{p.fonte.nome}</a></>}</p>
                </li>
              ))}
            </ol>
          </section>
        )
      })}
      <section>
        <h2>{t('Textos prontos', 'Ready-made texts', 'Textos listos')}</h2>
        <p>{t('Preencha o que lembrar. Nada é guardado nem enviado.', 'Fill in what you remember. Nothing is stored or sent. The texts are in Portuguese because the bank and the police are in Brazil.', 'Complete lo que recuerde. Nada se guarda ni se envía. Los textos están en portugués porque el banco y la policía están en Brasil.')}</p>
        <div className="caso">
          {tem('pix') && <><label>{t('Valor', 'Amount', 'Valor')}<input inputMode="decimal" placeholder="1.450,00" value={c.valor ?? ''} onChange={muda('valor')} /></label>
          <label>{t('Quem recebeu', 'Recipient', 'Quién recibió')}<input value={c.recebedor ?? ''} onChange={muda('recebedor')} autoComplete="off" /></label></>}
          {!tem('pix') && <label>{t('Dia', 'Date', 'Día')}<input type="date" max={hoje} value={c.data ?? ''} onChange={muda('data')} /></label>}
          <label>{t('Hora', 'Time', 'Hora')}<input type="time" value={c.hora ?? ''} onChange={muda('hora')} /></label>
          <label className="largo">{t('O que aconteceu', 'What happened', 'Qué pasó')}<textarea rows={3} maxLength={800} value={c.conto ?? ''} onChange={muda('conto')} /></label>
        </div>
        <div className="prontos">{textos(s, c).map((x) => <Pronto key={x.id} nome={b(x.nome)} texto={x.texto} />)}</div>
      </section>
      <p className="nota-pe">{t(`Prazos e links conferidos nas páginas oficiais em ${data(CONFERIDO_EM)}. Isto não é orientação jurídica.`, `Deadlines and links checked on official pages on ${data(CONFERIDO_EM)}. This is not legal advice.`, `Plazos y enlaces comprobados en las páginas oficiales el ${data(CONFERIDO_EM)}. Esto no es asesoría jurídica.`)}</p>
    </div>
  )
}
