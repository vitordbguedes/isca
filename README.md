# Isca

O golpe e a promoção empurram do mesmo jeito. A Isca lê uma mensagem em português e separa três coisas: como ela empurra, o que ela pede e o que dá para conferir. Serve para quem recebe e para quem envia.

MVP, sem usuários ainda.

## O problema

- 15,8% dos brasileiros perderam dinheiro em golpe por internet ou telefone em 12 meses, cerca de 26 milhões de pessoas ([Datafolha e FBSP, 2026](https://forumseguranca.org.br/wp-content/uploads/2026/05/os-gatilhos-da-inseguranca-resumo-executivo-2026.pdf), p. 9).
- 53% dos consumidores já confundiram uma mensagem verdadeira de marca com fraude ([Sinch, 2025](https://www.terra.com.br/economia/financas-pessoais/53-dos-consumidores-ja-confundiram-mensagens-legitimas-com-golpes,a26e65fdffefecca926f4bb55c424b55r1co5k9e.html); a notícia não informa a amostra).

Ensinar a desconfiar resolve metade. A outra metade é a marca parar de escrever como o golpista.

## O que ela faz

| Página | Para quem | O que entrega |
|---|---|---|
| Ler | quem recebe | Mensagem marcada, nota aberta, roteiro do golpe e o botão que tira a pressão e mostra só o pedido. Lê print no próprio aparelho |
| Já caí | quem perdeu dinheiro ou acesso | Passos em ordem, prazo de 80 dias do Pix, links oficiais, textos prontos e lembrete no calendário |
| Marcas | quem envia | Trocas que se aceitam uma a uma, nota antes e depois, e a campanha inteira em CSV, com peso pelo volume |
| Treino | qualquer pessoa | Dez mensagens prontas ou um treino com as suas, para jogar ou mandar por link. Conta o golpe que passou e a mensagem boa recusada |
| Evidência | quem avalia | Método, medidas, erros e limites |

O texto não sai do aparelho: não há servidor, conta nem medição de acesso.

## Como decide

1. **Regras** acham 34 sinais, cada um com o motivo escrito.
2. **Endereço**: compara o link com 122 domínios de 80 marcas, sem abrir a página.
3. **Modelo**: regressão logística que aprendeu, em 771 mensagens, quanto pesa cada sinal e cada palavra.
4. **Regras fixas** passam na frente da conta. Pedir código ou senha é golpe, qualquer que seja a nota.

O desenho está em [docs/arquitetura.md](docs/arquitetura.md) e os motivos em [docs/decisoes](docs/decisoes).

## Evidência

Cada mensagem foi avaliada por um modelo que não viu nenhuma da mesma família. Intervalo de 95%, sorteando famílias.

| Grupo | Mensagens | Com alerta | Intervalo |
|---|---|---|---|
| Golpes reais por SMS | 201 | 86,6% | 81% a 92% |
| Golpes de 2026, reconstruídos de relatos | 120 | 98,3% | 95% a 100% |
| Golpes escritos para o projeto | 84 | 91,7% | 85% a 98% |
| Mensagens comuns, onde o certo é zero | 155 | 7,1% | 2% a 13% |
| Modelos prontos de marca, onde o certo é zero | 202 | 15,3% | 6% a 28% |
| Os mesmos modelos, depois da revisão | 202 | 2,0% | 0% a 5% |

Os modelos são textos que plataformas de mensageria e de e-commerce publicam para as empresas copiarem: 31 de 202 parecem golpe, e 4 depois das trocas da Isca.

## Limites

- **Falha em grupos do Telegram.** Em 490 mensagens com rótulo humano, percebeu 16 de 80 golpes (20,0%), com 8,8% de alarme falso. A separação ficou no nível do acaso (AUC 0,483). Não use para isso.
- **Eu li os erros.** Escrevi regras depois de ver mensagens do conjunto de SMS. A validação mede bem os pesos e é otimista sobre as regras.
- **A nota não é a chance real de golpe.** No treino, golpe e mensagem boa pesam igual.
- **Os endereços falsos do teste foram gerados por mim**, com oito truques conhecidos. Pega 565 de 580.
- **Ninguém de fora testou.** O efeito em golpe evitado ou em resultado de campanha é hipótese.
- Lê português do Brasil. A interface também abre em inglês e espanhol.

## Como rodar

Node 22.18 ou mais novo.

```sh
npm install
npm run dev                                           # site
npm run verificar                                     # lint, tipos, testes e build
npm run e2e                                           # testes no navegador
node cli/isca.ts "Cole aqui a mensagem"
node cli/isca.ts lote mensagens.csv --limite 51       # barra a campanha no CI
npm run mcp                                           # as mesmas regras para um assistente
```

Treinar de novo pede parte dos dados que não está aqui. O motivo e as fontes estão em [docs/dados.md](docs/dados.md).

## In English

Isca reads Brazilian Portuguese messages and separates three things: how they push, what they ask for and what can be checked. It helps people spot scams and helps brands stop sounding like them. It runs on the device, in Portuguese, English and Spanish. In validation it flagged 86.6% of 201 real scam texts, with alerts on 7.1% of everyday messages. It fails on Telegram groups, and nobody outside the project has tested it yet.

---

© 2026 Vitor Guedes. Todos os direitos reservados. O código está público para leitura e avaliação; veja [LICENSE](LICENSE) e [TERCEIROS.md](TERCEIROS.md).
