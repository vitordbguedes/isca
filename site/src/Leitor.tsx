import { useEffect, useMemo, useRef, useState } from 'react'
import { ler, type LeituraCompleta } from '../../motor/ler.ts'
import type { Achado, Contexto, Eixo } from '../../motor/tipos.ts'
import { Anotada } from './Anotada.tsx'
import { RECEBIDAS } from './exemplos.ts'
import { useLingua } from './lingua.tsx'

export function useCopia(): [boolean, (texto: string) => void] {
  const [ok, setOk] = useState(false)
  const copiar = (texto: string) => {
    void navigator.clipboard.writeText(texto).then(() => {
      setOk(true)
      setTimeout(() => setOk(false), 2000)
    })
  }
  return [ok, copiar]
}

/** Campo de texto com as marcas por baixo. O que se edita e o que se lê ocupam o mesmo lugar. */
export function Campo({ valor, mudar, leitura, foco, semPressao, rotulo, dica }: { valor: string; mudar: (v: string) => void; leitura: LeituraCompleta; foco: string | null; semPressao?: boolean; rotulo: string; dica: string }) {
  const area = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    const a = area.current
    if (!a) return
    a.style.height = 'auto'
    a.style.height = `${a.scrollHeight}px`
  }, [valor])
  return (
    <div className={`campo ${valor.length > 260 ? 'campo-longo' : ''} ${semPressao ? 'campo-nu' : ''}`}>
      <div className="campo-marcas" aria-hidden="true"><Anotada texto={valor} achados={leitura.achados} foco={foco} semPressao={semPressao ?? false} />{'\u200b'}</div>
      <textarea ref={area} value={valor} onChange={(e) => mudar(e.target.value)} aria-label={rotulo} placeholder={dica} rows={3} maxLength={4000} spellCheck={false} data-testid="mensagem" />
    </div>
  )
}

function Itens({ achados, foco, setFoco }: { achados: Achado[]; foco: string | null; setFoco: (id: string | null) => void }) {
  const { b } = useLingua()
  return (
    <ul className="achados">
      {achados.map((a) => (
        <li key={a.id} className={foco === a.id ? 'aceso' : ''} onMouseEnter={() => setFoco(a.id)} onMouseLeave={() => setFoco(null)}>
          <button type="button" onFocus={() => setFoco(a.id)} onBlur={() => setFoco(null)} aria-describedby={`pq-${a.id}`}>{b(a.nome)}</button>
          <span id={`pq-${a.id}`}>{b(a.porque)}</span>
        </li>
      ))}
    </ul>
  )
}

export function Eixos({ leitura, foco, setFoco }: { leitura: LeituraCompleta; foco: string | null; setFoco: (id: string | null) => void }) {
  const { t, b } = useLingua()
  const de = (e: Eixo) => leitura.achados.filter((a) => a.eixo === e)
  const linhas: [Eixo, string, string][] = [
    ['pressao', t('Como empurra', 'How it pushes'), t('Não achei pressão.', 'I found no pressure.')],
    ['pedido', t('O que pede', 'What it asks for'), t('Não pede nada.', 'It asks for nothing.')],
    ['prova', t('O que dá para conferir', 'What can be checked'), t('Nada na mensagem prova quem mandou.', 'Nothing in the message proves who sent it.')],
  ]
  return (
    <div className="eixos">
      {linhas.map(([e, nome, vazio]) => {
        const l = de(e).filter((a) => a.id !== 'imita-marca' && a.id !== 'outra-marca' && a.id !== 'link-escondido' && a.id !== 'link-oficial')
        const links = e === 'prova' ? leitura.links : []
        return (
          <section key={e} className={`eixo eixo-${e}`} data-eixo={e}>
            <h3>{nome}</h3>
            {links.map((x) => <p key={x.inicio} className={`endereco ${['oficial', 'restrito'].includes(x.situacao) ? 'bom' : ''}`}><b>{x.host ?? t('link', 'link')}</b> {b(x.motivo)}</p>)}
            {l.length ? <Itens achados={l} foco={foco} setFoco={setFoco} /> : links.length ? null : <p className="vazio">{vazio}</p>}
          </section>
        )
      })}
    </div>
  )
}

