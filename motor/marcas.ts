/**
 * Endereços oficiais de marcas que aparecem em golpe no Brasil.
 * Cada domínio .br foi conferido no registro.br (RDAP) em 27/12/2026: o titular é a empresa ou o grupo dono da marca.
 * Exceção: google.com.br entrou pela presença na lista de mais acessados, sem consulta ao registro.br.
 * Os que não terminam em .br foram conferidos pela presença na lista de domínios mais acessados da Cisco Umbrella.
 * Quatro candidatos ficaram de fora porque o titular é outra empresa: uber.com.br, 99app.com.br, jtexpress.com.br e shopeepay.com.br.
 */
export type Marca = {
  id: string
  nome: string
  setor: 'banco' | 'governo' | 'loja' | 'entrega' | 'telefonia' | 'energia' | 'servico' | 'pontos' | 'saude' | 'rede'
  dominios: string[]
  /** Como a marca aparece no texto, já sem acento e em minúsculas. */
  texto: RegExp
  /** Como a marca aparece dentro de um endereço. */
  chaves: string[]
}

const m = (id: string, nome: string, setor: Marca['setor'], dominios: string, texto: RegExp, chaves: string): Marca => ({ id, nome, setor, dominios: dominios.split(' '), texto, chaves: chaves ? chaves.split(' ') : [] })

