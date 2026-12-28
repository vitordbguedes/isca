import { ler, type LeituraCompleta } from './ler.ts'
import type { Bi } from './tipos.ts'

/**
 * Revisão de mensagem de marca antes do envio.
 * Cada troca tira da mensagem algo que o golpe também usa e põe no lugar algo que o golpe não consegue dar:
 * data, caminho que a pessoa já conhece, detalhe da compra.
 */
export type Troca = { id: string; inicio: number; fim: number; antes: string; depois: string; porque: Bi }
export type Revisao = { antes: LeituraCompleta; trocas: Troca[]; texto: string; depois: LeituraCompleta }

type Assunto = 'cobranca' | 'oferta' | 'pedido' | 'conta' | 'geral'
type Regra = { id: string; acha: RegExp; troca: (g: RegExpMatchArray, a: Assunto) => string; porque: Bi }

const bi = (pt: string, en: string, es: string): Bi => ({ pt, en, es })
/** `\b` do JavaScript não enxerga acento: "últimas" começaria no "l". */
const re = (fonte: string): RegExp => new RegExp(fonte.replaceAll('\\b', '(?:(?<![\\p{L}\\d])(?=[\\p{L}\\d])|(?<=[\\p{L}\\d])(?![\\p{L}\\d]))'), 'giu')
/** Endereço escrito, `[link]`, `<URL>`. */
const LINK = String.raw`(?:https?:[/][/]\S+|(?:\[|<|[{])\s*(?:url|link|website|payment link|site|seu ?site)[^\]>}]*(?:\]|>|[}])|\b[a-z0-9-]+(?:\.[a-z0-9-]+)+[/]\S+)`
const VERBO = '(?:clique|acesse|toque|pague|compre|resgate|veja|saiba|visite|rastreie|acompanhe|cadastre-se|confira|regularize|rsvp|explore|finalize|garanta|renove)'
const CAMINHO: Record<Assunto, string> = {
  cobranca: 'pague pelo nosso app ou pelo boleto que você já recebeu.',
  oferta: 'está no nosso app e no site.',
  pedido: 'acompanhe em Meus pedidos, no nosso app.',
  conta: 'abra o nosso app para ver.',
  geral: 'os detalhes estão no nosso app.',
}

