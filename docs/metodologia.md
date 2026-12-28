# Metodologia

## Pergunta

Dá para separar golpe de mensagem verdadeira pelo texto, mostrando a conta, e usar a mesma régua para uma marca não parecer golpe?

## Modelo

Regressão logística em dois andares. O primeiro lê palavras e trechos. O segundo soma a nota do primeiro com 34 sinais e 6 combinações, como ameaça junto de ação. Os sinais têm direção fixa: um sinal de pressão nunca pode ajudar uma mensagem. As duas classes pesam igual.

## Validação

- Cinco partes, repetidas três vezes, com semente 20261227.
- Mensagens da mesma família ficam sempre na mesma parte. Sem isso, uma cópia quase igual no treino inflaria o resultado.
- Modelos de marca são avaliados por um modelo que não viu a plataforma de onde vieram, antes e depois da revisão.
- O intervalo de 95% sorteia famílias inteiras, 2.000 vezes.

## Pontos de corte

Saem das notas da validação, não da mensagem de teste:

- **Golpe** (87): acima de 99% das mensagens comuns e de 95% dos modelos de marca.
- **Confira** (51): acima de 93% das mensagens comuns.

Um corte mais baixo pegaria mais golpe e daria mais alarme falso em conversa comum. O motivo da escolha está na [decisão 0005](decisoes/0005-ponto-de-corte.md).

## Comparação

Com o mesmo alarme falso de 7% nas mensagens comuns:

| Versão | Pega dos SMS reais | AUC |
|---|---|---|
| Regras e texto juntos | 85,6% | 0,967 |
| Só as regras | 77,6% | 0,923 |
| Só o texto | 39,3% | 0,904 |

## Fora do que ela conhece

| Conjunto, nunca usado no treino | Resultado |
|---|---|
| Telegram, 80 golpes e 410 legítimas com rótulo humano | Alerta em 20,0% dos golpes e em 8,8% das legítimas. AUC 0,483 |
| WhatsApp, grupos públicos de 2018, 2.433 mensagens sem rótulo de golpe | Alerta em 2,4% |
| WhatsApp, grupos públicos de 2020, 1.974 mensagens sem rótulo de golpe | Alerta em 6,9% |

## O que enfraquece estas medidas

- Li as mensagens de SMS, as de 2026 e uma amostra do WhatsApp de 2020 enquanto escrevia as regras. O WhatsApp de 2018 e o Telegram ficaram de fora do ajuste.
- 120 golpes de 2026 foram reconstruídos de relatos por outro autor, e 84 foram escritos para o projeto. São mais fáceis do que os reais, e o número mostra isso.
- O conjunto de SMS esconde os endereços. Por isso o modelo não aprendeu peso para link falso, e a leitura de endereço é regra.
- As mensagens comuns foram escritas para o projeto, não tiradas da caixa de ninguém. O alarme falso na vida real pode ser outro.
- Nos modelos de marca, a régua que mede é a mesma que sugere a troca. Mostra que o texto saiu da região do golpe, não que o cliente confiou mais.

## Contexto que a pessoa informa

Remetente desconhecido e mensagem inesperada somam 0,6 e 0,8 à conta; esperar por ela tira 0,8. São escolhas do projeto, não pesos aprendidos.
