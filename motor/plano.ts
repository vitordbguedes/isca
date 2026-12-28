import type { Bi } from './tipos.ts'

/**
 * Plano para quem já caiu. Cada passo com prazo ou regra tem a fonte oficial ao lado.
 * Conferido em 28/12/2026. Prazo muda: `npm test` falha quando a conferência passa de 180 dias.
 */
export const CONFERIDO_EM = '2026-12-28'
export const PRAZO_MED_DIAS = 80

export type Situacao = 'pix' | 'cartao' | 'senha' | 'whatsapp' | 'tela' | 'dados' | 'govbr'
export type Quando = 'agora' | 'hoje' | 'semana'
export type Passo = { id: string; quando: Quando; para: Situacao[] | 'todos'; faca: Bi; detalhe: Bi; fonte?: { nome: string; url: string } }

const bi = (pt: string, en: string, es: string): Bi => ({ pt, en, es })
const MJ = 'https://www.gov.br/mj/pt-br/acesso-a-informacao/acoes-e-programas/sofri-um-golpe-e-agora'

export const SITUACOES: { id: Situacao; nome: Bi }[] = [
  { id: 'pix', nome: bi('Fiz um Pix', 'I sent a Pix', 'Hice un Pix') },
  { id: 'cartao', nome: bi('Passei os dados do cartão', 'I gave my card details', 'Di los datos de la tarjeta') },
  { id: 'senha', nome: bi('Passei senha ou código do banco', 'I gave a bank password or code', 'Di una contraseña o código del banco') },
  { id: 'whatsapp', nome: bi('Perdi o WhatsApp', 'I lost my WhatsApp', 'Perdí mi WhatsApp') },
  { id: 'tela', nome: bi('Instalei um app ou mostrei a tela', 'I installed an app or shared my screen', 'Instalé una app o mostré la pantalla') },
  { id: 'dados', nome: bi('Passei CPF ou documento', 'I gave my ID or tax number', 'Di mi documento') },
  { id: 'govbr', nome: bi('Entraram no meu gov.br', 'Someone got into my gov.br', 'Entraron en mi gov.br') },
]

