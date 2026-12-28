import type { Bi, LinkLido, SituacaoDominio } from './tipos.ts'
import { ENCURTADORES, HOSPEDAGENS, MARCAS, RESTRITOS, type Marca } from './marcas.ts'
import { dobrar, voltar, type Plano } from './texto.ts'

/** Terminações aceitas quando o endereço vem sem http. Fora desta lista, "casa.Obrigado" viraria link. */
const TLD = new Set('example test invalid com br net org gov edu app xyz top online site shop store info link live me io co vip club icu click cc tk ml ga cf gq pw ly gl gd to us uk pt es fr de it cn ru in id biz tech help pro bond cfd sbs lol monster rest buzz work support services digital cloud page dev website space fun win bid loan men party trade date racing stream download review life world today center company solutions network agency email group one bradesco lat ong tv ws la ai do ac ag am bz mobi asia onl fit cyou wiki'.split(' '))
const SEGUNDO_BR = new Set('com net org gov edu app blog b coop ind jus leg mil mp def eco emp tur tv art adv med log etc far flog fm g12 imb inf ong pro psi rec srv tec vet wiki dev ia social xyz sampa rio'.split(' '))
const SEGUNDO_OUTROS = new Set('co.uk org.uk com.pt org.pt com.ar com.mx com.co co.ao com.es com.tr co.in com.au'.split(' '))

/** "www.loja.itau.com.br" vira "itau.com.br". */
export function raizDoDominio(host: string): string {
  const p = host.split('.').filter(Boolean)
  if (p.length <= 2) return p.join('.')
  const dois = p.slice(-2).join('.')
  if (p.at(-1) === 'br' && SEGUNDO_BR.has(p.at(-2) as string)) return p.slice(-3).join('.')
  if (SEGUNDO_OUTROS.has(dois) || HOSPEDAGENS.includes(dois)) return p.slice(-3).join('.')
  return dois
}

/** Troca números e pares de letras que imitam outras: "1tau", "c0rreios", "rnagalu". */
export function desfazerTruque(s: string): string {
  return dobrar(s).replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/7/g, 't').replace(/\$/g, 's').replace(/rn/g, 'm').replace(/vv/g, 'w')
}

/** Distância de edição com troca de vizinhas, com corte em `max`. */
export function distancia(a: string, b: string, max = 2): number {
  if (Math.abs(a.length - b.length) > max) return max + 1
  let antes: number[] = []
  let linha = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const nova = [i]
    for (let j = 1; j <= b.length; j++) {
      const custo = a[i - 1] === b[j - 1] ? 0 : 1
      let v = Math.min((linha[j] as number) + 1, (nova[j - 1] as number) + 1, (linha[j - 1] as number) + custo)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, (antes[j - 2] as number) + 1)
      nova.push(v)
    }
    antes = linha
    linha = nova
  }
  return linha[b.length] as number
}

/** Procura marca dentro do endereço, inteira, disfarçada ou com uma letra trocada. */
function marcaNoEndereco(host: string): { marca: Marca; forma: 'inteira' | 'disfarcada' } | null {
  const partes = host.split(/[.-]/).filter((x) => x.length > 1 && !/^amazon(?:ia|as|ic|ense)|^meutimao|^incloud/.test(x))
  const colado = host.replace(/[.-]/g, '').replace(/amazon(?:ia|as|ic|ense)/g, '').replace(/incloud|apicloud|api-?cloud/g, '')
  const limpo = desfazerTruque(colado)
  let melhor: { marca: Marca; forma: 'inteira' | 'disfarcada'; n: number } | null = null
  for (const marca of MARCAS) {
    // "bb.com.br.validar-acesso.net": o endereço verdadeiro aparece, mas só como enfeite na frente.
    if (marca.dominios.some((d) => host.startsWith(`${d}.`) || host.includes(`.${d}.`) || host.startsWith(`${d}-`))) return { marca, forma: 'inteira' }
    for (const k of marca.chaves) {
      const curta = k.length <= 5
      const inteira = curta ? partes.some((p) => p === k || (k.length >= 4 && p.startsWith(k))) : colado.includes(k)
      const alvo = desfazerTruque(k)
      const disfarcada = !inteira && (curta ? partes.some((p) => p !== k && ((desfazerTruque(p) === alvo && /[^a-z]|rn|vv/.test(p)) || (k.length >= 4 && p.length > k.length && p.replace(/(.)\1+/g, '$1') === k.replace(/(.)\1+/g, '$1')))) : limpo.includes(alvo) || partes.some((p) => p.length >= 5 && distancia(desfazerTruque(p), alvo, 1) <= 1))
      if ((inteira || disfarcada) && (!melhor || k.length > melhor.n)) melhor = { marca, forma: inteira ? 'inteira' : 'disfarcada', n: k.length }
    }
  }
  return melhor
}