const REGRAS: Regra[] = [
  { id: 'link', acha: re(String.raw`\bevite\b[^.!?\n]{0,30}\bpagando\b[^.!?\n]{0,12}?${LINK}[.!]?|(?:\b(?:ou|e|para (?:mais informações|começar|regularizar|isso|discutir)),? )?\b${VERBO}\b[^.!?\n]{0,34}?${LINK}[.!]?`), troca: (_, a) => CAMINHO[a], porque: bi('Link no meio da frase é a parte que o golpe mais copia. Mande a pessoa pelo caminho que ela já conhece.', 'A link inside the sentence is what scams copy most. Send people through the path they already know.', 'Un enlace en medio de la frase es lo que el fraude más copia. Envíe a la persona por el camino que ya conoce.') },
  { id: 'link-solto', acha: re(String.raw`(?:,? (?:em|no|na|aqui|acessando diretamente este link|está o seu link de pagamento|neste link|clicando neste link|clicando aqui)\b)?\s*[:–—-]?\s*${LINK}[.!]?`), troca: (g, a) => (a === 'oferta' || /\bem\b/i.test(g[0]) ? 'no nosso app ou site.' : `. ${CAMINHO[a]}`), porque: bi('Endereço solto obriga a pessoa a confiar sem conferir.', 'A bare address forces people to trust without checking.', 'Una dirección suelta obliga a confiar sin comprobar.') },
  { id: 'alarme', acha: re(String.raw`\bse não foi você\b,?[^.!?\n]*(?:[.!]\s*ligue agora)?[.!]?`), troca: () => 'Se não foi você, abra o app ou ligue para o número no verso do cartão.', porque: bi('Quem leva um susto precisa de um caminho que não venha da mensagem.', 'A scared person needs a path that does not come from the message.', 'Quien recibe un susto necesita un camino que no venga del mensaje.') },
  { id: 'aviso-final', acha: re(String.raw`\b(?:aviso final|último aviso|urgente|atenção)\b\s*[:!]\s*`), troca: () => '', porque: bi('Etiqueta de urgência não informa nada que a data já não diga.', 'An urgency label says nothing the date does not already say.', 'Una etiqueta de urgencia no informa nada que la fecha ya no diga.') },
  { id: 'tempo', acha: re(String.raw`\b(?:oferta válida |promoção )?por tempo limitado\b|\btempo limitado\b;?`), troca: () => 'válido até [data].', porque: bi('Data dá para conferir. "Tempo limitado" só apressa.', 'A date can be checked. "Limited time" only rushes.', 'Una fecha se puede comprobar. "Tiempo limitado" solo apura.') },
  { id: 'so-hoje', acha: re(String.raw`\b(?:apenas|somente|só) hoje\b`), troca: () => 'até 23h59 de [data]', porque: bi('Data e hora dão a mesma informação sem empurrar.', 'Date and time give the same information without pushing.', 'Fecha y hora dan la misma información sin empujar.') },
  { id: 'corra', acha: re(String.raw`\bcorra para aproveitar\b`), troca: () => 'aproveite', porque: bi('O convite funciona sem a corrida.', 'The invitation works without the race.', 'La invitación funciona sin la carrera.') },
  { id: 'ultimas', acha: re(String.raw`\b(?:últimas horas|última chance|piscou e perdeu|corra, (?:a|esta) oferta [^.!?\n]*|corra|não (?:perca|fique de fora)(?: dess[ae]| a diversão)?)\s*[!.:]+\s*`), troca: () => '', porque: bi('Pressa sem data é o que mais aproxima uma oferta de um golpe.', 'Rush without a date is what brings an offer closest to a scam.', 'Prisa sin fecha es lo que más acerca una oferta a un fraude.') },
  { id: 'esgote', acha: re(String.raw`,? ?\bantes que (?:esgotem?|acabem?)\b(?: aqui)?`), troca: () => 'enquanto houver estoque', porque: bi('Diga o limite real, não a ameaça de perder.', 'State the real limit, not the threat of losing out.', 'Diga el límite real, no la amenaza de perder.') },
  { id: 'evite', acha: re(String.raw`(?:,? ?\be\b|,? ?\bpara\b)?\s*\bevit(?:e|ar)\b (?:cobranças? de |maiores )?(?:multas?|juros|transtornos|contratempos|interrupç\p{L}+|qualquer outra ação)[^.!?:\n]*?(?=[.!:]|, |$)[,!:]?`), troca: () => '', porque: bi('Ameaça genérica assusta quem já pagou. Se há multa, diga quanto e a partir de quando.', 'A generic threat scares people who already paid. If there is a fine, say how much and from when.', 'Una amenaza genérica asusta a quien ya pagó. Si hay multa, diga cuánto y a partir de cuándo.') },
  { id: 'agora', acha: re(String.raw` ?\b(?:agora mesmo|agora|imediatamente|o quanto antes)\b(?=[.!:,]|\s*$| (?:em|e|para|pelo|no|na|clicando)\b)`), troca: () => '', porque: bi('A frase diz o mesmo sem a palavra que apressa.', 'The sentence says the same without the rushing word.', 'La frase dice lo mismo sin la palabra que apura.') },
  { id: 'consequencia', acha: re(String.raw`[^.!?\n]*\b(?:será cancelad[ao]|serão? encaminhad[ao]|podem ser pausados|pode interromper)\b[^.!?:\n]*(?:[.!]|(?=:)|$)`), troca: () => 'Se precisar de outro prazo ou de parcelar, é só pedir pelo app.', porque: bi('Consequência vem melhor depois da saída. Ofereça a saída primeiro.', 'Consequences land better after a way out. Offer the way out first.', 'La consecuencia llega mejor después de la salida. Ofrezca la salida primero.') },
  { id: 'responda', acha: re(String.raw`[^.!?\n]*\b(?:responda|envie)\b[^.!?\n]*\b(?:sim|plan|1|boleto)\b[^.!?\n]*[.!]?`), troca: () => 'Para falar com a gente, use o chat do app.', porque: bi('Responder a um número desconhecido é o hábito que o golpe explora.', 'Replying to an unknown number is the habit scams exploit.', 'Responder a un número desconocido es el hábito que el fraude explota.') },
]

function assuntoDe(t: string): Assunto {
  if (/fatura|boleto|pagamento|mensalidade|vence|débito|saldo|dívida|crediário|parcela|valor em aberto|pendência/i.test(t)) return 'cobranca'
  if (/pedido|entrega|rastre|a caminho|encomenda/i.test(t) && !/desconto|oferta/i.test(t)) return 'pedido'
  if (/desconto|oferta|promoç|cupom|% off|black friday|frete grátis|compre|resgat|brinde|pontos/i.test(t)) return 'oferta'
  if (/conta|cadastro|senha|cartão|empréstimo|login/i.test(t)) return 'conta'
  return 'geral'
}