export const MARCAS: Marca[] = [
  m('itau', 'Itaú', 'banco', 'itau.com.br itaupersonnalite.com.br itau.b.br', /\bitau(?:card|uni\w*)?\b/g, 'itau itaucard'),
  m('bradesco', 'Bradesco', 'banco', 'bradesco.com.br banco.bradesco bradescopj.com.br bradescoprime.com.br bradescoseguros.com.br bradescosaude.com.br bradescocelular.com.br campanhasbradesco.com.br', /\bbrades(?:co|card)\b|\bbrada\b/g, 'bradesco bradescard'),
  m('santander', 'Santander', 'banco', 'santander.com.br santandernetibe.com.br santanderempresarial.com.br santanderinvestimentos.com.br santanderfinanciamentos.com.br santandercorretora.com.br', /\bsantander\b/g, 'santander'),
  m('bb', 'Banco do Brasil', 'banco', 'bb.com.br bb.b.br', /\bbanco do brasil\b|\bbb\b(?= ?(?:informa|estilo|sms|:|-))|\bbb-?informa\b|\bouro ?card\b/g, 'bancodobrasil ourocard bbinforma'),
  m('caixa', 'Caixa', 'banco', 'caixa.gov.br', /\bcaixa(?: ?tem| economica(?: federal)?| federal| informa| aviso|:)|\bapp caixa\b|\bcaixatem\b/g, 'caixatem caixaeconomica caixafgts caixafederal'),
  m('nubank', 'Nubank', 'banco', 'nubank.com.br', /\bnubank\b/g, 'nubank'),
  m('inter', 'Inter', 'banco', 'bancointer.com.br inter.co', /\bbanco inter\b|\binter informa\b/g, 'bancointer'),
  m('c6', 'C6 Bank', 'banco', 'c6bank.com.br', /\bc6(?: ?bank)?\b/g, 'c6bank'),
  m('picpay', 'PicPay', 'banco', 'picpay.com.br picpay.com', /\bpicpay\b/g, 'picpay'),
  m('mercadopago', 'Mercado Pago', 'banco', 'mercadopago.com.br', /\bmercado ?pago\b/g, 'mercadopago'),
  m('pagbank', 'PagBank', 'banco', 'pagbank.com.br pagseguro.com.br pagseguro.uol.com.br', /\bpag(?:bank|seguro)\b/g, 'pagbank pagseguro'),
  m('stone', 'Stone', 'banco', 'stone.com.br', /\bstone\b(?= (?:pagamentos|informa|maquininha))/g, 'stonepagamentos'),
  m('neon', 'Neon', 'banco', 'neon.com.br', /\bbanco neon\b/g, 'banconeon'),
  m('original', 'Banco Original', 'banco', 'original.com.br', /\bbanco original\b/g, 'bancooriginal'),
  m('xp', 'XP', 'banco', 'xpi.com.br', /\bxp investimentos\b/g, 'xpinvestimentos'),
  m('sicoob', 'Sicoob', 'banco', 'sicoob.com.br', /\bsicoob\b/g, 'sicoob'),
  m('sicredi', 'Sicredi', 'banco', 'sicredi.com.br', /\bsicredi\b/g, 'sicredi'),
  m('banrisul', 'Banrisul', 'banco', 'banrisul.com.br', /\bbanrisul\b/g, 'banrisul'),
  m('pan', 'Banco PAN', 'banco', 'bancopan.com.br', /\bbanco pan\b/g, 'bancopan'),
  m('digio', 'Digio', 'banco', 'digio.com.br', /\bdigio\b/g, 'digio'),
  m('serasa', 'Serasa', 'servico', 'serasa.com.br serasaexperian.com.br', /\bserasa\b/g, 'serasa limpanome'),
  m('spc', 'SPC Brasil', 'servico', 'spcbrasil.org.br', /\bspc(?: brasil)?\b/g, 'spcbrasil'),
  m('correios', 'Correios', 'entrega', 'correios.com.br maiscorreios.com.br', /\bcorreios?\b(?! eletronico)/g, 'correios'),
  m('loggi', 'Loggi', 'entrega', 'loggi.com.br loggi.com', /\bloggi\b/g, 'loggi'),
  m('jadlog', 'Jadlog', 'entrega', 'jadlog.com.br', /\bjadlog\b/g, 'jadlog'),
  m('total', 'Total Express', 'entrega', 'totalexpress.com.br', /\btotal express\b/g, 'totalexpress'),
  m('ifood', 'iFood', 'entrega', 'ifood.com.br ifood-static.com.br', /\bifood\b/g, 'ifood'),
  m('rappi', 'Rappi', 'entrega', 'rappi.com.br', /\brappi\b/g, 'rappi'),
  m('uber', 'Uber', 'servico', 'uber.com', /\buber\b/g, 'uber'),
  m('99', '99', 'servico', '99app.com', /\b99 ?(?:app|pop|taxi|food)\b/g, '99app 99food'),
  m('mercadolivre', 'Mercado Livre', 'loja', 'mercadolivre.com.br', /\bmercado ?livre\b|\bmercado envios\b/g, 'mercadolivre mercadoenvios'),
  m('magalu', 'Magalu', 'loja', 'magazineluiza.com.br magalu.com.br magalu.com magazinevoce.com.br magalupay.com.br', /\bmagalu\b|\bmagazine luiza\b/g, 'magalu magazineluiza'),
  m('americanas', 'Americanas', 'loja', 'americanas.com.br', /\b(?:lojas )?americanas\b/g, 'americanas'),
  m('shopee', 'Shopee', 'loja', 'shopee.com.br', /\bshopee\b/g, 'shopee'),
  m('amazon', 'Amazon', 'loja', 'amazon.com.br amazon.com', /\bamazon\b/g, 'amazon'),
  m('casasbahia', 'Casas Bahia', 'loja', 'casasbahia.com.br grupocasasbahia.com.br casasbahia-imagens.com.br', /\bcasas bahia\b/g, 'casasbahia'),
  m('olx', 'OLX', 'loja', 'olx.com.br', /\bolx\b/g, 'olx'),
  m('shein', 'Shein', 'loja', 'shein.com', /\bshein\b/g, 'shein'),
  m('aliexpress', 'AliExpress', 'loja', 'aliexpress.com', /\bali ?express\b/g, 'aliexpress'),
  m('netshoes', 'Netshoes', 'loja', 'netshoes.com.br', /\bnetshoes\b/g, 'netshoes'),
  m('renner', 'Renner', 'loja', 'lojasrenner.com.br', /\b(?:lojas )?renner\b/g, 'lojasrenner'),
  m('riachuelo', 'Riachuelo', 'loja', 'riachuelo.com.br fotos-riachuelo.com.br', /\briachuelo\b/g, 'riachuelo'),
  m('boticario', 'O Boticário', 'loja', 'boticario.com.br oboticario.com.br grupoboticario.com.br e-boticario.com.br', /\bboticario\b/g, 'boticario'),
  m('natura', 'Natura', 'loja', 'natura.com.br', /\bnatura\b(?= (?:cosmeticos|brasil))/g, 'naturacosmeticos'),
  m('carrefour', 'Carrefour', 'loja', 'carrefour.com.br carrefoursolucoes.com.br', /\bcarrefour\b/g, 'carrefour'),
  m('havan', 'Havan', 'loja', 'havan.com.br havanlojas.com.br', /\bhavan\b/g, 'havan'),
  m('kabum', 'KaBuM!', 'loja', 'kabum.com.br', /\bkabum\b/g, 'kabum'),
  m('enjoei', 'Enjoei', 'loja', 'enjoei.com.br', /\benjoei\b/g, 'enjoei'),
  m('vivo', 'Vivo', 'telefonia', 'vivo.com.br', /\bvivo\b(?= (?:informa|fibra|valoriza|movel)|:)/g, 'vivofibra minhavivo'),
  m('claro', 'Claro', 'telefonia', 'claro.com.br', /\bclaro\b(?= (?:informa|net|fibra|movel)|:)/g, 'minhaclaro'),
  m('tim', 'TIM', 'telefonia', 'tim.com.br timbrasil.com.br meutim.com.br', /\btim\b(?= (?:informa|live|brasil|beta)|:)/g, 'meutim timbrasil'),
  m('oi', 'Oi', 'telefonia', 'oi.com.br', /\boi fibra\b/g, 'oifibra'),
  m('enel', 'Enel', 'energia', 'enel.com.br', /\benel\b/g, 'enel'),
  m('cpfl', 'CPFL', 'energia', 'cpfl.com.br', /\bcpfl\b/g, 'cpfl'),
  m('light', 'Light', 'energia', 'light.com.br', /\blight\b(?= (?:informa|energia)|:)/g, ''),
  m('cemig', 'Cemig', 'energia', 'cemig.com.br', /\bcemig\b/g, 'cemig'),
  m('equatorial', 'Equatorial', 'energia', 'equatorialenergia.com.br', /\bequatorial(?: energia)?\b/g, 'equatorialenergia'),
  m('sabesp', 'Sabesp', 'energia', 'sabesp.com.br', /\bsabesp\b/g, 'sabesp'),
  m('livelo', 'Livelo', 'pontos', 'livelo.com.br pontoslivelo.com.br', /\blivelo\w*\b/g, 'livelo'),
  m('smiles', 'Smiles', 'pontos', 'smiles.com.br', /\bsmiles\b/g, 'smiles'),
  m('azul', 'Azul', 'pontos', 'voeazul.com.br', /\btudo ?azul\b|\bazul linhas aereas\b/g, 'voeazul tudoazul'),
  m('unimed', 'Unimed', 'saude', 'unimed.coop.br unimedbh.com.br segurosunimed.com.br', /\bunimed\b/g, 'unimed'),
  m('hapvida', 'Hapvida', 'saude', 'hapvida.com.br', /\bhapvida\b/g, 'hapvida'),
  m('raia', 'Droga Raia e Drogasil', 'saude', 'drogasil.com.br drogaraia.com.br', /\bdrog(?:asil|a raia)\b/g, 'drogasil drogaraia'),
  m('semparar', 'Sem Parar', 'servico', 'semparar.com.br apisemparar.com.br', /\bsem parar\b(?= (?:informa|pedagio|tag)|:)/g, 'semparar'),
  m('quintoandar', 'QuintoAndar', 'servico', 'quintoandar.com.br', /\bquinto ?andar\b/g, 'quintoandar'),
  m('netflix', 'Netflix', 'servico', 'netflix.com.br netflix.com', /\bnetflix\b/g, 'netflix'),
  m('spotify', 'Spotify', 'servico', 'spotify.com', /\bspotify\b/g, 'spotify'),
  m('govbr', 'gov.br', 'governo', 'gov.br', /\bgov\.br\b|\bgoverno federal\b/g, 'govbr'),
  m('receita', 'Receita Federal', 'governo', 'gov.br', /\breceita federal\b/g, 'receitafederal'),
  m('detran', 'Detran', 'governo', 'gov.br', /\bdetran\b/g, 'detran'),
  m('inss', 'INSS', 'governo', 'gov.br', /\binss\b/g, 'inss meuinss'),
  m('bcb', 'Banco Central', 'governo', 'gov.br', /\bbanco central\b|\bbacen\b|\bvalores a receber\b/g, 'bancocentral valoresareceber'),
  m('pf', 'Polícia Federal', 'governo', 'gov.br', /\bpolicia federal\b/g, 'policiafederal'),
  m('whatsapp', 'WhatsApp', 'rede', 'whatsapp.com wa.me', /\bwhats ?app\b(?= (?:informa|suporte|support|codigo)|:)/g, 'whatsapp'),
  m('instagram', 'Instagram', 'rede', 'instagram.com', /\binstagram\b(?= (?:informa|suporte|support)|:)/g, 'instagram'),
  m('facebook', 'Facebook', 'rede', 'facebook.com', /\bfacebook\b(?= (?:informa|suporte|support)|:)/g, 'facebook'),
  m('google', 'Google', 'rede', 'google.com google.com.br', /\bgoogle\b(?= (?:informa|suporte|pay)|:)/g, 'google'),
  m('apple', 'Apple', 'rede', 'apple.com icloud.com', /\b(?:apple|icloud)\b(?= (?:id|informa|suporte|support)|:)|\bidapple\b/g, 'appleid icloud'),
  m('microsoft', 'Microsoft', 'rede', 'microsoft.com', /\bmicrosoft\b/g, 'microsoft'),
]

