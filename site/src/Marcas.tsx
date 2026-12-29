import { useMemo, useState } from 'react'
import { ler } from '../../motor/ler.ts'
import { exportar, lerLote, resumo, revisarLote } from '../../motor/lote.ts'
import { aplicar, chave, revisar } from '../../motor/revisar.ts'
import type { Nivel } from '../../motor/tipos.ts'
import { Curvas } from './Cenas.tsx'
import { ENVIADAS } from './exemplos.ts'
import { Campo, Colar, useCopia } from './Leitor.tsx'
import { useLingua } from './lingua.tsx'

const LOTE = `mensagem;volume\n${ENVIADAS.map((e, i) => `"${e.texto}";${[42000, 180000, 9500, 61000][i]}`).join('\n')}\n"Seu pedido final 2231, feito em 12/12, saiu para entrega. Acompanhe em Meus pedidos, no nosso app.";58000`

export function Marcas() {
  const { t, b, l, num } = useLingua()
  const [texto, setTexto] = useState((ENVIADAS[0] as (typeof ENVIADAS)[number]).texto)
  const [fora, setFora] = useState<Set<string>>(new Set())
  const [csv, setCsv] = useState(LOTE)
  const [ok, copiar] = useCopia()
  const r = useMemo(() => revisar(texto), [texto])
  const aceitas = useMemo(() => new Set(r.trocas.map(chave).filter((k) => !fora.has(k))), [r, fora])
  const novo = useMemo(() => aplicar(texto, r.trocas, aceitas), [texto, r, aceitas])
  const depois = useMemo(() => ler(novo), [novo])
  const linhas = useMemo(() => revisarLote(lerLote(csv).slice(0, 2000)), [csv])
  const total = useMemo(() => resumo(linhas), [linhas])
  const exemplo = ENVIADAS.find((e) => e.texto === texto)
  const nivel = (n: Nivel) => ({ golpe: t('parece golpe', 'looks like a scam', 'parece fraude'), confira: t('gera dúvida', 'raises doubt', 'genera duda'), 'sem-sinal': t('sem sinal', 'no sign', 'sin señal') })[n]
  const mudar = (v: string) => { setTexto(v); setFora(new Set()) }
  const baixar = () => {
    const u = URL.createObjectURL(new Blob([exportar(linhas)], { type: 'text/csv;charset=utf-8' }))
    Object.assign(document.createElement('a'), { href: u, download: 'isca-revisao.csv' }).click()
    setTimeout(() => URL.revokeObjectURL(u), 1000)
  }
  return (
    <div className="pagina larga">
      <h1>{t('A sua mensagem parece golpe?', 'Does your message look like a scam?', '¿Su mensaje parece un fraude?')}</h1>
      <p className="abertura">{t('53% dos consumidores já confundiram uma mensagem verdadeira de marca com fraude. A Isca revisa antes do envio, tira o que o golpe também usa e põe no lugar o que ele não consegue dar.', '53% of consumers have mistaken a genuine brand message for fraud. Isca reviews before you send, removes what scams also use and puts in what they cannot give.', 'El 53% de los consumidores ya confundió un mensaje verdadero de marca con fraude. Isca revisa antes del envío, quita lo que el fraude también usa y pone lo que no puede dar.')} <a href="https://www.terra.com.br/economia/financas-pessoais/53-dos-consumidores-ja-confundiram-mensagens-legitimas-com-golpes,a26e65fdffefecca926f4bb55c424b55r1co5k9e.html" rel="noopener">Sinch, 2025</a></p>
      <div className="mesa">
        <div className="painel leitor">
          <div className="exemplos" role="group" aria-label={t('Exemplos de envio', 'Sending samples', 'Ejemplos de envío')}>
            {ENVIADAS.map((e) => <button key={e.id} type="button" aria-pressed={e.texto === texto} onClick={() => mudar(e.texto)}>{b(e.nome)}</button>)}
          </div>
          <Campo valor={texto} mudar={mudar} leitura={r.antes} foco={null} rotulo={t('Mensagem a enviar', 'Message to send', 'Mensaje a enviar')} dica={t('Cole aqui a mensagem da marca', 'Paste the brand message here', 'Pegue aquí el mensaje de la marca')} />
          {l !== 'pt' && exemplo && <p className="traducao">{l === 'es' ? exemplo.es : exemplo.en}</p>}
          <p className={`de-para v-${depois.nivel}`} role="status" data-testid="depara"><span>{t('Antes', 'Before', 'Antes')} <b>{Math.round(r.antes.chance * 100)}</b> {nivel(r.antes.nivel)}</span><span>{t('Depois', 'After', 'Después')} <b>{Math.round(depois.chance * 100)}</b> {nivel(depois.nivel)}</span></p>
          <p className="sugerido" lang="pt-BR" data-testid="sugerido">{novo}</p>
          <div className="ferramentas">{(exemplo || !texto) && <Colar rotulo={t('Colar a minha', 'Paste mine', 'Pegar el mío')} por={mudar} />}<button type="button" className={exemplo ? '' : 'forte'} disabled={!novo} onClick={() => copiar(novo)}>{ok ? t('Copiado', 'Copied', 'Copiado') : t('Copiar o texto novo', 'Copy the new text', 'Copiar el texto nuevo')}</button><button type="button" onClick={() => mudar('')}>{t('Limpar', 'Clear', 'Limpiar')}</button></div>
        </div>
        <section className="trocas">
          <h2>{r.trocas.length ? t('Aceite só o que fizer sentido', 'Accept only what makes sense', 'Acepte solo lo que tenga sentido') : t('Nada a trocar', 'Nothing to change', 'Nada que cambiar')}</h2>
          <ul>
            {r.trocas.map((x) => (
              <li key={chave(x)} className={fora.has(chave(x)) ? 'recusada' : ''}>
                <label><input type="checkbox" checked={!fora.has(chave(x))} onChange={() => { const n = new Set(fora); if (!n.delete(chave(x))) n.add(chave(x)); setFora(n) }} /><span lang="pt-BR">{x.antes && <del>{x.antes}</del>} {x.depois && <ins>{x.depois}</ins>}</span></label>
                <p>{b(x.porque)}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <section>
        <h2>{t('Onde a sua mensagem cai', 'Where your message lands', 'Dónde cae su mensaje')}</h2>
        <Curvas nota={texto.trim() ? depois.chance : null} />
      </section>
      <section className="lote">
        <h2>{t('Revise a régua inteira', 'Review the whole campaign', 'Revise toda la campaña')}</h2>
        <p>{t('Cole uma mensagem por linha ou um CSV com as colunas mensagem e volume. O volume pesa o risco pelo que você de fato envia. Os números abaixo são de exemplo.', 'Paste one message per line or a CSV with the columns mensagem and volume. Volume weighs the risk by what you actually send. The numbers below are sample data.', 'Pegue un mensaje por línea o un CSV con las columnas mensagem y volume. El volumen pesa el riesgo por lo que realmente envía. Los números de abajo son de ejemplo.')}</p>
        <textarea value={csv} onChange={(e) => setCsv(e.target.value)} rows={7} aria-label={t('Lista de mensagens', 'Message list', 'Lista de mensajes')} spellCheck={false} data-testid="lote" />
        <div className="ferramentas">
          <label className="arquivo">{t('Abrir um CSV', 'Open a CSV', 'Abrir un CSV')}<input type="file" accept=".csv,.txt,text/csv,text/plain" onChange={(e) => { const f = e.target.files?.[0]; if (f) void f.text().then(setCsv); e.target.value = '' }} /></label>
          {linhas.length > 0 && <button type="button" onClick={baixar}>{t('Baixar o resultado', 'Download the result', 'Descargar el resultado')}</button>}
        </div>
        {linhas.length > 0 && (
          <>
            <p className="total" data-testid="total">{t('De', 'Of', 'De')} {num(total.envios)} {t('envios,', 'sends,', 'envíos,')} <b>{num(total.enviosAntes)}</b> {t('levam uma mensagem que gera alerta. Com as trocas,', 'carry a message that raises an alert. With the changes,', 'llevan un mensaje que genera alerta. Con los cambios,')} <b>{num(total.enviosDepois)}</b>.</p>
            <div className="rolagem" tabIndex={0} role="region" aria-label={t('Resultado da lista', 'List result', 'Resultado de la lista')}>
              <table>
                <thead><tr><th>{t('Mensagem', 'Message', 'Mensaje')}</th><th>{t('Volume', 'Volume', 'Volumen')}</th><th>{t('Antes', 'Before', 'Antes')}</th><th>{t('Depois', 'After', 'Después')}</th></tr></thead>
                <tbody>{linhas.slice(0, 100).map((x, i) => <tr key={i}><td lang="pt-BR">{x.mensagem}</td><td>{num(x.volume)}</td><td className={`n-${x.antes}`}>{x.notaAntes} {nivel(x.antes)}</td><td className={`n-${x.depois}`}>{x.notaDepois} {nivel(x.depois)}</td></tr>)}</tbody>
              </table>
            </div>
          </>
        )}
        <p>{t('O mesmo revisor roda na linha de comando e barra a mensagem no CI:', 'The same reviewer runs on the command line and blocks the message in CI:', 'El mismo revisor corre en la línea de comandos y frena el mensaje en CI:')} <code>node cli/isca.ts lote mensagens.csv --limite 51</code></p>
      </section>
    </div>
  )
}
