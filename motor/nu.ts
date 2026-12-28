import type { Achado, Bi, Leitura } from './tipos.ts'

/** O que sobra da mensagem quando a pressa, o medo e o prêmio saem: só o que ela quer que a pessoa faça. */
export type Nu = { pedidos: Bi[]; tirado: string[] }

const VALOR = /R\$\s?\d[\d.]*(?:,\d{2})?|\b\d{1,3}(?:\.\d{3})+(?:,\d{2})?\b|\b\d+,\d{2}\b/g
const FONE = /\b0[38]00[\s-]?\d{3}[\s-]?\d{4}\b|\(?\b\d{2}\)?\s?9?\d{4}-?\d{4}\b/

/** O valor do pedido é o que está mais perto do trecho que pede, não o primeiro do texto: o golpe anuncia um ganho e cobra outro número. */
function valorPerto(texto: string, a: Achado): string | null {
  const centro = a.trechos[0]?.inicio ?? 0
  const v = [...texto.matchAll(VALOR)].sort((x, y) => Math.abs(x.index - centro) - Math.abs(y.index - centro))[0]
  return v ? (v[0].startsWith('R$') ? v[0] : `R$ ${v[0]}`) : null
}

const bi = (pt: string, en: string, es: string): Bi => ({ pt, en, es })

export function pedidoNu(l: Leitura): Nu {
  const pedidos: Bi[] = []
  const ids = new Set(l.achados.map((a) => a.id))
  const fone = l.texto.match(FONE)?.[0]
  const host = l.links.find((x) => x.host)?.host
  for (const a of l.achados) {
    if (a.eixo !== 'pedido' || a.sentido !== 'contra') continue
    const v = valorPerto(l.texto, a)
    const de = v ? ` ${v}` : ''
    if (a.id === 'pagar') pedidos.push(v ? bi(`Pague${de}.`, `Pay${de}.`, `Pague${de}.`) : bi('Pague.', 'Pay.', 'Pague.'))
    else if (a.id === 'emprestar' && !ids.has('pagar')) pedidos.push(v ? bi(`Mande${de}.`, `Send${de}.`, `Envíe${de}.`) : bi('Mande dinheiro.', 'Send money.', 'Envíe dinero.'))
    else if (a.id === 'devolver') pedidos.push(v ? bi(`Mande${de} para outra chave.`, `Send${de} to another key.`, `Envíe${de} a otra clave.`) : bi('Mande o dinheiro para outra chave.', 'Send the money to another key.', 'Envíe el dinero a otra clave.'))
    else if (a.id === 'dar-codigo') pedidos.push(bi('Entregue o seu código ou a sua senha.', 'Hand over your code or password.', 'Entregue su código o su contraseña.'))
    else if (a.id === 'dar-dados') pedidos.push(bi('Entregue os seus dados.', 'Hand over your personal data.', 'Entregue sus datos.'))
    else if (a.id === 'instalar') pedidos.push(bi('Instale um programa ou mostre a sua tela.', 'Install a program or share your screen.', 'Instale un programa o muestre su pantalla.'))
    else if (a.id === 'ligar') pedidos.push(fone ? bi(`Ligue para ${fone}.`, `Call ${fone}.`, `Llame al ${fone}.`) : bi('Ligue para o número da mensagem.', 'Call the number in the message.', 'Llame al número del mensaje.'))
    else if (a.id === 'abrir-link') pedidos.push(host ? bi(`Abra ${host}.`, `Open ${host}.`, `Abra ${host}.`) : bi('Abra o link.', 'Open the link.', 'Abra el enlace.'))
    else if (a.id === 'mudar-canal' && !ids.has('numero-novo')) pedidos.push(bi('Continue a conversa em outro lugar.', 'Move the conversation somewhere else.', 'Siga la conversación en otro lugar.'))
    else if (a.id === 'responder') pedidos.push(bi('Responda a este número.', 'Reply to this number.', 'Responda a este número.'))
  }
  const tirado = [...new Set(l.achados.filter((a) => a.eixo === 'pressao').flatMap((a) => a.trechos.map((t) => l.texto.slice(t.inicio, t.fim).trim())))]
  return { pedidos, tirado }
}
