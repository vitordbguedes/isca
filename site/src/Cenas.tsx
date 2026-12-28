import { useEffect, useRef, useState } from 'react'
import type { LeituraCompleta } from '../../motor/ler.ts'
import medidas from '../../dados/medidas/evidencia.json' with { type: 'json' }
import type { Cena } from './cena.ts'
import type { CenaCurvas } from './cenaCurvas.ts'
import { useLingua } from './lingua.tsx'

const pouco = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Roda só com a cena na tela e a aba aberta. Sem WebGL, a página segue inteira: tudo o que a cena mostra está em texto ao lado. */
function rodar(caixa: HTMLElement, passo: (dt: number) => void, tamanho: () => void): () => void {
  let id = 0
  let antes = 0
  let visivel = false
  const laco = (agora: number) => { passo(Math.min(0.05, (agora - antes) / 1000)); antes = agora; id = requestAnimationFrame(laco) }
  const ajustar = () => {
    const vai = visivel && !document.hidden && !pouco()
    if (vai && !id) { antes = performance.now(); id = requestAnimationFrame(laco) } else if (!vai && id) { cancelAnimationFrame(id); id = 0 }
  }
  const io = new IntersectionObserver(([x]) => { visivel = x?.isIntersecting ?? false; ajustar() })
  const ro = new ResizeObserver(() => { tamanho(); passo(0) })
  io.observe(caixa); ro.observe(caixa)
  document.addEventListener('visibilitychange', ajustar)
  return () => { cancelAnimationFrame(id); io.disconnect(); ro.disconnect(); document.removeEventListener('visibilitychange', ajustar) }
}

export function CenaLeitura({ leitura }: { leitura: LeituraCompleta }) {
  const { t, num } = useLingua()
  const caixa = useRef<HTMLDivElement>(null)
  const tela = useRef<HTMLCanvasElement>(null)
  const cena = useRef<Cena | null>(null)
  const atual = useRef(leitura)
  useEffect(() => { atual.current = leitura }, [leitura])
  useEffect(() => {
    const c = caixa.current as HTMLDivElement
    let parar = () => {}
    let vivo = true
    void Promise.all([import('./cena.ts'), document.fonts.load('16px "Atkinson Hyperlegible Mono Variable"', 'áção'), document.fonts.load('800 16px "Atkinson Hyperlegible Next Variable"', '0')]).then(([m]) => {
      if (!vivo || !tela.current) return
      const x = m.montarCena(tela.current)
      cena.current = x
      x.mensagem(atual.current)
      if (pouco()) x.parar(true)
      parar = rodar(c, x.quadro, x.tamanho)
      c.dataset.pronta = 'sim'
    }).catch(() => { c.dataset.pronta = 'nao' })
    return () => { vivo = false; parar(); cena.current?.fim(); cena.current = null }
  }, [])
  useEffect(() => {
    // Espera a pessoa parar de digitar para remontar as placas.
    const id = setTimeout(() => { cena.current?.mensagem(leitura); if (pouco()) cena.current?.parar(true) }, 350)
    return () => clearTimeout(id)
  }, [leitura])
  return (
    <div ref={caixa} className="cena" role="img"
      aria-label={t(`Maquete da leitura em três placas: a mensagem com os trechos marcados, as palavras e a conta que dá nota ${num(leitura.chance * 100)}.`, `Model of the reading in three plates: the message with flagged passages, its words, and the sum that gives a score of ${num(leitura.chance * 100)}.`, `Maqueta de la lectura en tres placas: el mensaje con los fragmentos marcados, las palabras y la cuenta que da nota ${num(leitura.chance * 100)}.`)}
      onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); cena.current?.ponteiro((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5) }}
      onPointerLeave={() => cena.current?.ponteiro(0, 0)}>
      <canvas ref={tela} />
    </div>
  )
}