export function Veredito({ leitura }: { leitura: LeituraCompleta }) {
  const { t, b } = useLingua()
  const frase = {
    golpe: t('Parece golpe. Não faça o que ela pede.', 'This looks like a scam. Do not do what it asks.'),
    confira: t('Não dá para confiar só pela mensagem. Confira por outro caminho.', 'The message alone is not enough to trust. Check another way.'),
    'sem-sinal': t('Não achei sinal de golpe. Isso não é garantia.', 'I found no sign of a scam. That is not a guarantee.'),
  }[leitura.nivel]
  return (
    <div className={`veredito v-${leitura.nivel}`} role="status" data-testid="veredito" data-nivel={leitura.nivel}>
      <p>{frase}</p>
      {leitura.golpe && <p className="roteiro">{t('Segue o roteiro: ', 'It follows the script: ')}<b>{b(leitura.golpe.nome)}</b>. {b(leitura.golpe.como)}</p>}
      {leitura.trava && !leitura.golpe && <p className="roteiro">{b(leitura.trava)}</p>}
    </div>
  )
}

function Conta({ leitura }: { leitura: LeituraCompleta }) {
  const { t, b, num } = useLingua()
  const c = leitura.conta
  const linhas = [
    { nome: t('Ponto de partida', 'Starting point'), v: c.base },
    ...leitura.achados.filter((a) => Math.abs(a.peso) >= 0.05).sort((x, y) => Math.abs(y.peso) - Math.abs(x.peso)).map((a) => ({ nome: b(a.nome), v: a.peso })),
    ...leitura.combinacoes.filter((x) => x.peso >= 0.05).map((x) => ({ nome: `${t('Combinação: ', 'Combination: ')}${b(x.nome)}`, v: x.peso })),
    { nome: t('Palavras do texto', 'Words in the text'), v: c.texto },
    ...(c.contexto ? [{ nome: t('O que você contou', 'What you told me'), v: c.contexto }] : []),
  ]
  const max = Math.max(2.5, ...linhas.map((l) => Math.abs(l.v)))
  return (
    <details className="conta">
      <summary>{t('Ver a conta', 'See the maths')}</summary>
      <table>
        <caption>{t('Cada linha soma ou tira pontos. O peso foi aprendido com exemplos, não escolhido por mim.', 'Each row adds or removes points. Weights were learned from examples, not picked by me.')}</caption>
        <tbody>
          {linhas.map((l, i) => (
            <tr key={i}>
              <th scope="row">{l.nome}</th>
              <td className="barra"><i style={{ [l.v >= 0 ? 'left' : 'right']: '50%', width: `${(Math.abs(l.v) / max) * 50}%` }} className={l.v >= 0 ? 'mais' : 'menos'} /></td>
              <td className="n">{l.v > 0 ? '+' : ''}{num(l.v, 1)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot><tr><th scope="row">{t('Nota de 0 a 100', 'Score from 0 to 100')}</th><td /><td className="n">{num(leitura.chance * 100)}</td></tr></tfoot>
      </table>
      {leitura.trava && <p>{t('Uma regra fixa passou na frente da conta: ', 'A fixed rule overrode the maths: ')}{b(leitura.trava)}</p>}
    </details>
  )
}

function Agora({ leitura }: { leitura: LeituraCompleta }) {
  const { t, b, l } = useLingua()
  const [ok, copiar] = useCopia()
  const pede = leitura.achados.filter((a) => a.eixo === 'pedido').map((a) => b(a.nome).toLowerCase())
  const recado = t(
    `Recebi uma mensagem e a Isca marcou: ${leitura.nivel === 'golpe' ? 'parece golpe' : 'melhor conferir'}.${pede.length ? ` Ela quer que eu faça isto: ${pede.join(', ')}.` : ''} O que você acha? A mensagem é: "${leitura.texto}"`,
    `I got a message and Isca flagged it: ${leitura.nivel === 'golpe' ? 'looks like a scam' : 'better check'}.${pede.length ? ` It wants me to: ${pede.join(', ')}.` : ''} What do you think? The message is: "${leitura.texto}"`)
  const mandar = () => { if (navigator.share) void navigator.share({ text: recado }).catch(() => undefined); else copiar(recado) }
  const falar = () => {
    speechSynthesis.cancel()
    const f = document.querySelector('[data-testid="veredito"]')?.textContent ?? ''
    const u = new SpeechSynthesisUtterance(`${f} ${leitura.golpe ? b(leitura.golpe.confira) : ''}`)
    u.lang = l === 'pt' ? 'pt-BR' : 'en-US'
    u.rate = 0.95
    speechSynthesis.speak(u)
  }
  const passos = leitura.nivel === 'sem-sinal'
    ? [t('Se ela pedir dinheiro, código ou um clique mais adiante, volte aqui.', 'If it later asks for money, a code or a click, come back here.')]
    : [leitura.golpe ? b(leitura.golpe.confira) : t('Fale com a empresa ou a pessoa por um caminho que você já tinha antes desta mensagem.', 'Contact the company or person through a path you already had before this message.'), t('Não responda, não abra o link e não ligue para o número que veio nela.', 'Do not reply, open the link or call the number that came with it.'), t('Antes de qualquer pagamento, mostre a mensagem para alguém.', 'Before any payment, show the message to someone.')]
  return (
    <div className="agora">
      <h3>{t('O que fazer agora', 'What to do now')}</h3>
      <ol>{passos.map((p) => <li key={p}>{p}</li>)}</ol>
      <div className="acoes">
        <button type="button" onClick={mandar}>{ok ? t('Copiado', 'Copied') : t('Mandar para alguém de confiança', 'Send to someone you trust')}</button>
        {'speechSynthesis' in window && <button type="button" onClick={falar}>{t('Ouvir a leitura', 'Listen to the reading')}</button>}
        <a href="#/cai">{t('Já caí, e agora?', 'I already fell for it')}</a>
      </div>
    </div>
  )
}

export function Leitor() {
  const { t, l, b } = useLingua()
  const [texto, setTexto] = useState((RECEBIDAS[0] as (typeof RECEBIDAS)[number]).texto)
  const [ctx, setCtx] = useState<Contexto>({})
  const [foco, setFoco] = useState<string | null>(null)
  const [nu, setNu] = useState(false)
  const [print, setPrint] = useState<{ estado: 'parado' | 'lendo' | 'erro'; parte: number }>({ estado: 'parado', parte: 0 })
  const leitura = useMemo(() => ler(texto, ctx), [texto, ctx])
  const exemplo = RECEBIDAS.find((e) => e.texto === texto)
  const temPressao = leitura.achados.some((a) => a.eixo === 'pressao')

  useEffect(() => {
    // Texto compartilhado pelo celular: o service worker guarda e a página busca, sem passar por endereço.
    if (!new URLSearchParams(location.search).has('compartilhado') || !('caches' in window)) return
    void caches.open('isca-compartilhado').then(async (c) => {
      const r = await c.match('./compartilhado')
      if (!r) return
      const s = (await r.text()).trim()
      await c.delete('./compartilhado')
      if (s) setTexto(s)
      history.replaceState(null, '', `${location.pathname}${location.hash}`)
    })
  }, [])

  const lerPrint = async (f: File | undefined) => {
    if (!f) return
    setPrint({ estado: 'lendo', parte: 0 })
    try {
      const { textoDoPrint } = await import('./print.ts')
      const s = await textoDoPrint(f, (parte) => setPrint({ estado: 'lendo', parte }))
      if (s) setTexto(s)
      setPrint({ estado: s ? 'parado' : 'erro', parte: 1 })
    } catch {
      setPrint({ estado: 'erro', parte: 0 })
    }
  }

  return (
    <div className="mesa" onPaste={(e) => { const f = [...e.clipboardData.files].find((x) => x.type.startsWith('image/')); if (f) { e.preventDefault(); void lerPrint(f) } }}>
      <div className="folha">
        <div className="exemplos" role="group" aria-label={t('Exemplos', 'Samples')}>
          {RECEBIDAS.map((e) => <button key={e.id} type="button" aria-pressed={e.texto === texto} onClick={() => { setTexto(e.texto); setNu(false) }}>{b(e.nome)}</button>)}
        </div>
        <Campo valor={texto} mudar={setTexto} leitura={leitura} foco={foco} semPressao={nu} rotulo={t('Mensagem recebida', 'Message received')} dica={t('Cole aqui a mensagem', 'Paste the message here')} />
        {l === 'en' && exemplo && <p className="traducao">{exemplo.en}</p>}
        <div className="ferramentas">
          <button type="button" onClick={() => setTexto('')}>{t('Limpar', 'Clear')}</button>
          <label className="arquivo">{print.estado === 'lendo' ? t(`Lendo o print, ${Math.round(print.parte * 100)}%`, `Reading the screenshot, ${Math.round(print.parte * 100)}%`) : t('Ler um print', 'Read a screenshot')}<input type="file" accept="image/*" onChange={(e) => { void lerPrint(e.target.files?.[0]); e.target.value = '' }} /></label>
          {temPressao && <button type="button" aria-pressed={nu} onClick={() => setNu(!nu)}>{nu ? t('Voltar a pressão', 'Bring the pressure back') : t('Tirar a pressão', 'Remove the pressure')}</button>}
        </div>
        {print.estado === 'erro' && <p className="aviso">{t('Não consegui ler esse print. Tente recortar só a mensagem.', 'I could not read that screenshot. Try cropping to the message.')}</p>}
        {!leitura.legivel && texto.trim().length > 12 && <p className="aviso">{t('Eu leio português do Brasil. Este texto é curto demais ou está em outra língua, então a leitura pode errar.', 'I read Brazilian Portuguese. This text is too short or in another language, so the reading may be wrong.')}</p>}
        <fieldset className="contexto">
          <legend>{t('O que só você sabe', 'What only you know')}</legend>
          <label>{t('Quem mandou', 'Sender')}
            <select value={ctx.remetente ?? 'nao-sei'} onChange={(e) => setCtx({ ...ctx, remetente: e.target.value as NonNullable<Contexto['remetente']> })}>
              <option value="nao-sei">{t('não sei dizer', 'not sure')}</option>
              <option value="desconhecido">{t('número que não conheço', 'a number I do not know')}</option>
              <option value="contato">{t('contato salvo', 'a saved contact')}</option>
            </select>
          </label>
          <label>{t('Você esperava por ela?', 'Were you expecting it?')}
            <select value={ctx.esperava ?? 'nao-sei'} onChange={(e) => setCtx({ ...ctx, esperava: e.target.value as NonNullable<Contexto['esperava']> })}>
              <option value="nao-sei">{t('não sei dizer', 'not sure')}</option>
              <option value="nao">{t('não', 'no')}</option>
              <option value="sim">{t('sim', 'yes')}</option>
            </select>
          </label>
        </fieldset>
        <p className="privado">{t('O texto não sai do seu aparelho. Não há servidor.', 'The text never leaves your device. There is no server.')}</p>
      </div>
      <div className="margem">
        {texto.trim() ? (
          <>
            <Veredito leitura={leitura} />
            <Eixos leitura={leitura} foco={foco} setFoco={setFoco} />
            <Agora leitura={leitura} />
            <Conta leitura={leitura} />
          </>
        ) : <p className="vazio">{t('Cole uma mensagem ou escolha um exemplo.', 'Paste a message or pick a sample.')}</p>}
      </div>
    </div>
  )
}
