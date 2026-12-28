import { useEffect, useLayoutEffect, useMemo, useRef, type PointerEvent } from 'react'
import { ler } from '../../motor/ler.ts'
import type { Eixo } from '../../motor/tipos.ts'
import { arrumarNomes, desenhar, folhaPara, lerPaleta, type Nomes, type Paleta } from './desenho.ts'
import { RECEBIDAS, type Exemplo } from './exemplos.ts'
import type { Folha } from './folha.ts'
import { useLingua } from './lingua.tsx'

const EXEMPLO = RECEBIDAS.find((e) => e.id === 'entrega') as Exemplo
const FONTES = { mono: '"Atkinson Hyperlegible Mono Variable", ui-monospace, monospace', sans: '"Atkinson Hyperlegible Next Variable", sans-serif' }

/** Um ciclo, em segundos: a mensagem lida de cima, a folha inclina, a isca sobe, fica, e tudo volta. */
const CICLO = 17
const suave = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x))
function quadro(tempo: number): { inclinacao: number; sobe: number } {
  const s = tempo % CICLO
  const inclinacao = s < 2.5 ? 0 : s < 5 ? suave((s - 2.5) / 2.5) : s < 14.5 ? 1 : suave(1 - (s - 14.5) / 2.5)
  const sobe = s < 4.2 ? 0 : s < 7 ? suave((s - 4.2) / 2.8) : s < 13.2 ? 1 : suave(1 - (s - 13.2) / 2)
  return { inclinacao, sobe }
}

const faixa = (largura: number) => (largura >= 620 ? 2 : largura >= 440 ? 1 : 0)

