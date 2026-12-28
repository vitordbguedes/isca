import type { Bi, Eixo, LinkLido, Sinal, Trecho } from './tipos.ts'
import type { Marca } from './marcas.ts'
import type { Plano } from './texto.ts'

/** O que uma regra recebe para decidir se dispara. */
export type Cena = { p: Plano; links: LinkLido[]; marcas: Marca[] }

/** Uma regra acha trechos no texto achatado (posições em `p.texto`) ou já no original. */
export type Regra = Sinal & {
  achar: (c: Cena) => { plano?: [number, number][]; original?: Trecho[] } | null
}

const bi = (pt: string, en: string, es: string): Bi => ({ pt, en, es })
const PERTO = '[^.!?\\n]'

/** Negação logo antes do verbo: "não compartilhe o código" protege, não pede. */
const NEGA = /(?:\bnao|\bnunca|\bjamais|\bsem|\bnem)(?: \w+){0,2} $/

function porRegex(res: RegExp[], opcoes: { semNegacao?: boolean } = {}): Regra['achar'] {
  return ({ p }) => {
    const plano: [number, number][] = []
    for (const re of res) {
      for (const g of p.texto.matchAll(re)) {
        if (!g[0].trim()) continue
        if (opcoes.semNegacao && NEGA.test(p.texto.slice(Math.max(0, g.index - 24), g.index))) continue
        plano.push([g.index, g.index + g[0].length])
      }
    }
    return plano.length ? { plano } : null
  }
}

const doLink = (situacoes: LinkLido['situacao'][]): Regra['achar'] => ({ links }) => {
  const original = links.filter((l) => situacoes.includes(l.situacao)).map(({ inicio, fim }) => ({ inicio, fim }))
  return original.length ? { original } : null
}

const r = (id: string, eixo: Eixo, sentido: Sinal['sentido'], nome: Bi, porque: Bi, achar: Regra['achar']): Regra => ({ id, eixo, sentido, nome, porque, achar })

const DINHEIRO = '(?:pix|boleto|taxas?|direitos|dinheiro|mensalidade|r\\$ ?[\\d.,x]+|deposito|transferencia|fianca|frete|impostos?|multa|valor|tributos?|custas|parcela)'

