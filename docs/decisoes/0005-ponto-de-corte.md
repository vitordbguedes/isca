# 0005. Ponto de corte com menos alarme falso

**Contexto.** Antes de incluir doze exemplos de notícia, o corte ficava mais baixo: pegava 91,5% dos SMS reais, mas dava alerta em 10,8% das conversas de WhatsApp de 2018. Com eles, pega 86,6% e dá 2,4%.

**Opções.** Manter o corte baixo; subir o corte; dois níveis.

**Decisão.** Corte mais alto e dois níveis: "confira" e "parece golpe".

**Consequência.** Escapam mais golpes. Escolhi assim porque alerta que toca à toa ensina a ignorar alerta. Para não esconder o preço, o nível mais baixo diz "não achei sinal", nunca "é seguro".