export function Maquete() {
  const { t, b, l, num } = useLingua()
  const leitura = useMemo(() => ler(EXEMPLO.texto), [])
  const palco = useRef<HTMLDivElement>(null)
  const tela = useRef<HTMLCanvasElement>(null)
  const folha = useRef<{ faixa: number; f: Folha } | null>(null)
  const nomes = useRef<{ chave: string; n: Nomes } | null>(null)
  const paleta = useRef<Paleta | null>(null)
  const estado = useRef({ tempo: 1.4, parado: false, giro: 0, giroAlvo: 0, inclina: 0, inclinaAlvo: 0 })
  const pintar = useRef<() => void>(() => {})

  const nome = (id: string) => {
    const a = leitura.achados.find((x) => x.id === id)
    return a ? b(a.nome) : id
  }

  useLayoutEffect(() => {
    pintar.current = () => {
      const caixa = palco.current
      const c = tela.current
      const ctx = c?.getContext('2d')
      if (!caixa || !c || !ctx || caixa.clientWidth === 0) return
      const { clientWidth: largura, clientHeight: altura } = caixa
      const densidade = Math.min(2, window.devicePixelRatio || 1)
      const pw = Math.round(largura * densidade)
      const ph = Math.round(altura * densidade)
      if (c.width !== pw || c.height !== ph) {
        c.width = pw
        c.height = ph
      }
      ctx.setTransform(densidade, 0, 0, densidade, 0, 0)
      ctx.clearRect(0, 0, largura, altura)
      paleta.current ??= lerPaleta(caixa)
      if (folha.current?.faixa !== faixa(largura)) folha.current = { faixa: faixa(largura), f: folhaPara(EXEMPLO.texto, leitura.achados, largura) }
      const chave = `${largura}x${altura}:${l}`
      if (nomes.current?.chave !== chave) nomes.current = { chave, n: arrumarNomes(ctx, folha.current.f, largura, altura, (ids) => ids.map(nome).join(' + '), FONTES.sans) }
      const e = estado.current
      const q = e.parado ? { inclinacao: 1, sobe: 1 } : quadro(e.tempo)
      const balanco = e.parado ? 0 : Math.sin((e.tempo / 12) * 2 * Math.PI) * 0.05 * q.inclinacao
      const cam = { inclinacao: Math.min(1, Math.max(0, q.inclinacao + e.inclina)), giro: e.giro + balanco, sobe: q.sobe, largura, altura }
      desenhar(ctx, folha.current.f, cam, paleta.current, nomes.current.n, FONTES)
    }
    pintar.current()
  })

  useEffect(() => {
    const caixa = palco.current
    if (!caixa) return
    const e = estado.current
    const pouco = matchMedia('(prefers-reduced-motion: reduce)')
    let visivel = false
    let pedido = 0
    let antes = 0
    e.parado = pouco.matches

    const passo = (agora: number) => {
      e.tempo += Math.min(0.05, Math.max(0, (agora - antes) / 1000))
      antes = agora
      e.giro += (e.giroAlvo - e.giro) * 0.06
      e.inclina += (e.inclinaAlvo - e.inclina) * 0.06
      pintar.current()
      pedido = requestAnimationFrame(passo)
    }
    const ajustar = () => {
      const roda = visivel && !document.hidden && !e.parado
      if (roda && !pedido) {
        antes = performance.now()
        pedido = requestAnimationFrame(passo)
      } else if (!roda && pedido) {
        cancelAnimationFrame(pedido)
        pedido = 0
      }
    }
    const movimento = () => {
      e.parado = pouco.matches
      e.giro = e.giroAlvo = e.inclina = e.inclinaAlvo = 0
      ajustar()
      pintar.current()
    }
    const olho = new IntersectionObserver(([x]) => {
      visivel = x?.isIntersecting ?? false
      ajustar()
    })
    const tamanho = new ResizeObserver(() => pintar.current())
    olho.observe(caixa)
    tamanho.observe(caixa)
    pouco.addEventListener('change', movimento)
    document.addEventListener('visibilitychange', ajustar)
    // Com o texto dado, só baixa o recorte de caracteres que a maquete usa. Sem espaço, que está em todos os recortes.
    const sem = (s: string) => s.replace(/\s/g, '')
    const rotulos = leitura.achados.map((a) => `${a.nome.pt}${a.nome.en}${a.nome.es}`).join('')
    void Promise.all([document.fonts.load(`16px ${FONTES.mono}`, sem(EXEMPLO.texto)), document.fonts.load(`600 12px ${FONTES.sans}`, sem(`${rotulos}+`))]).then(() => {
      // As medidas dos nomes mudam quando a fonte de verdade chega.
      nomes.current = null
      pintar.current()
    }, () => undefined)
    return () => {
      cancelAnimationFrame(pedido)
      olho.disconnect()
      tamanho.disconnect()
      pouco.removeEventListener('change', movimento)
      document.removeEventListener('visibilitychange', ajustar)
    }
  }, [])

  const apontar = (ev: PointerEvent<HTMLDivElement>) => {
    const e = estado.current
    if (e.parado) return
    const r = ev.currentTarget.getBoundingClientRect()
    e.giroAlvo = ((ev.clientX - r.left) / r.width - 0.5) * 0.16
    e.inclinaAlvo = ((ev.clientY - r.top) / r.height - 0.5) * 0.24
  }
  const soltar = () => {
    estado.current.giroAlvo = 0
    estado.current.inclinaAlvo = 0
  }

  const marcados = leitura.achados.filter((a) => a.sentido === 'contra' && a.trechos.length)
  const trechos = marcados.map((a) => `${a.trechos.map((x) => EXEMPLO.texto.slice(x.inicio, x.fim)).join(', ')} (${b(a.nome)})`).join('; ')
  const veredito = { golpe: t('parece golpe', 'looks like a scam', 'parece un fraude'), confira: t('melhor conferir', 'better check', 'mejor comprobar'), 'sem-sinal': t('sem sinal de golpe', 'no sign of a scam', 'sin señal de fraude') }[leitura.nivel]
  const eixos: [Eixo, string][] = [
    ['pressao', t('Como empurra', 'How it pushes', 'Cómo empuja')],
    ['pedido', t('O que pede', 'What it asks for', 'Qué pide')],
    ['prova', t('O que dá para conferir', 'What can be checked', 'Qué se puede comprobar')],
  ]

  return (
    <figure className="maquete">
      <div
        ref={palco}
        className="maquete-palco"
        role="img"
        aria-label={t(`Maquete da mensagem de exemplo. Trechos que sobem: ${trechos}.`, `Scale model of the sample message. Passages that rise: ${trechos}.`, `Maqueta del mensaje de ejemplo. Fragmentos que suben: ${trechos}.`)}
        onPointerMove={apontar}
        onPointerLeave={soltar}
        onPointerCancel={soltar}
      >
        <canvas ref={tela} />
      </div>
      <figcaption>
        <p>{t(
          `A mensagem de exemplo “${EXEMPLO.nome.pt}”, lida agora pela Isca, como uma maquete. Cada trecho marcado sobe como um bloco, e a altura é o peso que o detector deu ao sinal. O link não tem peso aprendido, então sobe até o piso que a própria Isca usa no desenho.`,
          `The sample message “${EXEMPLO.nome.en}”, read by Isca right now, as a scale model. Each flagged passage rises as a block, and its height is the weight the detector gave that signal. The link has no learned weight, so it rises to the floor Isca itself uses for drawing.`,
          `El mensaje de ejemplo “${EXEMPLO.nome.es}”, leído ahora por Isca, como una maqueta. Cada fragmento marcado sube como un bloque, y la altura es el peso que el detector dio a la señal. El enlace no tiene peso aprendido, así que sube hasta el piso que la propia Isca usa en el dibujo.`,
        )}</p>
        {l !== 'pt' && <p className="traducao">{l === 'es' ? EXEMPLO.es : EXEMPLO.en}</p>}
        <p className="maquete-nota">{t('Nota', 'Score', 'Nota')} <b>{num(leitura.chance * 100)}</b> {t('de 100', 'out of 100', 'de 100')}: {veredito}.</p>
        <ul className="maquete-eixos">
          {eixos.map(([e, n]) => <li key={e} data-eixo={e}>{n}</li>)}
        </ul>
      </figcaption>
    </figure>
  )
}