export const REGRAS: Regra[] = [
  // Pressão: como a mensagem empurra
  r('prazo', 'pressao', 'contra', bi('Pressa', 'Rush', 'Prisa'), bi('Prazo curto faz a pessoa agir antes de pensar.', 'A short deadline makes people act before they think.', 'Un plazo corto hace que la persona actúe antes de pensar.'), porRegex([
    /\b(?:ainda |vence |vencem |so |somente |apenas )?hoje\b(?: mesmo)?/g, /\bagora(?: mesmo)?\b(?! (?:e|esta|estamos|voce))/g, /\bimediat\w+/g, /\burgen\w+/g,
    /\bultim[oa]s? (?:dia|chance|aviso|hora|minuto|oportunidade|lembrete|alerta)s?\b/g, /\baviso final\b/g, /\b(?:em |dentro de |nas proximas |nos proximos )(?:ate )?\d+ ?(?:h\b|horas?|min\w*|dias?)/g,
    /\bprazo (?:de|ate|final|maximo)\b/g, /\bantes que \w+/g, /\bcorra\b/g, /\bo quanto antes\b/g, /\bo mais rapido possivel\b/g, /\bcom (?:a maior )?brevidade\b/g, /\bnao deixe para depois\b/g,
    /\brestam? (?:poucos?|poucas?|apenas|so|\d+)\b/g, /\b(?:expira|vence|termina|encerra|acaba)\w* (?:hoje|amanha|em \d+|a meia|agora)\b/g, /\bate (?:as )?\d{1,2}(?:h|:\d{2})\b/g, /\brapido\b/g,
  ])),
  r('ameaca', 'pressao', 'contra', bi('Ameaça de perda', 'Threat of loss', 'Amenaza de pérdida'), bi('Medo de perder conta, dinheiro ou serviço estreita a atenção.', 'Fear of losing an account, money or a service narrows attention.', 'El miedo a perder una cuenta, dinero o un servicio estrecha la atención.'), porRegex([
    /\b(?:des)?bloque\w+/g, /\bsuspen(?:s|d)\w+/g, /\bcancel(?:ad\w+|amento)\b/g, /\bdesa(?:c)?tiv\w+/g, /\b(?:sera|foi|vai ser) (?:encerrad|cortad|apreendid|devolvid|penhorad)\w+/g,
    /\bnegativ(?:ad|ac)\w+/g, /\bprotest(?:o|ad\w*)\b/g, /\bmultas?\b/g, /\bintima(?:cao|do|da)\b/g, /\bmandado\b/g, /\bpenhora\b/g, /\bdivida ativa\b/g, /\bprocesso (?:judicial|criminal|em seu)\b/g,
    /\bevit(?:e|ar) (?:o |a |os |as )?(?:corte|perder|transtorno|prejuizo|cobranca|filas?|juros)\w*/g, /\bcaso contrario\b/g, /\bexpir(?:ou|ad[oa]s?|aram)\b/g, /\bretid[oa]\b/g, /\bcorte (?:de|da|do|no)\b/g, /\bperder[aá]? (?:o|a|os|as|seu|sua)\b/g, /\binativ[oa]\b/g, /\bprisao\b/g, /\binterromp\w+|\binterrupc\w+/g,
  ])),
  r('alarme', 'pressao', 'contra', bi('Movimento que você não fez', 'Activity you did not make', 'Movimiento que usted no hizo'), bi('Compra ou acesso estranho dá susto e puxa para o botão mais próximo.', 'A strange purchase or login scares you towards the nearest button.', 'Una compra o un acceso extraño asusta y empuja hacia el botón más cercano.'), porRegex([
    /\bcompra (?:suspeita|aprovada|realizada|em analise|online|nao reconhecida|no valor|de r\$)/g, /\b(?:pix|ted|doc|transferencia|debito|agendamento)\b[^.!?\n]{0,30}\b(?:agendad\w+|solicitad\w+|realizad\w+|em analise|suspeit\w+|para debitar)/g,
    /\bnovo (?:dispositivo|aparelho|acesso|telefone|login)\b/g, /\bacesso (?:suspeito|nao autorizado|indevido|incomum)\b/g, /\batividade (?:suspeita|incomum|nao usual|estranha)\b/g, /\btentativa de (?:acesso|compra|login|fraude|golpe)\b/g,
    /\bnao reconhec\w+/g, /\bse nao foi voce\b/g, /\bcaso (?:desconheca|nao reconheca)\b/g, /\bfoi acessada\b/g, /\bclonad\w+/g,
  ])),
  r('pendencia', 'pressao', 'contra', bi('Problema para você resolver', 'A problem for you to fix', 'Un problema para que usted resuelva'), bi('Um problema inventado dá motivo para o próximo clique.', 'A made-up problem gives you a reason for the next click.', 'Un problema inventado da motivo para el siguiente clic.'), porRegex([
    /\b(?:problemas?|pendencias?|pendentes?|irregularidades?|divergencias?|falha)\b/g, /\bnao (?:foi|foram) (?:entregue|concluid|confirmad|debitad|registrad|executad|ativad|identificad|liberad|validad)\w*/g, /\bnao (?:conseguimos|pode ser|foi possivel)\b[^.!?\n]{0,24}/g, /\bten(?:tamos|tou) entregar\b/g, /\bsem sucesso\b/g,
    /\b(?:em falta|desatualizad\w+|limitada por|esta limitada|e limitada|com erro|incomplet\w+|preso em|atrasada devido|reprogramad\w+|remarcamos)\b/g, /\bainda nao foi\b/g, /\bdevido a[os]?\b[^.!?\n]{0,30}/g,
  ])),
  r('autoridade', 'pressao', 'contra', bi('Autoridade', 'Authority', 'Autoridad'), bi('Quem fala em nome de banco, polícia ou justiça ganha obediência fácil.', 'Speaking for a bank, the police or a court earns easy obedience.', 'Quien habla en nombre de un banco, la policía o la justicia obtiene obediencia fácil.'), porRegex([
    /\b(?:policia|delegad[oa]|delegacia|juiz|juiza|tribunal|promotor\w*|ministerio publico|oficial de justica|forum)\b/g, /\badvogad[oa]s?\b/g, /\b(?:receita federal|banco central|bacen)\b/g,
    /\b(?:setor|departamento|central|equipe|nucleo) (?:de seguranca|antifraudes?|anti-fraude|juridic\w+|de fraudes?|de cobranca|de prevencao)\b/g, /\b(?:gerente|supervisor\w*) (?:da sua conta|do banco|itau|bradesco|caixa|geral|de contas?)\b/g, /\bseguranca (?:santander|itau|bradesco|caixa|bb)\b/g, /\bpor (?:motivos?|medidas?|razoes) de seguranca\b/g,
  ])),
  r('ganho', 'pressao', 'contra', bi('Vantagem inesperada', 'Unexpected gain', 'Ventaja inesperada'), bi('Prêmio que chega sozinho baixa a guarda e antecipa a alegria.', 'A prize out of nowhere lowers your guard with early joy.', 'Un premio que llega solo baja la guardia y adelanta la alegría.'), porRegex([
    /\bparabens\b/g, /\bfelicitacoes\b/g, /\b(?:voce|vc) (?:acaba de ganhar|ganhou|foi (?:sortead|escolhid|contemplad|selecionad|premiad)\w+)/g, /\bpremi(?:o|os|ad\w+)\b/g, /\bsorte(?:io|ado|ada|ados)\b/g, /\bgratis\b/g, /\bbrindes?\b/g, /\bbonus\b/g, /\bcashback\b/g,
    /\breembolso\b/g, /\brestituic\w+/g, /\bvalores? a receber\b/g, /\bresgat\w+/g, /\bganh(?:e|ar|ando)\b/g, /\bpre-? ?aprovad\w+/g, /\b(?:foi|esta|estao|ja) (?:liberad|disponive)\w+/g, /\b[\d.,]+ ?(?:mil )?(?:pontos|pts|milhas)\b/g, /\b(?:pontos|milhas)\b/g, /\bindenizac\w+/g, /\bprecatorio\w*/g,
  ])),
  r('dinheiro-facil', 'pressao', 'contra', bi('Dinheiro fácil', 'Easy money', 'Dinero fácil'), bi('Ganho alto por pouco esforço é a promessa mais antiga do golpe.', 'High pay for little effort is the oldest promise in fraud.', 'Ganancia alta con poco esfuerzo es la promesa más antigua del fraude.'), porRegex([
    /\blucros? (?:garantid|diari|de)\w*/g, /\brend(?:a|imento)s? (?:extra|garantid|diari|passiv)\w*/g, /\bsem risco\b/g, /\br\$ ?[\d.,]+ ?(?:reais )?(?:por|ao|a cada|todo) dia\b/g, /\b[\d.,]+ ?(?:brl|reais)? (?:por|ao) dia\b/g, /\bpor dia\b/g, /\bmeio periodo\b/g, /\btrabalh\w+ (?:em|de|na|pelo) (?:casa|celular)\b[^\n]{0,70}(?:r\$|ganh|renda|receb)/g, /\boferta de trabalho\b|\bvaga de\b[^.!?\n]{0,30}\bpor dia\b/g, /\bmultiplic\w+ por\b|\bem dobro\b/g, /\bja saquei\b|\bpara sacar\b/g,
    /\bsal(?:ario|arios) (?:diario|mensal|de)\b/g, /\bdobr(?:e|ar|amos)\b/g, /\brobo de invest\w+/g, /\bsinais vip\b|\bgrupo vip\b/g, /\brecrutando\b/g, /\b\d+ ?% (?:ao|por) (?:dia|mes|semana)\b/g,
  ])),
  r('escassez', 'pressao', 'contra', bi('Escassez', 'Scarcity', 'Escasez'), bi('O que parece acabar parece valer mais.', 'What seems to run out seems worth more.', 'Lo que parece acabarse parece valer más.'), porRegex([
    /\bvagas? limitad\w+/g, /\b(?:ultimas|poucas) (?:unidades|vagas)\b/g, /\btempo limitado\b/g, /\b(?:cota|quantidade|estoque)s? (?:e |esta )?limitad\w+/g, /\bexclusiv[oa]s?\b/g, /\bnao perca\b/g, /\b(?:apenas|somente|so) (?:os|as|\d+|hoje|para)\b/g, /\brelampago\b/g, /\bantes que (?:acabe|esgote)\w*/g, /\bpiscou\b/g, /\bimperdive\w+/g,
  ])),
  r('afeto', 'pressao', 'contra', bi('Laço de família', 'Family bond', 'Lazo familiar'), bi('Fingir ser parente faz a ajuda vir antes da dúvida.', 'Posing as a relative makes help come before doubt.', 'Fingir ser un pariente hace que la ayuda llegue antes que la duda.'), porRegex([
    /(?:^|\b(?:oi|ola|bom dia|boa tarde|boa noite),? )(?:minha |meu )?(?:mae|mamae|pai|papai|vo|vovo|tia|tio|filh[oa]|mana|mano|amor|amiga|amigo)\b/g, /\bsou (?:eu|seu|sua)\b(?=[^.!?\n]{0,12}(?:\.|,|net|filh|sobrinh|mae|pai|prim))/g,
  ])),
  r('numero-novo', 'pressao', 'contra', bi('Contato que mudou', 'Contact that changed', 'Contacto que cambió'), bi('Número novo apaga o histórico que provaria quem é.', 'A new number erases the history that would prove who it is.', 'Un número nuevo borra el historial que probaría quién es.'), porRegex([
    /\b(?:troquei|mudei) (?:de|o) (?:numero|celular|telefone|chip|contato)\b/g, /\b(?:numero|celular|telefone|contato|chip) (?:novo|provisorio|temporario)\b/g, /\bnovo (?:numero|contato)\b/g, /\b(?:apaga|apagar|esquece) o (?:antigo|outro)\b/g, /\bo outro chip\b/g,
    /\bmeu (?:celular|telefone|aparelho)[^.!?\n]{0,18}(?:quebrou|caiu|estragou|molhou|pifou|queimou)\b/g, /\bassistencia tecnica\b|\blevar pra assistencia\b/g, /\bsem o meu (?:aparelho|celular|telefone)\b/g, /\ba chave mudou\b|\bnova chave\b|\bnesta (?:nova )?chave\b|\bnessa (?:nova )?chave\b|\bnesse outro numero\b/g,
  ])),
  r('comocao', 'pressao', 'contra', bi('Aflição', 'Distress', 'Aflicción'), bi('Sofrimento pede resposta na hora e cala a conferência.', 'Suffering demands an instant reply and silences checking.', 'El sufrimiento pide respuesta inmediata y calla la comprobación.'), porRegex([
    /\bdesesperad\w+/g, /\b(?:hospital|uti|cirurgia|internad\w+)\b/g, /\bacidente\b/g, /\bchorando\b/g, /\bemergencia\b/g, /\bpelo amor de deus\b/g, /\bme ajud[ae]\b/g, /\bdinheiro do (?:aluguel|remedio)\b/g, /\bsequestr\w+/g,
  ])),
  r('segredo', 'pressao', 'contra', bi('Segredo', 'Secrecy', 'Secreto'), bi('Pedir silêncio afasta quem poderia avisar você.', 'Asking for silence keeps away anyone who could warn you.', 'Pedir silencio aleja a quien podría avisarle.'), porRegex([
    /\bnao (?:conte|fale|comente|comunique|avise|diga)\b(?! .{0,20}(?:senha|codigo))/g, /\bsigilo\w*\b/g, /\bsegredo de justica\b/g, /\bconfidencial\b/g, /\bnao desligue\b/g, /\bfica entre nos\b/g, /\bnao (?:va|vai|procure) (?:a|ao|na|no) (?:agencia|banco)\b/g,
  ])),
  r('multidao', 'pressao', 'contra', bi('Efeito multidão', 'Crowd effect', 'Efecto multitud'), bi('Se todos fazem, parece seguro. E quem repassa vira parte do golpe.', 'If everyone does it, it feels safe. And whoever forwards it joins the scam.', 'Si todos lo hacen, parece seguro. Y quien lo reenvía pasa a formar parte del fraude.'), porRegex([
    /\b(?:milhares|milhoes) de (?:pessoas|brasileiros|clientes)\b/g, /\btodo mundo (?:esta|ja)\b/g, /\b(?:compartilhe|repasse|encaminhe|envie)[^.!?\n]{0,20}(?:\d+ )?(?:amigos|contatos|grupos)\b/g, /\brepassem?\b/g, /\bja (?:ganharam|receberam|sacaram)\b/g,
  ])),

  // Pedido: o que ela quer que você faça
  r('abrir-link', 'pedido', 'contra', bi('Abrir um link', 'Open a link', 'Abrir un enlace'), bi('O link leva a uma página que quem mandou controla.', 'The link leads to a page the sender controls.', 'El enlace lleva a una página que controla quien lo envió.'), (c) => {
    const original = c.links.filter((l) => l.situacao !== 'oficial' && l.situacao !== 'restrito').map(({ inicio, fim }) => ({ inicio, fim }))
    const t = porRegex([/\b(?:clique|clica|clicar|toque|toca|acesse|aceda|acessando|acessar|entre|abra|visite|cadastre-se)\b[^.!?\n]{0,25}?\b(?:aqui|abaixo|link|site|portal|pagina)\b/g, /\b(?:acesse|aceda|acessando|clique|clique em|visualize|resgate em|troque em)\s*(?::|em:?|o)?\s*$/g, /\blink (?:abaixo|a seguir|oficial)\b/g, /\b(?:no|pelo|neste|nesse|via) link\b/g, /\b(?:siga|seguindo|seguir) (?:as |os )?(?:instruc\w+|orientac\w+|passos)\b/g, /\b(?:aqui|instrucoes|abaixo|cancelar|premio|site|em|acesse)\s*:\s*(?:<[^>]*>)?\s*$/g, /\bclique (?:no|em)\b[^.!?\n]{0,20}\bbotao\b/g], { semNegacao: true })(c)
    return original.length || t ? { original, plano: t?.plano ?? [] } : null
  }),
  r('pagar', 'pedido', 'contra', bi('Pagar ou transferir', 'Pay or transfer', 'Pagar o transferir'), bi('Dinheiro que sai por Pix sai na hora. Voltar depende de o banco achar saldo.', 'Money sent by Pix leaves at once. Getting it back depends on the bank finding a balance.', 'El dinero que sale por Pix sale al momento. Recuperarlo depende de que el banco encuentre saldo.'), porRegex([
    new RegExp(`\\b(?:pague|pagar|pagando|efetue|efetuar|efetua|deposite|depositar|transfira|transferir|quite|quitar|liquide|recolha)\\b${PERTO}{0,45}?${DINHEIRO}`, 'g'), /\bpague (?:aqui|agora|online|com seguranca|via|no|pelo|ate|na|por|imediatamente|hoje)\b/g, /\b(?:faz|faca|fazer|manda|mande|mandar|envia|envie|enviar)\b[^.!?\n]{0,18}?\bpix\b/g, /\bchave pix\b/g, /\bcopia e cola\b/g, /\bpix copia\b/g,
    /\btaxas? (?:de|para|adicional|alfandegaria|extra)\b/g, /\b(?:realizar|efetuar|efetue|regularize|fazer) (?:o|seu|sua)? ?(?:pagamento|valor|montante|debito)\b/g, /\blink de pagamento\b/g, /\bcodigo de barras\b/g, /\bpagamento extra\b/g, /\bmultibanco\b/g, /\btoque para pagar\b/g, /\bdeposite\b/g, /\b(?:transfere|deposita|paga|passa|manda)\b[^.!?\n]{0,24}?(?:r\$ ?)?\b\d[\d.,]{2,}\b/g, /\b(?:um|o|gere o|so no|apenas por|somente por|somente no|apenas no) pix\b(?! (?:de r\$ ?[\d.,]+ (?:de|foi|caiu))| recebido)/g, /\bprecis\w+ (?:d[oe] |de um )?(?:deposito|pix|pagamento)\b/g, /\bvalores em atraso\b/g, /\bpaga (?:esse|este|essa|esta|isso|no|pelo|aqui)\b/g,
  ], { semNegacao: true })),
  r('emprestar', 'pedido', 'contra', bi('Emprestar dinheiro', 'Lend money', 'Prestar dinero'), bi('Pedido de dinheiro por mensagem merece uma ligação antes.', 'A request for money by message deserves a phone call first.', 'Un pedido de dinero por mensaje merece una llamada antes.'), porRegex([
    /\bme (?:empresta|emprestar|emprestaria)\b(?! (?:aquel|o |a |os |as |seu|sua|um |uma ))/g, /\b(?:consegue|pode|poderia|tem como|da para|da pra)[^.!?\n]{0,25}(?:pagar|transferir|emprestar|fazer (?:um|esse) pix|mandar (?:um|esse) pix)\b/g, /\bte (?:pago|devolvo|mando de volta)\b/g, /\bpreciso (?:pagar|fazer um pagamento|de dinheiro|transferir)\b/g,
  ])),
  r('dar-codigo', 'pedido', 'contra', bi('Passar código ou senha', 'Hand over a code or password', 'Entregar un código o una contraseña'), bi('O código é a chave da sua conta. Quem é de verdade não pede.', 'The code is the key to your account. The real company never asks for it.', 'El código es la llave de su cuenta. Quien es de verdad no lo pide.'), porRegex([
    /\b(?:informe|informa|informar|informando|envie|envia|enviar|mande|manda|mandar|me passa|me passe|passe|passar|me diz|me diga|diga|compartilhe|compartilhar|repasse|encaminhe|fale|confirme|confirma|confirmar|preciso)\b[^.!?\n]{0,45}?\b(?:codigo|token|senhas?|pin|smscode|cvv)\b/g, /\bcodigo (?:que (?:chegou|voce recebeu|vai chegar|recebeu)|recebido)\b/g, /\bsequencia numerica\b/g, /\b(?:sua|a) senha (?:do|da|de)\b/g,
  ], { semNegacao: true })),
  r('dar-dados', 'pedido', 'contra', bi('Entregar dados', 'Give personal data', 'Entregar datos'), bi('Com CPF, cartão ou selfie dá para abrir conta e pegar empréstimo no seu nome.', 'With your ID, card or selfie someone can open accounts and take loans in your name.', 'Con CPF, tarjeta o selfie se puede abrir una cuenta y pedir un préstamo a su nombre.'), porRegex([
    /\b(?:confirme|confirmar|confirma|atualize|atualizar|atualiza|valide|validar|valida|informe|informar|envie|enviar|preencha|verifique|reveja|regularize|digite|anexe|corrija|facultad\w+)\b[^.!?\n]{0,40}?\b(?:dados|cadastro|cadastrais|cadastral|cpf|rg|cartao|conta|identidade|endereco|documentos?|comprovante|informac\w+|selfie|biometria|acesso|aplicativo|app|token|senhas?|codigo postal)\b/g,
    /\brecadastr\w+/g, /\batualizac\w+ (?:cadastral|digital|pendentes?|obrigatoria|de (?:conta|cadastro|dados))\b/g, /\b(?:efetue|efectue|realize|refaca) (?:a |sua |o |seu )?(?:activacao|ativacao|cadastro|adesao|login)\b/g, /\badesao obrigatoria\b/g, /\bfoto do (?:cartao|documento|rg)\b/g, /\b(?:recolher|passa|passar|entregue|entregar) o cartao\b/g, /\breveja (?:os |suas |seus )[^.!?\n]{0,20}\b(?:detalhes|dados)\b/g, /\bconfirme aqui\b/g, /\bseu usuario e senha\b/g, /\b(?:me passa|me passe|me manda|me envia|precis\w+|informe|envie)\b[^.!?\n]{0,24}\b(?:dados|agencia|conta|cpf|rg|documentos?)\b/g, /\b(?:ative|desbloque\w+|reativ\w+|reactivar|sincronize|validar)\b(?=[^.!?\n]{0,30}(?:em|agora|:|acesse|aqui))/g,
  ], { semNegacao: true })),
  r('instalar', 'pedido', 'contra', bi('Instalar programa ou abrir a tela', 'Install software or share the screen', 'Instalar un programa o compartir la pantalla'), bi('Com acesso remoto, outra pessoa usa o seu banco como se fosse você.', 'With remote access, someone else uses your bank as if they were you.', 'Con acceso remoto, otra persona usa su banco como si fuera usted.'), porRegex([
    /\b(?:instal|baix)\w+[^.!?\n]{0,30}?\b(?:app|aplicativo|programa|modulo|apk|protecao|suporte)\b/g, /\b(?:any ?desk|team ?viewer|rust ?desk|quick ?support)\b/g, /\bacesso remoto\b/g, /\bcompartilh\w+ (?:a |sua |sua )?tela\b/g, /\bmodulo de (?:seguranca|protecao)\b/g, /\.apk\b/g,
  ], { semNegacao: true })),
  r('ligar', 'pedido', 'contra', bi('Ligar para um número da mensagem', 'Call a number from the message', 'Llamar a un número del mensaje'), bi('O número da mensagem atende quem mandou a mensagem. Use o do cartão ou do app.', 'The number in the message is answered by whoever sent it. Use the one on your card or app.', 'El número del mensaje lo atiende quien lo envió. Use el de la tarjeta o el de la aplicación.'), porRegex([
    /\b(?:ligue|liga|ligar|contate|contacte|me liga)\b[^.!?\n]{0,40}?(?:0800[\d .-]*|\d{4}[ .-]?\d{4}|<phone number>|<us [a-z ]+>|[[(]?telefone[\])]?|numero|agora|urgente|ja\b|gratis)/g, /\b0800[ .-]?\d[\d .-]{4,}/g, /\b(?:duvidas ou cancelamento|para (?:mais|obter mais) informacoes|entre em contato|central)\b[^.!?\n]{0,25}(?:<phone number>|0800|\d{4}[ .-]\d{4}|[[(]telefone[\])])/g,
  ], { semNegacao: true })),
  r('mudar-canal', 'pedido', 'contra', bi('Ir para outro canal', 'Move to another channel', 'Pasar a otro canal'), bi('Fora do canal da empresa não há registro nem quem barre o golpe.', 'Outside the company channel there is no record and no one to stop the scam.', 'Fuera del canal de la empresa no hay registro ni quien detenga el fraude.'), porRegex([
    /\b(?:me )?(?:chama|chame|adiciona|adicione|salva|anota)[^.!?\n]{0,25}(?:whats\w*|zap|telegram|numero|contato)\b/g, /\bcontato (?:pelo |no |comigo )?(?:whats\w*|ws|telegram)\b/g, /\bentre em c ?ontato comigo\b/g, /\bwa\.me\b|\bt\.me\b/g, /\b(?:entre|entra|participe)[^.!?\n]{0,20}(?:grupo|canal)\b/g, /\bou whats\b/g, /\bme cham[ae] (?:no privado|aqui|la)\b/g, /\b(?:chama|chame|fala|fale) (?:com )?(?:a |o )?(?:minha|meu|nossa|nosso)? ?(?:mentor\w*|consultor\w*|gerente|especialista)\b/g, /\bpelo telegram\b|\bno telegram\b/g, /\bsalva? (?:ai|esse|este|aqui)\b/g, /\bmantenha o contac?to aqui\b/g, /\bcontato whatsapp\b/g,
  ])),
  r('devolver', 'pedido', 'contra', bi('Devolver um Pix', 'Return a Pix', 'Devolver un Pix'), bi('Devolução certa é pelo botão do app do banco, nunca por uma chave nova.', 'The right way to return money is the button in your bank app, never a new key.', 'La devolución correcta es el botón de la aplicación del banco, nunca una clave nueva.'), porRegex([
    /\b(?:me |pode |favor,? )?devolv(?:e|er|a|am)\b(?!r)/g, /\bpix (?:errado|por engano|enganado|sem querer)\b/g, /\bcaiu (?:em|na|pra|para) (?:voce|sua conta|vc)\b/g, /\bchave errada\b|\bsem querer\b/g,
  ])),
  r('responder', 'pedido', 'contra', bi('Responder ou digitar uma opção', 'Reply or press an option', 'Responder o marcar una opción'), bi('Responder confirma que o número é seu e está ativo.', 'Replying confirms the number is yours and active.', 'Responder confirma que el número es suyo y está activo.'), porRegex([
    /\b(?:responda|responder|digite|envie)\b[^.!?\n]{0,30}?(?:"?\bsim\b"?|\bnao\b|\(sim\)|\b\d\b|\b[a-z]\b(?= ou|\b))/g, /\bcomo se diz\b/g,
  ])),

  // Prova: o que dá para conferir
  r('imita-marca', 'prova', 'contra', bi('Endereço que imita uma marca', 'Address imitating a brand', 'Dirección que imita una marca'), bi('O nome da marca está no endereço, mas o dono é outro.', 'The brand name is in the address, but someone else owns it.', 'El nombre de la marca está en la dirección, pero el dueño es otro.'), doLink(['imita'])),
  r('outra-marca', 'prova', 'contra', bi('Link não é da marca citada', 'Link is not from the brand mentioned', 'El enlace no es de la marca citada'), bi('A mensagem fala em uma marca e o link leva a outro dono.', 'The message names a brand and the link leads to a different owner.', 'El mensaje habla de una marca y el enlace lleva a otro dueño.'), doLink(['outra-marca'])),
  r('link-escondido', 'prova', 'contra', bi('Destino escondido', 'Hidden destination', 'Destino oculto'), bi('Link encurtado, em número ou em hospedagem gratuita não mostra quem está do outro lado.', 'Shortened, numeric or free-hosting links do not show who is on the other side.', 'Un enlace acortado, numérico o en hospedaje gratuito no muestra quién está del otro lado.'), doLink(['encurtador', 'ip', 'hospedagem'])),
  r('disfarce', 'prova', 'contra', bi('Escrita disfarçada', 'Disguised writing', 'Escritura disfrazada'), bi('Letra trocada ou separada serve para enganar filtro, não leitor.', 'Swapped or spaced letters exist to fool filters, not readers.', 'Letras cambiadas o separadas sirven para engañar filtros, no lectores.'), ({ p }) => {
    const original = [...p.espacadas]
    const plano: [number, number][] = []
    for (const g of p.texto.matchAll(/\b[a-z]*(?:[a-z][0135$@][a-z]{2,}|[a-z]{2,}[0135$@][a-z])[a-z]*\b/g)) if (!/@/.test(g[0]) && !/^(?:[a-z]+\d+|\d+[a-z]+)$/.test(g[0])) plano.push([g.index, g.index + g[0].length])
    if (p.sosias && p.sosias < p.texto.length * 0.3) plano.push([0, Math.min(p.texto.length, 1)])
    return original.length || plano.length || p.invisiveis > 1 || (p.sosias > 0 && p.sosias < p.texto.length * 0.3) ? { original, plano } : null
  }),
  r('generico', 'prova', 'contra', bi('Não sabe quem você é', 'Does not know who you are', 'No sabe quién es usted'), bi('Quem tem você como cliente costuma saber o seu nome.', 'A company that has you as a customer usually knows your name.', 'Quien lo tiene como cliente suele saber su nombre.'), porRegex([
    /\b(?:prezad[oa]|car[oa]|estimad[oa]|querid[oa])\(?(?:\(?a\)?)?\)?,? (?:cliente|usuari[oa]|amig[oa]|consumidor\w*|correntista|segurad[oa])\b/g, /\bsenhor\(a\)/g, /\b(?:cliente|usuario)\b(?=[ ,:]+(?:sua|seu|evite|voce|temos))/g,
  ])),
  r('protege-codigo', 'prova', 'favor', bi('Protege o seu código', 'Protects your code', 'Protege su código'), bi('Mensagem de verdade avisa para não passar o código a ninguém.', 'Real messages tell you not to share the code with anyone.', 'Un mensaje de verdad avisa que no se pase el código a nadie.'), porRegex([
    /\b(?:nao|nunca) (?:\w+ )?(?:compartilhe|partilhe|informe|passe|repasse|envie|forneca|digite|revele)\b[^.!?\n]{0,45}/g, /\b(?:nao|nunca) (?:pedimos|solicitamos|pede|solicita|pediremos|ligamos|enviamos|clicar)\b[^.!?\n]{0,45}/g, /\bnao clique\b[^.!?\n]{0,30}/g,
  ])),
  r('canal-seu', 'prova', 'favor', bi('Manda conferir pelo seu caminho', 'Tells you to check through your own path', 'Pide comprobar por su propio camino'), bi('Sugere o app ou o número que você já tem, sem empurrar link.', 'Suggests the app or number you already have, without pushing a link.', 'Sugiere la aplicación o el número que usted ya tiene, sin empujar un enlace.'), ({ p, links }) => {
    if (links.some((l) => l.situacao !== 'oficial' && l.situacao !== 'restrito')) return null
    return porRegex([/\b(?:abra|consulte|veja|confira|acompanhe|verifique|pelo|no|direto no|dentro do|entre no|acesse)\b[^.!?\n]{0,16}?\b(?:app|aplicativo)\b/g, /\b(?:numero|telefone)\b[^.!?\n]{0,14}\bverso do\b/g, /\batras do (?:seu )?cartao\b/g, /\bdigite (?:o endereco|voce mesmo)\b/g, /\b(?:compareca|passe|va) (?:a|ate|na|em) (?:uma |sua |nossa )?(?:agencia|loja|recepcao)\b/g])({ p, links, marcas: [] })
  }),
  r('link-oficial', 'prova', 'favor', bi('Endereço oficial', 'Official address', 'Dirección oficial'), bi('O dono do endereço é a própria marca ou um órgão público.', 'The address belongs to the brand itself or to a public body.', 'El dueño de la dirección es la propia marca o un organismo público.'), doLink(['oficial', 'restrito'])),
  r('detalhe', 'prova', 'favor', bi('Detalhe do seu caso', 'Detail about your case', 'Detalle de su caso'), bi('Cita pedido, final do cartão ou protocolo. Ajuda, mas não basta: dado vazado também aparece em golpe.', 'Mentions an order, card ending or ticket number. It helps but is not enough: leaked data shows up in scams too.', 'Cita un pedido, el final de la tarjeta o un protocolo. Ayuda, pero no basta: un dato filtrado también aparece en fraudes.'), porRegex([
    /\b(?:pedido|protocolo|reserva|nota fiscal|contrato|fatura)(?: (?:numero|n[ºo°.]*|n))? ?(?:#|:|n?[ºo°])? ?[a-z]{0,3}[\d-]{4,}/g, /\b(?:final|terminad[oa] em|cartao final) \d{3,4}\b/g, /\b(?:pedido|fatura|protocolo|reserva)\b[^.!?\n]{0,8}(?:\[(?:order|invoice|numero|nº|n)[^\]]*\]|#\[[^\]]+\])/g,
  ])),
  r('sem-cobrar', 'prova', 'favor', bi('Deixa você sair', 'Lets you opt out', 'Le deja salir'), bi('Aceita que você já pagou, não quer ou prefere outro horário.', 'Accepts that you already paid, do not want it, or prefer another time.', 'Acepta que usted ya pagó, no lo quiere o prefiere otro horario.'), porRegex([
    /\b(?:se|caso) (?:ja|o pagamento ja|voce ja|o pagamento)[^.!?\n]{0,40}(?:pag\w+|efetuad\w+|desconsider\w+)/g, /\bdesconsider\w+/g, /\bpara (?:sair|cancelar o recebimento|nao receber|parar)\b[^.!?\n]{0,25}/g, /\bdescadastr\w+/g, /\bremarcar|\breagendar\b/g, /\bquando (?:puder|for conveniente)\b/g, /\bqualquer duvida\b|\bem caso de duvidas?\b/g,
  ])),
]

/** Pedidos que, atendidos, custam dinheiro ou conta. Os outros só abrem caminho. */
/** Só entra quando nenhuma regra de pedido disparou. */
export const NADA_PEDE: Sinal = { id: 'nada-pede', eixo: 'prova', sentido: 'favor', nome: bi('Não pede nada', 'Asks for nothing', 'No pide nada'), porque: bi('Só informa. Sem pedido, sobra pouco para explorar.', 'It only informs. With no request there is little to exploit.', 'Solo informa. Sin pedido, queda poco para explotar.') }

export const PEDIDO_FORTE = ['abrir-link', 'pagar', 'dar-codigo', 'dar-dados', 'instalar', 'ligar', 'devolver', 'emprestar', 'mudar-canal']
