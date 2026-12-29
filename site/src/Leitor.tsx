import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { ler, type LeituraCompleta } from '../../motor/ler.ts'
import type { Achado, Contexto, Eixo } from '../../motor/tipos.ts'
import { pedidoNu } from '../../motor/nu.ts'
import { Anotada } from './Anotada.tsx'
import { CenaLeitura } from './Cenas.tsx'
import { ResumoEstudo } from './Estudo.tsx'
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

/** Lê a área de transferência. Se o navegador não deixar, esvazia o campo e põe o cursor nele. */
export function Colar({ rotulo, por }: { rotulo: string; por: (s: string) => void }) {
  const colar = async (e: MouseEvent<HTMLButtonElement>) => {
    const campo = e.currentTarget.closest('.painel')
    let s = ''
    try { s = (await navigator.clipboard.readText()).trim().slice(0, 4000) } catch { /* sem permissão */ }
    por(s)
    setTimeout(() => campo?.querySelector('textarea')?.focus())
  }
  return <button type="button" className="forte" onClick={(e) => void colar(e)}>{rotulo}</button>
}

/** Campo de texto com as marcas por baixo. O que se edita e o que se lê ocupam o mesmo lugar. */
export function Campo({ valor, mudar, leitura, foco, rotulo, dica }: { valor: string; mudar: (v: string) => void; leitura: LeituraCompleta; foco: string | null; rotulo: string; dica: string }) {
  const area = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    const a = area.current
    if (!a) return
    a.style.height = 'auto'
    a.style.height = `${a.scrollHeight}px`
  }, [valor])
  return (
    <div className={`campo ${valor.length > 260 ? 'campo-longo' : ''}`}>
      <div className="campo-marcas" aria-hidden="true"><Anotada texto={valor} achados={leitura.achados} foco={foco} />{'\u200b'}</div>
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
    ['pressao', t('Como empurra', 'How it pushes', 'Cómo empuja'), t('Não achei pressão.', 'I found no pressure.', 'No encontré presión.')],
    ['pedido', t('O que pede', 'What it asks for', 'Qué pide'), t('Não pede nada.', 'It asks for nothing.', 'No pide nada.')],
    ['prova', t('O que dá para conferir', 'What can be checked', 'Qué se puede comprobar'), t('Nada na mensagem prova quem mandou.', 'Nothing in the message proves who sent it.', 'Nada en el mensaje prueba quién lo envió.')],
  ]
  return (
    <div className="eixos">
      {linhas.map(([e, nome, vazio]) => {
        const l = de(e).filter((a) => a.id !== 'imita-marca' && a.id !== 'outra-marca' && a.id !== 'link-escondido' && a.id !== 'link-oficial')
        const links = e === 'prova' ? leitura.links : []
        return (
          <section key={e} className={`eixo eixo-${e}`} data-eixo={e}>
            <h2>{nome}</h2>
            {links.map((x) => <p key={x.inicio} className={`endereco ${['oficial', 'restrito'].includes(x.situacao) ? 'bom' : ''}`}><b>{x.host ?? t('link', 'link', 'enlace')}</b> {b(x.motivo)}</p>)}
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
    golpe: t('Parece golpe. Não faça o que ela pede.', 'This looks like a scam. Do not do what it asks.', 'Parece un fraude. No haga lo que pide.'),
    confira: t('Não dá para confiar só pela mensagem. Confira por outro caminho.', 'The message alone is not enough to trust. Check another way.', 'No se puede confiar solo por el mensaje. Compruebe por otro camino.'),
    'sem-sinal': t('Não achei sinal de golpe. Isso não é garantia.', 'I found no sign of a scam. That is not a guarantee.', 'No encontré señal de fraude. Eso no es una garantía.'),
  }[leitura.nivel]
  return (
    <div className={`veredito v-${leitura.nivel}`} role="status" data-testid="veredito" data-nivel={leitura.nivel}>
      <b className="nota" aria-label={t(`Nota ${Math.round(leitura.chance * 100)} de 100`, `Score ${Math.round(leitura.chance * 100)} out of 100`, `Nota ${Math.round(leitura.chance * 100)} de 100`)}>{Math.round(leitura.chance * 100)}</b>
      <p className="frase">{frase}</p>
      {leitura.golpe && <p className="roteiro">{t('Segue o roteiro: ', 'It follows the script: ', 'Sigue el guion: ')}<b>{b(leitura.golpe.nome)}</b>. {b(leitura.golpe.como)}</p>}
      {leitura.trava && !leitura.golpe && <p className="roteiro">{b(leitura.trava)}</p>}
    </div>
  )
}

function Conta({ leitura }: { leitura: LeituraCompleta }) {
  const { t, b, num } = useLingua()
  const c = leitura.conta
  const linhas = [
    { nome: t('Ponto de partida', 'Starting point', 'Punto de partida'), v: c.base },
    ...leitura.achados.filter((a) => Math.abs(a.peso) >= 0.05).sort((x, y) => Math.abs(y.peso) - Math.abs(x.peso)).map((a) => ({ nome: b(a.nome), v: a.peso })),
    ...leitura.combinacoes.filter((x) => x.peso >= 0.05).map((x) => ({ nome: `${t('Combinação: ', 'Combination: ', 'Combinación: ')}${b(x.nome)}`, v: x.peso })),
    { nome: t('Palavras do texto', 'Words in the text', 'Palabras del texto'), v: c.texto },
    ...(c.contexto ? [{ nome: t('O que você contou', 'What you told me', 'Lo que usted contó'), v: c.contexto }] : []),
  ]
  const max = Math.max(2.5, ...linhas.map((l) => Math.abs(l.v)))
  return (
    <details className="conta">
      <summary>{t('Ver a conta', 'See the maths', 'Ver la cuenta')}</summary>
      <table>
        <caption>{t('Cada linha soma ou tira pontos. O peso foi aprendido com exemplos, não escolhido por mim.', 'Each row adds or removes points. Weights were learned from examples, not picked by me.', 'Cada línea suma o quita puntos. El peso se aprendió con ejemplos, no lo elegí yo.')}</caption>
        <tbody>
          {linhas.map((l, i) => (
            <tr key={i}>
              <th scope="row">{l.nome}</th>
              <td className="barra"><i style={{ [l.v >= 0 ? 'left' : 'right']: '50%', width: `${(Math.abs(l.v) / max) * 50}%` }} className={l.v >= 0 ? 'mais' : 'menos'} /></td>
              <td className="n">{l.v > 0 ? '+' : ''}{num(l.v, 1)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot><tr><th scope="row">{t('Nota de 0 a 100', 'Score from 0 to 100', 'Nota de 0 a 100')}</th><td /><td className="n">{num(leitura.chance * 100)}</td></tr></tfoot>
      </table>
      {leitura.trava && <p>{t('Uma regra fixa passou na frente da conta: ', 'A fixed rule overrode the maths: ', 'Una regla fija pasó por delante de la cuenta: ')}{b(leitura.trava)}</p>}
    </details>
  )
}

function Agora({ leitura }: { leitura: LeituraCompleta }) {
  const { t, b, l } = useLingua()
  const [ok, copiar] = useCopia()
  const pede = leitura.achados.filter((a) => a.eixo === 'pedido').map((a) => b(a.nome).toLowerCase())
  const recado = t(
    `Recebi uma mensagem e a Isca marcou: ${leitura.nivel === 'golpe' ? 'parece golpe' : 'melhor conferir'}.${pede.length ? ` Ela quer que eu faça isto: ${pede.join(', ')}.` : ''} O que você acha? A mensagem é: "${leitura.texto}"`,
    `I got a message and Isca flagged it: ${leitura.nivel === 'golpe' ? 'looks like a scam' : 'better check'}.${pede.length ? ` It wants me to: ${pede.join(', ')}.` : ''} What do you think? The message is: "${leitura.texto}"`,
    `Recibí un mensaje e Isca lo marcó: ${leitura.nivel === 'golpe' ? 'parece un fraude' : 'mejor comprobar'}.${pede.length ? ` Quiere que yo haga esto: ${pede.join(', ')}.` : ''} ¿Qué le parece? El mensaje es: "${leitura.texto}"`)
  const mandar = () => { if (navigator.share) void navigator.share({ text: recado }).catch(() => undefined); else copiar(recado) }
  const falar = () => {
    speechSynthesis.cancel()
    const f = document.querySelector('[data-testid="veredito"]')?.textContent ?? ''
    const u = new SpeechSynthesisUtterance(`${f} ${leitura.golpe ? b(leitura.golpe.confira) : ''}`)
    u.lang = l === 'pt' ? 'pt-BR' : l === 'es' ? 'es' : 'en-US'
    u.rate = 0.95
    speechSynthesis.speak(u)
  }
  const passos = leitura.nivel === 'sem-sinal'
    ? [t('Se ela pedir dinheiro, código ou um clique mais adiante, volte aqui.', 'If it later asks for money, a code or a click, come back here.', 'Si más adelante pide dinero, un código o un clic, vuelva aquí.')]
    : [leitura.golpe ? b(leitura.golpe.confira) : t('Fale com a empresa ou a pessoa por um caminho que você já tinha antes desta mensagem.', 'Contact the company or person through a path you already had before this message.', 'Hable con la empresa o la persona por un camino que usted ya tenía antes de este mensaje.'), t('Não responda, não abra o link e não ligue para o número que veio nela.', 'Do not reply, open the link or call the number that came with it.', 'No responda, no abra el enlace y no llame al número que vino en él.'), t('Antes de qualquer pagamento, mostre a mensagem para alguém.', 'Before any payment, show the message to someone.', 'Antes de cualquier pago, muestre el mensaje a alguien.')]
  return (
    <div className="agora">
      <h2>{t('O que fazer agora', 'What to do now', 'Qué hacer ahora')}</h2>
      <ol>{passos.map((p) => <li key={p}>{p}</li>)}</ol>
      <div className="acoes">
        <button type="button" onClick={mandar}>{ok ? t('Copiado', 'Copied', 'Copiado') : t('Mandar para alguém de confiança', 'Send to someone you trust', 'Enviar a alguien de confianza')}</button>
        {'speechSynthesis' in window && <button type="button" onClick={falar}>{t('Ouvir a leitura', 'Listen to the reading', 'Escuchar la lectura')}</button>}
        <a href="#/cai">{t('Já caí, e agora?', 'I already fell for it', 'Ya caí, ¿y ahora?')}</a>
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
  const nua = useMemo(() => pedidoNu(leitura), [leitura])
  const podeTirar = leitura.nivel !== 'sem-sinal' && nua.pedidos.length > 0
  const semPressao = nu && podeTirar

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
    <div onPaste={(e) => { const f = [...e.clipboardData.files].find((x) => x.type.startsWith('image/')); if (f) { e.preventDefault(); void lerPrint(f) } }}>
      <section className="abre">
        <div className="abre-texto">
          <h1>Isca</h1>
          <p className="tese">{t('O golpe e a promoção empurram do mesmo jeito. A Isca separa a pressa, o pedido e a prova.', 'Scams and promotions push the same way. Isca separates the rush, the request and the proof.', 'El fraude y la promoción empujan igual. Isca separa la prisa, el pedido y la prueba.')}</p>
        </div>
        <CenaLeitura leitura={leitura} />
        <div className="painel leitor">
          <div className="exemplos" role="group" aria-label={t('Exemplos', 'Samples', 'Ejemplos')}>
            {RECEBIDAS.map((e) => <button key={e.id} type="button" aria-pressed={e.texto === texto} onClick={() => { setTexto(e.texto); setNu(false) }}>{b(e.nome)}</button>)}
          </div>
          {semPressao ? (
            <div className="nua" data-testid="nua">
              <p>{t('Sem a pressão, a mensagem só diz isto:', 'Without the pressure, all the message says is:', 'Sin la presión, el mensaje solo dice esto:')}</p>
              <ul>{nua.pedidos.map((p) => <li key={p.pt}>{b(p)}</li>)}</ul>
              {nua.tirado.length > 0 && <p className="tirado">{t('Saiu: ', 'Removed: ', 'Salió: ')}{nua.tirado.map((x) => <del key={x}>{x}</del>)}</p>}
            </div>
          ) : <Campo valor={texto} mudar={setTexto} leitura={leitura} foco={foco} rotulo={t('Mensagem recebida', 'Message received', 'Mensaje recibido')} dica={t('Cole aqui a mensagem que você recebeu', 'Paste the message you received', 'Pegue aquí el mensaje que recibió')} />}
          {l !== 'pt' && exemplo && !semPressao && <p className="traducao">{l === 'es' ? exemplo.es : exemplo.en}</p>}
          <div className="ferramentas">
            {(exemplo || !texto) && <Colar rotulo={t('Colar a minha', 'Paste mine', 'Pegar el mío')} por={(s) => { setTexto(s); setNu(false) }} />}
            {podeTirar && <button type="button" className={exemplo ? '' : 'forte'} aria-pressed={semPressao} onClick={() => setNu(!nu)}>{semPressao ? t('Voltar à mensagem', 'Back to the message', 'Volver al mensaje') : t('Tirar a pressão', 'Remove the pressure', 'Quitar la presión')}</button>}
            <label className="arquivo">{print.estado === 'lendo' ? t(`Lendo o print, ${Math.round(print.parte * 100)}%`, `Reading the screenshot, ${Math.round(print.parte * 100)}%`, `Leyendo la captura, ${Math.round(print.parte * 100)}%`) : t('Ler um print', 'Read a screenshot', 'Leer una captura')}<input type="file" accept="image/*" onChange={(e) => { void lerPrint(e.target.files?.[0]); e.target.value = '' }} /></label>
            {texto && <button type="button" onClick={() => { setTexto(''); setNu(false) }}>{t('Limpar', 'Clear', 'Limpiar')}</button>}
          </div>
          {print.estado === 'erro' && <p className="aviso">{t('Não consegui ler esse print. Tente recortar só a mensagem.', 'I could not read that screenshot. Try cropping to the message.', 'No pude leer esa captura. Intente recortar solo el mensaje.')}</p>}
          {!leitura.legivel && texto.trim().length > 12 && <p className="aviso">{t('Eu leio português do Brasil. Este texto é curto demais ou está em outra língua, então a leitura pode errar.', 'I read Brazilian Portuguese. This text is too short or in another language, so the reading may be wrong.', 'Leo portugués de Brasil. Este texto es demasiado corto o está en otra lengua, así que la lectura puede fallar.')}</p>}
          {texto.trim() ? <Veredito leitura={leitura} /> : <p className="vazio">{t('Cole uma mensagem ou escolha um exemplo.', 'Paste a message or pick a sample.', 'Pegue un mensaje o elija un ejemplo.')}</p>}
        </div>
      </section>
      <p className="privado">{t('O texto não sai do seu aparelho. Não há servidor nem cadastro.', 'The text never leaves your device. No server, no sign-up.', 'El texto no sale de su aparato. No hay servidor ni registro.')}</p>
      {texto.trim() && (
        <section className="resultado">
          <Eixos leitura={leitura} foco={foco} setFoco={setFoco} />
          <div className="duas">
            <Agora leitura={leitura} />
            <div>
              <h2>{t('O que só você sabe', 'What only you know', 'Lo que solo usted sabe')}</h2>
              <div className="contexto">
                <label>{t('Quem mandou', 'Sender', 'Quién lo envió')}
                  <select value={ctx.remetente ?? 'nao-sei'} onChange={(e) => setCtx({ ...ctx, remetente: e.target.value as NonNullable<Contexto['remetente']> })}>
                    <option value="nao-sei">{t('não sei dizer', 'not sure', 'no lo sé')}</option>
                    <option value="desconhecido">{t('número que não conheço', 'a number I do not know', 'un número que no conozco')}</option>
                    <option value="contato">{t('contato salvo', 'a saved contact', 'un contacto guardado')}</option>
                  </select>
                </label>
                <label>{t('Você esperava por ela?', 'Were you expecting it?', '¿Lo esperaba?')}
                  <select value={ctx.esperava ?? 'nao-sei'} onChange={(e) => setCtx({ ...ctx, esperava: e.target.value as NonNullable<Contexto['esperava']> })}>
                    <option value="nao-sei">{t('não sei dizer', 'not sure', 'no lo sé')}</option>
                    <option value="nao">{t('não', 'no', 'no')}</option>
                    <option value="sim">{t('sim', 'yes', 'sí')}</option>
                  </select>
                </label>
              </div>
              <Conta leitura={leitura} />
            </div>
          </div>
        </section>
      )}
      <ResumoEstudo />
    </div>
  )
}
