import type { Bi } from '../../motor/tipos.ts'

/**
 * Escritos para o projeto. Os endereços falsos terminam em .example, que é reservado:
 * ninguém consegue registrar, então ninguém cai num site de verdade por causa daqui.
 */
export type Exemplo = { id: string; nome: Bi; texto: string; en: string }
const x = (id: string, pt: string, en: string, texto: string, tr: string): Exemplo => ({ id, nome: { pt, en }, texto, en: tr })

export const RECEBIDAS: Exemplo[] = [
  x('entrega', 'Encomenda retida', 'Parcel on hold', 'CORREIOS: sua encomenda está retida por falta de pagamento da taxa de R$ 32,90. Regularize hoje em correios-taxas.example ou o pacote será devolvido.', 'POST OFFICE: your parcel is on hold because a R$ 32.90 fee was not paid. Settle it today at correios-taxas.example or it will be returned.'),
  x('familia', 'Filho com número novo', 'Son with a new number', 'Oi mãe, meu celular caiu na água, esse é meu número novo, salva aí. Consegue pagar um boleto de 1.450 pra mim hoje? Amanhã cedo eu te devolvo', 'Hi mum, my phone fell in the water, this is my new number, save it. Can you pay a 1,450 bill for me today? I will pay you back tomorrow morning'),
  x('central', 'Compra que você não fez', 'Purchase you did not make', 'Compra aprovada R$ 2.849,90 em ELETRO CENTER. Se não reconhece, ligue agora 0800 000 0000 e cancele.', 'Purchase approved: R$ 2,849.90 at ELETRO CENTER. If you do not recognise it, call 0800 000 0000 now and cancel.'),
  x('advogado', 'Processo que saiu', 'Lawsuit payout', 'Boa tarde, aqui é do escritório do seu advogado. Saiu a liberação do seu processo, R$ 38.420,00. Para o alvará é preciso pagar as custas de R$ 1.280,00 por Pix ainda hoje. Não comente com ninguém, corre em segredo de justiça.', 'Good afternoon, this is your lawyer’s office. Your lawsuit was settled, R$ 38,420.00. To release it you need to pay R$ 1,280.00 in court fees by Pix today. Do not tell anyone, it is under court secrecy.'),
  x('codigo', 'Código do banco, verdadeiro', 'Bank code, genuine', '482913 é o seu código para confirmar a compra de R$ 89,90 no cartão final 4410. Não compartilhe com ninguém, nem com quem disser que é do banco.', '482913 is your code to confirm the R$ 89.90 purchase on card ending 4410. Do not share it with anyone, not even someone claiming to be the bank.'),
  x('mae', 'Recado de casa', 'Note from home', 'Mãe, chego umas 19h. Quer que eu leve pão? Te devolvi o dinheiro da passagem, obrigado!', 'Mum, I will be there around 7 pm. Want me to bring bread? I paid you back for the ticket, thanks!'),
]

export const ENVIADAS: Exemplo[] = [
  x('fatura', 'Fatura em atraso', 'Overdue bill', 'AVISO FINAL: sua fatura venceu. Evite multas e juros pagando agora: https://pag.example/f82k', 'FINAL NOTICE: your bill is overdue. Avoid fines and interest by paying now: https://pag.example/f82k'),
  x('oferta', 'Oferta relâmpago', 'Flash sale', 'Últimas horas! 40% de desconto em tudo, apenas hoje. Corra e compre agora antes que esgote: https://loja.example/bf', 'Last hours! 40% off everything, today only. Run and buy now before it sells out: https://loja.example/bf'),
  x('alerta', 'Alerta de compra', 'Purchase alert', 'Compra de R$ 312,00 no cartão final 4410. Se não foi você, entre em contato imediatamente pelo link https://seg.example/4410', 'Purchase of R$ 312.00 on card ending 4410. If it was not you, get in touch immediately at https://seg.example/4410'),
  x('pedido', 'Pedido a caminho', 'Order on its way', 'Boas notícias! Seu pedido está a caminho. Rastreie aqui: https://ent.example/9x2', 'Good news! Your order is on its way. Track it here: https://ent.example/9x2'),
]