const PASSOS: Passo[] = [
  { id: 'internet', quando: 'agora', para: ['tela'], faca: bi('Desligue o Wi-Fi e os dados do celular.', 'Turn off Wi-Fi and mobile data on the phone.', 'Apague el wifi y los datos del celular.'), detalhe: bi('Sem internet, quem está vendo a tela perde o acesso. Depois, apague o app que pediram para instalar.', 'Without internet, whoever is watching the screen loses access. Then delete the app they told you to install.', 'Sin internet, quien ve la pantalla pierde el acceso. Después, borre la app que le pidieron instalar.') },
  { id: 'med', quando: 'agora', para: ['pix'], faca: bi('Conteste o Pix no app do seu banco.', 'Dispute the Pix in your bank app.', 'Impugne el Pix en la app de su banco.'), detalhe: bi('Abra o extrato, toque no Pix e diga que foi golpe. O limite é de 80 dias, mas a devolução depende de ainda haver dinheiro na conta de quem recebeu. Cada hora conta.', 'Open the statement, tap the Pix and report a scam. The limit is 80 days, but the refund depends on money still being in the recipient’s account. Every hour counts.', 'Abra el extracto, toque el Pix e informe que fue un fraude. El límite es de 80 días, pero la devolución depende de que aún haya dinero en la cuenta de quien recibió. Cada hora cuenta.'), fonte: { nome: 'Banco Central, Guia do MED', url: 'https://www.bcb.gov.br/content/estabilidadefinanceira/pix/Guia_MED.pdf' } },
  { id: 'cartao', quando: 'agora', para: ['cartao'], faca: bi('Bloqueie o cartão no app e conteste as compras.', 'Block the card in the app and dispute the purchases.', 'Bloquee la tarjeta en la app e impugne las compras.'), detalhe: bi('Peça outro número de cartão. Olhe a fatura nas próximas semanas: compra pequena pode ser teste.', 'Ask for a new card number. Watch the statement over the next weeks: a small purchase may be a test.', 'Pida otro número de tarjeta. Mire la factura las próximas semanas: una compra pequeña puede ser una prueba.'), fonte: { nome: 'Ministério da Justiça', url: `${MJ}/fizeram-compras-on-line-com-os-dados-do-meu-cartao` } },
  { id: 'banco', quando: 'agora', para: ['pix', 'cartao', 'senha', 'tela'], faca: bi('Ligue para o banco pelo número do verso do cartão.', 'Call the bank on the number on the back of the card.', 'Llame al banco por el número del dorso de la tarjeta.'), detalhe: bi('Peça para bloquear a conta e tirar os aparelhos que você não conhece. Anote o protocolo. Nunca use o número que veio na mensagem.', 'Ask them to block the account and remove devices you do not know. Write down the case number. Never use the number from the message.', 'Pida bloquear la cuenta y quitar los aparatos que no conoce. Anote el número de caso. Nunca use el número del mensaje.'), fonte: { nome: 'Ministério da Justiça', url: `${MJ}/tive-perdas-financeiras` } },
  { id: 'senhas', quando: 'agora', para: ['senha', 'tela'], faca: bi('Troque as senhas em outro aparelho.', 'Change your passwords on another device.', 'Cambie las contraseñas en otro aparato.'), detalhe: bi('Comece pelo banco e pelo e-mail. Quem tem o seu e-mail consegue trocar as outras senhas.', 'Start with the bank and your email. Whoever has your email can reset the other passwords.', 'Empiece por el banco y el correo. Quien tiene su correo puede cambiar las otras contraseñas.') },
  { id: 'zap', quando: 'agora', para: ['whatsapp'], faca: bi('Instale o WhatsApp de novo e entre com o seu número.', 'Reinstall WhatsApp and sign in with your number.', 'Instale WhatsApp de nuevo y entre con su número.'), detalhe: bi('O código que chega por SMS derruba quem entrou. Se pedirem um PIN que você não criou, a espera é de 7 dias, mas a outra pessoa já ficou de fora.', 'The SMS code kicks out whoever got in. If it asks for a PIN you did not create, the wait is 7 days, but the other person is already out.', 'El código que llega por SMS saca a quien entró. Si piden un PIN que usted no creó, la espera es de 7 días, pero la otra persona ya quedó fuera.'), fonte: { nome: 'WhatsApp', url: 'https://faq.whatsapp.com/1131652977717250/?locale=pt_BR' } },
  { id: 'avise', quando: 'agora', para: ['whatsapp', 'tela', 'dados'], faca: bi('Avise a família e os contatos.', 'Warn your family and contacts.', 'Avise a la familia y a los contactos.'), detalhe: bi('Quem tem o seu número ou a sua foto vai pedir dinheiro em seu nome. O recado está pronto abaixo.', 'Whoever has your number or photo will ask for money in your name. The note is ready below.', 'Quien tiene su número o su foto va a pedir dinero en su nombre. El recado está listo abajo.'), fonte: { nome: 'Ministério da Justiça', url: `${MJ}/minha-conta-em-redes-socias-foi-invadida-ou-clonada` } },
  { id: 'gov', quando: 'agora', para: ['govbr'], faca: bi('Troque a senha do gov.br e tire os aparelhos estranhos.', 'Change your gov.br password and remove unknown devices.', 'Cambie la contraseña de gov.br y quite los aparatos extraños.'), detalhe: bi('No app gov.br, veja os aparelhos autorizados e ligue a verificação em duas etapas.', 'In the gov.br app, check the authorised devices and turn on two-step verification.', 'En la app gov.br, vea los aparatos autorizados y active la verificación en dos pasos.'), fonte: { nome: 'Ministério da Justiça', url: `${MJ}/invadiram-minha-conta-gov.br` } },
  { id: 'provas', quando: 'hoje', para: 'todos', faca: bi('Guarde as provas.', 'Keep the evidence.', 'Guarde las pruebas.'), detalhe: bi('Print da conversa, número, link, comprovante e hora. Não apague nada.', 'Screenshot of the chat, number, link, receipt and time. Delete nothing.', 'Captura de la conversación, número, enlace, comprobante y hora. No borre nada.') },
  { id: 'bo', quando: 'hoje', para: 'todos', faca: bi('Registre o boletim de ocorrência.', 'File a police report.', 'Registre la denuncia policial.'), detalhe: bi('É de graça e dá para fazer pela internet. Se o seu estado não aparecer na página, use o site da Polícia Civil dele. Mande o número do boletim ao banco.', 'It is free and can be done online. If your state is not listed, use its Civil Police website. Send the report number to the bank.', 'Es gratis y se puede hacer por internet. Si su estado no aparece, use el sitio de la Policía Civil. Envíe el número de la denuncia al banco.'), fonte: { nome: 'Delegacia Virtual, gov.br', url: 'https://www.gov.br/pt-br/servicos/registrar-ocorrencia-policial-online' } },
  { id: 'protege', quando: 'hoje', para: ['dados', 'govbr', 'tela'], faca: bi('Impeça que abram conta no seu nome.', 'Stop anyone opening an account in your name.', 'Impida que abran una cuenta en su nombre.'), detalhe: bi('O BC Protege+ é de graça. Precisa de conta gov.br prata ou ouro, com verificação em duas etapas.', 'BC Protege+ is free. It needs a silver or gold gov.br account with two-step verification.', 'BC Protege+ es gratis. Necesita una cuenta gov.br plata u oro, con verificación en dos pasos.'), fonte: { nome: 'BC Protege+, gov.br', url: 'https://www.gov.br/pt-br/servicos/proteger-se-com-o-bc-protege' } },
  { id: 'registrato', quando: 'semana', para: ['dados', 'govbr', 'senha', 'tela'], faca: bi('Veja se há conta, empréstimo ou chave Pix que não é sua.', 'Check for accounts, loans or Pix keys that are not yours.', 'Vea si hay cuentas, préstamos o claves Pix que no son suyas.'), detalhe: bi('O Registrato, do Banco Central, mostra tudo o que está no seu CPF.', 'Registrato, from the Central Bank, shows what is under your tax number.', 'Registrato, del Banco Central, muestra lo que está a su nombre.'), fonte: { nome: 'Registrato, Banco Central', url: 'https://registrato.bcb.gov.br/registrato/' } },
  { id: 'resposta', quando: 'semana', para: ['pix'], faca: bi('Cobre a resposta do banco depois de 7 dias.', 'Chase the bank after 7 days.', 'Exija la respuesta del banco después de 7 días.'), detalhe: bi('Esse é o prazo da análise. O dinheiro pode voltar inteiro, em parte ou não voltar.', 'That is the time limit for the review. The money may come back in full, in part or not at all.', 'Ese es el plazo del análisis. El dinero puede volver entero, en parte o no volver.'), fonte: { nome: 'Agência Brasil', url: 'https://agenciabrasil.ebc.com.br/economia/noticia/2026-09/nova-regra-do-pix-amplia-prazo-para-contestar-golpe' } },
  { id: 'reclame', quando: 'semana', para: ['pix', 'cartao', 'senha', 'tela'], faca: bi('Se o banco negar, reclame no Banco Central.', 'If the bank refuses, complain to the Central Bank.', 'Si el banco se niega, reclame en el Banco Central.'), detalhe: bi('Leve o protocolo do banco e o número do boletim.', 'Have the bank’s case number and the police report number ready.', 'Lleve el número de caso del banco y el de la denuncia.'), fonte: { nome: 'Banco Central, gov.br', url: 'https://www.gov.br/pt-br/servicos/registrar-reclamacao-contra-instituicao-supervisionada-pelo-banco-central' } },
]