export function Curvas({ nota = null, depois: fixo }: { nota?: number | null; depois?: boolean }) {
  const { t, num } = useLingua()
  const [dep, setDep] = useState(false)
  const depois = fixo ?? dep
  const caixa = useRef<HTMLDivElement>(null)
  const tela = useRef<HTMLCanvasElement>(null)
  const cena = useRef<CenaCurvas | null>(null)
  const estado = useRef({ nota, depois })
  useEffect(() => {
    estado.current = { nota, depois }
    cena.current?.marcador(nota)
    cena.current?.depois(depois)
    if (pouco()) cena.current?.quadro(1)
  }, [nota, depois])
  useEffect(() => {
    const c = caixa.current as HTMLDivElement
    let parar = () => {}
    let vivo = true
    void import('./cenaCurvas.ts').then((m) => {
      if (!vivo || !tela.current) return
      const x = m.montarCurvas(tela.current, medidas.curvas.golpes, medidas.curvas.marcas, medidas.curvas.revisadas)
      cena.current = x
      x.tamanho(); x.marcador(estado.current.nota); x.depois(estado.current.depois); x.quadro(1)
      parar = rodar(c, x.quadro, x.tamanho)
      c.dataset.pronta = 'sim'
    }).catch(() => { c.dataset.pronta = 'nao' })
    return () => { vivo = false; parar(); cena.current?.fim(); cena.current = null }
  }, [])
  const antes = medidas.marcas.antes.confira
  const apos = medidas.marcas.depois.confira
  const m = depois ? apos : antes
  return (
    <figure className="curvas">
      <div ref={caixa} className="curvas-palco" role="img" aria-label={t(`Gráfico em relevo. ${m.sim} de ${m.n} modelos de marca parecem golpe ${depois ? 'depois' : 'antes'} da revisão.`, `Raised chart. ${m.sim} of ${m.n} brand templates look like scams ${depois ? 'after' : 'before'} the review.`, `Gráfico en relieve. ${m.sim} de ${m.n} modelos de marca parecen fraude ${depois ? 'después' : 'antes'} de la revisión.`)}
        onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); cena.current?.ponteiro((e.clientX - r.left) / r.width - 0.5) }} onPointerLeave={() => cena.current?.ponteiro(0)}>
        <canvas ref={tela} />
      </div>
      <div className="curvas-eixo" aria-hidden="true"><span>{t('nota 0', 'score 0', 'nota 0')}</span><span>{t('nota 100', 'score 100', 'nota 100')}</span></div>
      <figcaption>
        <p className="legenda"><i className="cor-golpe" />{t(`${medidas.corpus.sms} golpes reais por SMS`, `${medidas.corpus.sms} real scam texts`, `${medidas.corpus.sms} fraudes reales por SMS`)} <i className="cor-marca" />{t(`${antes.n} modelos de marca`, `${antes.n} brand templates`, `${antes.n} modelos de marca`)}{nota !== null && <> <i className="cor-pino" />{t(`a sua mensagem, nota ${num(nota * 100)}`, `your message, score ${num(nota * 100)}`, `su mensaje, nota ${num(nota * 100)}`)}</>}</p>
        {fixo === undefined && (
          <div className="alterna" role="group" aria-label={t('Modelos de marca', 'Brand templates', 'Modelos de marca')}>
            <button type="button" aria-pressed={!dep} onClick={() => setDep(false)}>{t('Como foram publicados', 'As published', 'Como se publicaron')}<b>{t(`${antes.sim} de ${antes.n} parecem golpe`, `${antes.sim} of ${antes.n} look like scams`, `${antes.sim} de ${antes.n} parecen fraude`)}</b></button>
            <button type="button" aria-pressed={dep} onClick={() => setDep(true)}>{t('Depois da revisão', 'After the review', 'Después de la revisión')}<b>{t(`${apos.sim} de ${apos.n} parecem golpe`, `${apos.sim} of ${apos.n} look like scams`, `${apos.sim} de ${apos.n} parecen fraude`)}</b></button>
          </div>
        )}
        <p className="nota-pe">{t('A altura usa raiz quadrada, para o meio da escala não sumir.', 'Height uses a square root so the middle of the scale stays visible.', 'La altura usa raíz cuadrada para que el centro de la escala no desaparezca.')}</p>
      </figcaption>
    </figure>
  )
}
