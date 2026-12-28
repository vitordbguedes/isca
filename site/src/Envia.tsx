import { useMemo, useState } from 'react'
import { chave, revisar } from '../../motor/revisar.ts'
import { Anotada } from './Anotada.tsx'
import { ENVIADAS } from './exemplos.ts'
import { useCopia, Veredito } from './Leitor.tsx'
import { useLingua } from './lingua.tsx'

export function Envia() {
  const { t, b, l } = useLingua()
  const [texto, setTexto] = useState((ENVIADAS[0] as (typeof ENVIADAS)[number]).texto)
  const [ok, copiar] = useCopia()
  const revisao = useMemo(() => revisar(texto), [texto])
  const exemplo = ENVIADAS.find((e) => e.texto === texto)

  return (
    <div className="mesa">
      <div className="folha">
        <p className="intro">{t('Para quem envia. A Isca marca o que o golpe também usa e sugere um texto que manda a pessoa pelo caminho que ela já conhece.', 'For people who send messages. Isca marks what scams also use and suggests a text that sends people through the path they already know.', 'Para quien envía. Isca marca lo que el fraude también usa y sugiere un texto que manda a la persona por el camino que ya conoce.')}</p>
        <div className="exemplos" role="group" aria-label={t('Exemplos de envio', 'Sending samples', 'Ejemplos de envío')}>
          {ENVIADAS.map((e) => <button key={e.id} type="button" aria-pressed={e.texto === texto} onClick={() => setTexto(e.texto)}>{b(e.nome)}</button>)}
        </div>
        <div className={`campo ${texto.length > 260 ? 'campo-longo' : ''}`}>
          <div className="campo-marcas" aria-hidden="true"><Anotada texto={texto} achados={revisao.antes.achados} />{'\u200b'}</div>
          <textarea value={texto} onChange={(e) => setTexto(e.target.value)} aria-label={t('Mensagem a enviar', 'Message to send', 'Mensaje a enviar')} placeholder={t('Cole aqui a mensagem da marca', 'Paste the brand message here', 'Pegue aquí el mensaje de la marca')} rows={4} maxLength={4000} spellCheck={false} />
        </div>
        {l !== 'pt' && exemplo && <p className="traducao">{l === 'es' ? exemplo.es : exemplo.en}</p>}
        <div className="ferramentas">
          <button type="button" onClick={() => setTexto('')}>{t('Limpar', 'Clear', 'Limpiar')}</button>
        </div>
        {!revisao.antes.legivel && texto.trim().length > 12 && <p className="aviso">{t('Eu leio português do Brasil. Este texto é curto demais ou está em outra língua, então a leitura pode errar.', 'I read Brazilian Portuguese. This text is too short or in another language, so the reading may be wrong.', 'Leo portugués de Brasil. Este texto es demasiado corto o está en otra lengua, así que la lectura puede fallar.')}</p>}
        <p className="privado">{t('O texto não sai do seu aparelho. Não há servidor.', 'The text never leaves your device. There is no server.', 'El texto no sale de su aparato. No hay servidor.')}</p>
      </div>
      <div className="margem">
        {texto.trim() ? (
          <>
            <Veredito leitura={revisao.antes} />
            {revisao.trocas.length ? (
              <section className="trocas">
                <h3>{t('O que mudar', 'What to change', 'Qué cambiar')}</h3>
                <ul>
                  {revisao.trocas.map((x) => (
                    <li key={chave(x)}>
                      {x.antes ? <p><del>{x.antes}</del> {x.depois ? <ins>{x.depois}</ins> : null}</p> : <p><ins>{x.depois}</ins></p>}
                      <span>{b(x.porque)}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ) : <p className="vazio">{t('Não achei troca a sugerir neste texto.', 'I found no change to suggest in this text.', 'No encontré un cambio que sugerir en este texto.')}</p>}
            <section className="depois">
              <h3>{t('Texto sugerido', 'Suggested text', 'Texto sugerido')}</h3>
              <p className="sugerido">{revisao.texto || t('Nada restou depois das trocas.', 'Nothing remained after the changes.', 'No quedó nada después de los cambios.')}</p>
              <p className="nivel-depois">{t('Leitura depois da troca: ', 'Reading after the change: ', 'Lectura después del cambio: ')}<b>{revisao.depois.nivel === 'golpe' ? t('parece golpe', 'looks like a scam', 'parece un fraude') : revisao.depois.nivel === 'confira' ? t('melhor conferir', 'better check', 'mejor comprobar') : t('sem sinal de golpe', 'no sign of a scam', 'sin señal de fraude')}</b></p>
              <div className="acoes">
                <button type="button" onClick={() => copiar(revisao.texto)}>{ok ? t('Copiado', 'Copied', 'Copiado') : t('Copiar o texto sugerido', 'Copy the suggested text', 'Copiar el texto sugerido')}</button>
              </div>
            </section>
          </>
        ) : <p className="vazio">{t('Cole uma mensagem ou escolha um exemplo.', 'Paste a message or pick a sample.', 'Pegue un mensaje o elija un ejemplo.')}</p>}
      </div>
    </div>
  )
}