const ORDEM: Quando[] = ['agora', 'hoje', 'semana']

export function plano(situacoes: Situacao[]): Passo[] {
  return PASSOS.filter((p) => p.para === 'todos' || p.para.some((s) => situacoes.includes(s))).sort((a, b) => ORDEM.indexOf(a.quando) - ORDEM.indexOf(b.quando))
}

export type Caso = { valor?: string; data?: string; hora?: string; recebedor?: string; conto?: string }

/** Soma dias a uma data AAAA-MM-DD sem passar por fuso. */
export function somarDias(data: string, dias: number): string {
  const [a, m, d] = data.split('-').map(Number) as [number, number, number]
  return new Date(Date.UTC(a, m - 1, d + dias)).toISOString().slice(0, 10)
}

/** Último dia para contestar o Pix. */
export const limiteMed = (data: string): string => somarDias(data, PRAZO_MED_DIAS)
export const diasEntre = (de: string, ate: string): number => Math.round((Date.parse(ate) - Date.parse(de)) / 864e5)

const br = (d?: string) => (d ? d.split('-').reverse().join('/') : '[data]')

/** Textos em português, porque quem recebe é o banco, a polícia ou a família no Brasil. */
export function textos(situacoes: Situacao[], c: Caso): { id: string; nome: Bi; texto: string }[] {
  const valor = c.valor?.trim() ? `R$ ${c.valor.trim().replace(/^R\$\s*/, '')}` : 'R$ [valor]'
  const quando = `em ${br(c.data)}, às ${c.hora || '[hora]'}`
  const quem = c.recebedor?.trim() || '[nome ou chave de quem recebeu]'
  const conto = c.conto?.trim() || '[conte em poucas linhas o que a mensagem dizia e o que você fez]'
  const r = []
  if (situacoes.includes('pix')) r.push({ id: 'banco', nome: bi('Para o banco', 'For the bank', 'Para el banco'), texto: `Fui vítima de golpe e peço a devolução pelo Mecanismo Especial de Devolução (MED). Fiz um Pix de ${valor} ${quando}, para ${quem}. O que aconteceu: ${conto} Peço o bloqueio do valor na conta de destino, a abertura da notificação de fraude e o número do protocolo.` })
  else if (situacoes.some((s) => ['cartao', 'senha', 'tela'].includes(s))) r.push({ id: 'banco', nome: bi('Para o banco', 'For the bank', 'Para el banco'), texto: `Fui vítima de golpe ${quando}. O que aconteceu: ${conto} Peço o bloqueio do acesso e dos cartões, a retirada dos aparelhos que não reconheço, a contestação das operações que não fiz e o número do protocolo.` })
  r.push({ id: 'bo', nome: bi('Para o boletim de ocorrência', 'For the police report', 'Para la denuncia'), texto: `No dia ${br(c.data)}, às ${c.hora || '[hora]'}, recebi uma mensagem que me levou a um golpe. ${conto}${situacoes.includes('pix') ? ` Fiz um Pix de ${valor} para ${quem}.` : ''} Tenho a conversa, o número de quem mandou${situacoes.includes('pix') ? ' e o comprovante' : ''}. Quero registrar a ocorrência para que os responsáveis sejam investigados.` })
  r.push({ id: 'familia', nome: bi('Para a família e os contatos', 'For family and contacts', 'Para la familia y los contactos'), texto: `Caí em um golpe e podem usar meu nome. Se alguém pedir dinheiro, código ou dados dizendo que sou eu, não responda e me ligue no número que você já tem.` })
  return r
}

/** Lembretes no calendário do próprio aparelho. */
export function agenda(data: string, hoje: string): string {
  const dia = (d: string) => d.replaceAll('-', '')
  const ev = (id: string, d: string, nome: string, nota: string) => ['BEGIN:VEVENT', `UID:${id}-${dia(d)}@isca`, `DTSTAMP:${dia(hoje)}T120000Z`, `DTSTART;VALUE=DATE:${dia(d)}`, `DTEND;VALUE=DATE:${dia(somarDias(d, 1))}`, `SUMMARY:${nome}`, `DESCRIPTION:${nota}`, 'BEGIN:VALARM', 'TRIGGER:PT9H', 'ACTION:DISPLAY', `DESCRIPTION:${nome}`, 'END:VALARM', 'END:VEVENT']
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Isca//PT-BR', 'CALSCALE:GREGORIAN', ...ev('resposta', somarDias(hoje, 7), 'Cobrar a resposta do banco', 'Tenha o protocolo em mãos.'), ...ev('limite', limiteMed(data), 'Último dia para contestar o Pix', 'Prazo de 80 dias do MED.'), 'END:VCALENDAR', ''].join('\r\n')
}
