import { useState } from 'react'
import { ler } from '../../motor/ler.ts'
import { useCopia } from './Leitor.tsx'
import { useLingua } from './lingua.tsx'
import { empacotar, MAX_LETRAS, MAX_MENSAGENS, type Pergunta } from './meuTreino.ts'

/** Monta um treino com as mensagens de quem acessa, para jogar aqui ou mandar para a família ou a equipe. */
export function Montar({ jogar }: { jogar: (l: Pergunta[]) => void }) {
  const { t } = useLingua()
  const [texto, setTexto] = useState('')
  const [lista, setLista] = useState<Pergunta[]>([])
  const [ok, copiar] = useCopia()
  const cheio = lista.length >= MAX_MENSAGENS
  const por = (golpe: boolean) => {
    if (!texto.trim() || cheio) return
    setLista([...lista, { id: `${Date.now()}`, golpe, texto: texto.trim() }])
    setTexto('')
  }
  const link = () => `${location.origin}${location.pathname}#/treino?t=${empacotar(lista)}`
  return (
    <section className="montar">
      <h2>{t('Monte um treino com as suas mensagens', 'Build a training round with your own messages', 'Arme una práctica con sus mensajes')}</h2>
      <p>{t('Use as que chegaram para você ou as que a sua empresa manda. Depois jogue ou envie o link para a família ou a equipe.', 'Use the ones you received or the ones your company sends. Then play, or send the link to family or team.', 'Use los que recibió o los que envía su empresa. Después juegue o mande el enlace a la familia o al equipo.')}</p>
      <label htmlFor="nova">{t('Mensagem', 'Message', 'Mensaje')}</label>
      <textarea id="nova" rows={3} maxLength={MAX_LETRAS} value={texto} disabled={cheio} onChange={(e) => setTexto(e.target.value)} />
      <div className="ferramentas">
        <button type="button" disabled={!texto.trim()} onClick={() => por(true)}>{t('Adicionar como golpe', 'Add as a scam', 'Agregar como fraude')}</button>
        <button type="button" disabled={!texto.trim()} onClick={() => por(false)}>{t('Adicionar como verdadeira', 'Add as genuine', 'Agregar como verdadero')}</button>
      </div>
      {lista.length > 0 && (
        <>
          <ol data-testid="montadas">
            {lista.map((p) => (
              <li key={p.id}>
                <span>{p.texto}</span>
                <small>{p.golpe ? t('golpe', 'scam', 'fraude') : t('verdadeira', 'genuine', 'verdadero')} · {t('nota da Isca', 'Isca’s score', 'nota de Isca')} {Math.round(ler(p.texto).chance * 100)}</small>
                <button type="button" onClick={() => setLista(lista.filter((x) => x.id !== p.id))} aria-label={`${t('Tirar', 'Remove', 'Quitar')}: ${p.texto.slice(0, 40)}`}>{t('Tirar', 'Remove', 'Quitar')}</button>
              </li>
            ))}
          </ol>
          <div className="ferramentas">
            <button type="button" className="forte" onClick={() => jogar(lista)}>{t('Jogar este treino', 'Play this round', 'Jugar esta práctica')}</button>
            <button type="button" onClick={() => copiar(link())}>{ok ? t('Link copiado', 'Link copied', 'Enlace copiado') : t('Copiar o link do treino', 'Copy the round link', 'Copiar el enlace')}</button>
          </div>
          <p className="nota-pe">{t('As mensagens vão dentro do link, e quem recebe consegue ler. Tire nomes, telefones e códigos antes.', 'The messages travel inside the link, and whoever gets it can read them. Remove names, phone numbers and codes first.', 'Los mensajes van dentro del enlace, y quien lo recibe puede leerlos. Quite antes nombres, teléfonos y códigos.')}</p>
        </>
      )}
    </section>
  )
}
