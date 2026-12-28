import { useMemo, useState } from 'react'
import { ler } from '../../motor/ler.ts'
import { Anotada } from './Anotada.tsx'
import { useLingua } from './lingua.tsx'
import { RODADA } from './rodada.ts'

const embaralhar = <T,>(a: T[]): T[] => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j] as T, r[i] as T] } return r }

export function Treino() {
  const { t, b, l } = useLingua()
  const [ordem, setOrdem] = useState(() => embaralhar(RODADA))
  const [respostas, setRespostas] = useState<boolean[]>([])
  const [vendo, setVendo] = useState(false)
  const i = vendo ? respostas.length - 1 : respostas.length
  const m = ordem[i]
  const leitura = useMemo(() => (m ? ler(m.texto) : null), [m])
  const conta = respostas.reduce((s, r, k) => { const g = (ordem[k] as (typeof RODADA)[number]).golpe; return { pegou: s.pegou + Number(g && r), escapou: s.escapou + Number(g && !r), falso: s.falso + Number(!g && r), certo: s.certo + Number(!g && !r) } }, { pegou: 0, escapou: 0, falso: 0, certo: 0 })
  const responder = (r: boolean) => { setRespostas([...respostas, r]); setVendo(true) }
  const denovo = () => { setOrdem(embaralhar(RODADA)); setRespostas([]); setVendo(false) }
  return (
    <div className="pagina">
      <h1>{t('Desconfiar de tudo também é errar', 'Distrusting everything is also a mistake', 'Desconfiar de todo también es un error')}</h1>
      <p className="abertura">{t('Dez mensagens, metade verdadeira. O treino conta o golpe que passou e a mensagem boa que você recusou.', 'Ten messages, half of them genuine. Training counts the scams you missed and the good messages you rejected.', 'Diez mensajes, la mitad verdaderos. La práctica cuenta el fraude que pasó y el mensaje bueno que usted rechazó.')}</p>
      {m && leitura ? (
        <div className="painel jogo">
          <progress max={10} value={respostas.length} aria-label={t('Andamento', 'Progress', 'Avance')} />
          <p className="origem">{b(m.origem)}</p>
          <p className="mensagem" lang="pt-BR" data-testid="treino-msg">{vendo ? <Anotada texto={m.texto} achados={leitura.achados} /> : m.texto}</p>
          {l !== 'pt' && <p className="traducao">{l === 'es' ? m.es : m.en}</p>}
          {vendo ? (
            <div role="status" data-testid="treino-resposta">
              <p className="frase">{respostas[i] === m.golpe ? t('Isso.', 'Right.', 'Eso es.') : m.golpe ? t('Essa passou.', 'That one got through.', 'Ese pasó.') : t('Essa era verdadeira.', 'That one was genuine.', 'Ese era verdadero.')} {b(m.porque)}</p>
              <p>{t('Nota da Isca:', 'Isca’s score:', 'Nota de Isca:')} {Math.round(leitura.chance * 100)}{(leitura.nivel !== 'sem-sinal') !== m.golpe && t('. Aqui ela também errou.', '. It got this one wrong too.', '. Aquí ella también falló.')}</p>
              <div className="ferramentas"><button type="button" className="forte" autoFocus onClick={() => setVendo(false)}>{respostas.length === 10 ? t('Ver o resultado', 'See the result', 'Ver el resultado') : t('Próxima', 'Next', 'Siguiente')}</button></div>
            </div>
          ) : <div className="ferramentas"><button type="button" className="forte" onClick={() => responder(true)}>{t('É golpe', 'It is a scam', 'Es fraude')}</button><button type="button" onClick={() => responder(false)}>{t('É verdadeira', 'It is genuine', 'Es verdadero')}</button></div>}
        </div>
      ) : (
        <div className="painel jogo" role="status" data-testid="treino-fim">
          <p className="frase">{t(`Você pegou ${conta.pegou} de 5 golpes e recusou ${conta.falso} de 5 mensagens verdadeiras.`, `You caught ${conta.pegou} of 5 scams and rejected ${conta.falso} of 5 genuine messages.`, `Usted detectó ${conta.pegou} de 5 fraudes y rechazó ${conta.falso} de 5 mensajes verdaderos.`)}</p>
          <p>{conta.escapou > conta.falso ? t('Olhe primeiro o que a mensagem pede. A história vem depois.', 'Look first at what the message asks for. The story comes second.', 'Mire primero lo que pide el mensaje. La historia viene después.') : conta.falso > 0 ? t('Mensagem boa costuma trazer um detalhe seu e mandar você para o app que já tem.', 'Good messages usually carry a detail of yours and send you to the app you already have.', 'El mensaje bueno suele traer un detalle suyo y mandarlo a la app que ya tiene.') : t('Você olhou para o pedido, não para o susto.', 'You looked at the request, not at the scare.', 'Usted miró el pedido, no el susto.')}</p>
          <div className="ferramentas"><button type="button" className="forte" onClick={denovo}>{t('Treinar de novo', 'Train again', 'Practicar de nuevo')}</button></div>
        </div>
      )}
      <p className="nota-pe">{t('Mensagens escritas para o projeto. O resultado não é guardado.', 'Messages written for this project. Results are not stored.', 'Mensajes escritos para el proyecto. El resultado no se guarda.')}</p>
    </div>
  )
}