export const ENCURTADORES = new Set('bit.ly tinyurl.com is.gd cutt.ly t.co goo.gl ow.ly rb.gy shorturl.at encurtador.com.br abre.ai abre.la tiny.cc rebrand.ly s.id t.ly u.to v.gd bl.ink buff.ly shre.ink n9.cl qrco.de linktr.ee me2.do l.ead.me encr.pw surl.li tny.im x.gd lnk.bio urlz.fr 1link.io shorter.me acesse.one acesse.dev'.split(' '))

/** Terminações que só saem com comprovação de quem é o dono. */
export const RESTRITOS = ['gov.br', 'jus.br', 'mp.br', 'leg.br', 'mil.br', 'b.br', 'def.br']

/** Hospedagens gratuitas: qualquer pessoa publica ali em minutos. */
export const HOSPEDAGENS = 'web.app firebaseapp.com vercel.app netlify.app pages.dev workers.dev github.io weebly.com wixsite.com blogspot.com myshopify.com godaddysites.com webflow.io glitch.me repl.co replit.app onrender.com herokuapp.com r2.dev ngrok.io ngrok-free.app duckdns.org 000webhostapp.com square.site mystrikingly.com webnode.page webnode.com.br hostingersite.com cprapid.com plesk.page'.split(' ')