export function eOficial(raiz: string, host: string): Marca | null {
  return MARCAS.find((x) => x.dominios.some((d) => raiz === d || host === d || host.endsWith('.' + d))) ?? null
}

const bi = (pt: string, en: string, es: string): Bi => ({ pt, en, es })

export type Avaliacao = { host: string; raiz: string; situacao: SituacaoDominio; marca: Marca | null; motivo: Bi }

/** Diz de quem é o endereço, sem abrir a página. */
export function avaliarEndereco(hostBruto: string, citadas: Marca[] = []): Avaliacao {
  let host = hostBruto.toLowerCase().replace(/^www\./, '').replace(/\.$/, '')
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return { host, raiz: host, situacao: 'ip', marca: null, motivo: bi('O endereço é só um número, sem nome. Empresa não manda link assim.', 'The address is only a number, with no name. Companies do not send links like this.', 'La dirección es solo un número, sin nombre. Una empresa no envía enlaces así.') }
  const estranho = host.startsWith('xn--') || host.includes('.xn--') || /[^\x20-\x7e]/.test(host)
  if (estranho) host = [...host].map(dobrar).join('')
  const raiz = raizDoDominio(host)
  if (!estranho && /^(?:chat|api|wa)\.whatsapp\.com$|^wa\.me$|^t\.me$/.test(host)) return { host, raiz, situacao: 'desconhecido', marca: null, motivo: bi('Leva a uma conversa ou grupo. Qualquer pessoa cria um, com qualquer nome e foto.', 'It leads to a chat or group. Anyone can create one, with any name and picture.', 'Lleva a una conversación o grupo. Cualquiera crea uno, con cualquier nombre y foto.') }
  const dona = estranho ? null : eOficial(raiz, host)
  if (dona) {
    const troca = citadas.length > 0 && dona.setor !== 'governo' && dona.setor !== 'rede' && !citadas.some((c) => c.id === dona.id || c.setor === 'governo')
    return { host, raiz, situacao: 'oficial', marca: dona, motivo: troca ? bi(`O endereço é mesmo de ${dona.nome}, mas a mensagem fala em outra marca.`, `The address really belongs to ${dona.nome}, but the message mentions another brand.`, `La dirección sí es de ${dona.nome}, pero el mensaje habla de otra marca.`) : bi(`O endereço ${raiz} é mesmo de ${dona.nome}.`, `The address ${raiz} really belongs to ${dona.nome}.`, `La dirección ${raiz} sí es de ${dona.nome}.`) }
  }
  if (RESTRITOS.some((r) => host.endsWith('.' + r))) return { host, raiz, situacao: 'restrito', marca: null, motivo: bi(`Endereço terminado em .${RESTRITOS.find((r) => host.endsWith('.' + r))} só é entregue a quem comprova quem é.`, `Addresses ending in .${RESTRITOS.find((r) => host.endsWith('.' + r))} are only issued to verified institutions.`, `Las direcciones terminadas en .${RESTRITOS.find((r) => host.endsWith('.' + r))} solo se entregan a quien comprueba quién es.`) }
  if (ENCURTADORES.has(raiz) || ENCURTADORES.has(host)) return { host, raiz, situacao: 'encurtador', marca: null, motivo: bi('Link encurtado: não dá para ver aonde ele leva antes de abrir.', 'Shortened link: you cannot see where it goes before opening it.', 'Enlace acortado: no se puede ver a dónde lleva antes de abrirlo.') }
  const usada = marcaNoEndereco(host)
  if (usada) {
    const n = usada.marca.nome
    return { host, raiz, situacao: 'imita', marca: usada.marca, motivo: usada.forma === 'disfarcada' || estranho ? bi(`O endereço imita ${n} com letra trocada. O de verdade é ${usada.marca.dominios[0]}.`, `The address imitates ${n} with swapped letters. The real one is ${usada.marca.dominios[0]}.`, `La dirección imita ${n} con letras cambiadas. La verdadera es ${usada.marca.dominios[0]}.`) : bi(`O endereço usa o nome ${n}, mas o dono é outro. O de verdade é ${usada.marca.dominios[0]}.`, `The address uses the name ${n}, but someone else owns it. The real one is ${usada.marca.dominios[0]}.`, `La dirección usa el nombre ${n}, pero el dueño es otro. La verdadera es ${usada.marca.dominios[0]}.`) }
  }
  const citada = citadas.find((c) => c.dominios.length > 0)
  if (citada) return { host, raiz, situacao: 'outra-marca', marca: citada, motivo: bi(`A mensagem fala em ${citada.nome}, mas o link leva a ${raiz}. O endereço oficial é ${citada.dominios[0]}.`, `The message mentions ${citada.nome}, but the link goes to ${raiz}. The official address is ${citada.dominios[0]}.`, `El mensaje habla de ${citada.nome}, pero el enlace lleva a ${raiz}. La dirección oficial es ${citada.dominios[0]}.`) }
  if (HOSPEDAGENS.some((h) => host.endsWith('.' + h))) return { host, raiz, situacao: 'hospedagem', marca: null, motivo: bi('Página em hospedagem gratuita: qualquer pessoa publica ali em minutos.', 'Page on free hosting: anyone can publish there in minutes.', 'Página en hospedaje gratuito: cualquiera publica allí en minutos.') }
  return { host, raiz, situacao: 'desconhecido', marca: null, motivo: bi(`Não conheço o endereço ${raiz}. Isso não diz que é falso, só que eu não consigo confirmar o dono.`, `I do not know the address ${raiz}. That does not mean it is fake, only that I cannot confirm who owns it.`, `No conozco la dirección ${raiz}. Eso no dice que sea falsa, solo que no puedo confirmar el dueño.`) }
}

