import { useLingua } from './lingua.tsx'

export function Cai() {
  const { t } = useLingua()
  const passos = [
    t('Pare o que a mensagem pediu. Não pague de novo, não passe outro código e não instale mais nada.', 'Stop what the message asked. Do not pay again, do not send another code and do not install anything else.', 'Pare lo que el mensaje pidió. No pague de nuevo, no envíe otro código y no instale nada más.'),
    t('Abra o app do banco pelo ícone que você já tinha. Veja o extrato. Se saiu um Pix, peça a devolução por lá e avise o banco na hora.', 'Open your bank app from the icon you already had. Check the statement. If a Pix left, ask for the return there and tell the bank at once.', 'Abra la aplicación del banco por el icono que usted ya tenía. Vea el extracto. Si salió un Pix, pida la devolución allí y avise al banco en el momento.'),
    t('Guarde a mensagem, o número, o link e o comprovante. Não apague a conversa.', 'Keep the message, the number, the link and the receipt. Do not delete the conversation.', 'Guarde el mensaje, el número, el enlace y el comprobante. No borre la conversación.'),
    t('Mostre o que aconteceu para alguém de confiança. Golpe pede silêncio.', 'Show what happened to someone you trust. Scams ask for silence.', 'Muestre lo que pasó a alguien de confianza. El fraude pide silencio.'),
    t('Se passou senha, código ou abriu a tela, troque a senha pelo app oficial e peça ao banco para encerrar sessões estranhas.', 'If you shared a password or code, or opened the screen, change the password in the official app and ask the bank to close strange sessions.', 'Si pasó una contraseña, un código o abrió la pantalla, cambie la contraseña en la aplicación oficial y pida al banco que cierre sesiones extrañas.'),
  ]
  return (
    <article className="pagina">
      <h2>{t('Já caí, e agora?', 'I already fell for it', 'Ya caí, ¿y ahora?')}</h2>
      <p>{t('A Isca lê a mensagem. Ela não desfaz um pagamento. Os passos abaixo usam o mesmo caminho que a leitura já pede: o app, o número antigo, alguém de confiança.', 'Isca reads the message. It does not undo a payment. The steps below use the same path the reading already asks for: the app, the old number, someone you trust.', 'Isca lee el mensaje. No deshace un pago. Los pasos de abajo usan el mismo camino que la lectura ya pide: la aplicación, el número antiguo, alguien de confianza.')}</p>
      <ol className="passos">
        {passos.map((p) => <li key={p}>{p}</li>)}
      </ol>
      <p><a href="#/">{t('Voltar a ler uma mensagem', 'Back to reading a message', 'Volver a leer un mensaje')}</a></p>
    </article>
  )
}