function acharTrocas(texto: string): Troca[] {
  const a = assuntoDe(texto)
  const r: Troca[] = []
  for (const x of REGRAS) {
    for (const g of texto.matchAll(x.acha)) {
      const inicio = g.index
      const fim = inicio + g[0].length
      if (!g[0].trim() || r.some((t) => inicio < t.fim && fim > t.inicio)) continue
      r.push({ id: x.id, inicio, fim, antes: g[0].trim(), depois: x.troca(g, a).trim(), porque: x.porque })
    }
  }
  return r.sort((p, q) => p.inicio - q.inicio)
}

const PROVAS: { id: string; falta: (t: string, a: Assunto) => boolean; frase: (a: Assunto) => string; porque: Bi }[] = [
  { id: 'detalhe', falta: (t, a) => (a === 'cobranca' || a === 'pedido') && !/(?:pedido|fatura|contrato)[^.!?\n]{0,12}(?:\d{4}|\[)|final \[?\d/i.test(t), frase: (a) => (a === 'pedido' ? 'Pedido final [1234], feito em [data].' : 'Referente à compra de [data], contrato final [1234].'), porque: bi('Um detalhe que só você e o cliente têm vale mais que qualquer selo.', 'A detail only you and the customer share is worth more than any badge.', 'Un detalle que solo usted y el cliente tienen vale más que cualquier sello.') },
  { id: 'nao-pedimos', falta: (t) => !/não (?:pedimos|compartilhe|solicitamos)|nunca/i.test(t), frase: () => 'Não pedimos senha nem código por mensagem.', porque: bi('A frase protege quem recebe a sua e quem vai receber a falsa.', 'This line protects those who get yours and those who will get the fake one.', 'La frase protege a quien recibe el suyo y a quien va a recibir el falso.') },
]

function limpar(t: string): string {
  return t.replace(/\s+([.,!?;:])/g, '$1').replace(/,\s*\./g, '.').replace(/[Cc]aso contrário, /g, 'Se preferir, ').replace(/([.!?])(?:\s*[.;:,])+/g, '$1').replace(/[,;:–—-]\s*([.!?])/g, '$1').replace(/^[\s.,;:!–—-]+/, '').replace(/\s{2,}/g, ' ').replace(/([a-zà-ú\])])\s*\n/gi, '$1\n').replace(/([.!?]\s+)([a-zà-ú])/g, (_, p: string, c: string) => p + c.toUpperCase()).replace(/^([a-zà-ú])/, (c) => c.toUpperCase()).trim()
}

/** Aplica as trocas aceitas e acrescenta a prova que falta. `aceitas` vazio aplica tudo. */
export function aplicar(texto: string, trocas: Troca[], aceitas?: Set<string>): string {
  let r = ''
  let i = 0
  const vistas = new Set<string>()
  for (const t of trocas) {
    if (t.fim === t.inicio || (aceitas && !aceitas.has(chave(t)))) continue
    r += texto.slice(i, t.inicio)
    if (!vistas.has(t.depois)) r += (t.depois && !/[\s(]$/.test(r) && !/^[.,]/.test(t.depois) && r ? ' ' : '') + t.depois + (t.depois && /^\w/.test(texto.slice(t.fim)) ? ' ' : '')
    if (t.depois) vistas.add(t.depois)
    i = t.fim
  }
  r = limpar(r + texto.slice(i))
  for (const t of trocas) if (t.fim === t.inicio && t.depois && (!aceitas || aceitas.has(chave(t)))) r = `${/[.!?…]$/.test(r) ? r : `${r}.`} ${t.depois}`
  return r
}

export const chave = (t: Troca): string => `${t.id}:${t.inicio}`

export function revisar(texto: string): Revisao {
  const antes = ler(texto)
  const trocas = acharTrocas(texto)
  const a = assuntoDe(texto)
  if (antes.nivel !== 'sem-sinal' || trocas.length) for (const p of PROVAS) if (p.falta(texto, a)) trocas.push({ id: p.id, inicio: texto.length, fim: texto.length, antes: '', depois: p.frase(a), porque: p.porque })
  const novo = aplicar(texto, trocas)
  return { antes, trocas, texto: novo, depois: ler(novo) }
}