const RE_LINK = /(?:(https?):\/\/)?(?:[\w.%+-]+(?::[^\s@/]*)?@)?((?:[a-z0-9\u00a1-\uffff](?:[a-z0-9\u00a1-\uffff-]*[a-z0-9\u00a1-\uffff])?\.)+(?:[a-z]{2,24}|xn--[a-z0-9-]+)|\d{1,3}(?:\.\d{1,3}){3})(?::\d{2,5})?(\/[^\s"'<>]*)?/gi
const RE_EMAIL = /[\w.%+-]+@[\w-]+(?:\.[\w-]+)+/g
/** Link escondido por quem publicou a base ou escreveu o modelo: "<URL>", "[link]". */
const RE_MASCARA = /(?:<|\[|\{\{?)\s*(?:url|link|website url|payment link|link de pagamento|link para pagamento|link personalizado|url do site|seu ?site(?:\.com\.br)?|link do pedido)[^\]>}]{0,24}(?:>|\]|\}?\})/g

export function marcasCitadas(plano: string): Marca[] {
  return MARCAS.filter((x) => {
    x.texto.lastIndex = 0
    return x.texto.test(plano)
  })
}

export function lerLinks(original: string, p: Plano, citadas: Marca[]): LinkLido[] {
  const r: LinkLido[] = []
  const emails = [...original.matchAll(RE_EMAIL)].map((e) => [e.index, e.index + e[0].length] as const)
  for (const g of original.matchAll(RE_LINK)) {
    const [tudo, esquema, host, caminho] = g
    if (!host) continue
    const tld = host.split('.').at(-1)?.toLowerCase() ?? ''
    const numero = /^\d/.test(tld)
    if (numero ? !esquema && !caminho : !esquema && !TLD.has(tld)) continue
    if (!esquema && emails.some(([a, b]) => g.index >= a - 1 && g.index < b)) continue
    if (!esquema && !caminho && /^\d+(\.\d+)*$/.test(host)) continue
    const texto = tudo.replace(/[.,;:!?)\]]+$/, '')
    const a = avaliarEndereco(host, citadas)
    r.push({ inicio: g.index, fim: g.index + texto.length, texto, host: a.host, raiz: a.raiz, situacao: a.situacao, marca: a.marca?.nome ?? null, motivo: a.motivo })
  }
  for (const g of p.texto.matchAll(RE_MASCARA)) {
    r.push({ ...voltar(p, original, g.index, g.index + g[0].length), texto: g[0], host: null, raiz: null, situacao: 'mascarado', marca: null, motivo: bi('Há um link aqui, mas o endereço não está escrito.', 'There is a link here, but the address is not written.', 'Hay un enlace aquí, pero la dirección no está escrita.') })
  }
  return r.sort((x, y) => x.inicio - y.inicio)
}
