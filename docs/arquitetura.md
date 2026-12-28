# Arquitetura

Um motor só, sem dependência e sem rede. O site, a linha de comando e o servidor MCP chamam as mesmas funções.

```mermaid
flowchart LR
  T[Texto] --> P[texto.ts<br>sem acento, letra trocada desfeita]
  I[Print] -->|OCR no aparelho| T
  P --> S[sinais.ts<br>34 sinais]
  P --> D[dominios.ts<br>de quem é o link]
  P --> M[modelo.ts<br>palavras e trechos]
  S --> C[ler.ts<br>soma os pesos]
  D --> S
  M --> C
  C --> F{Regra fixa?}
  F -->|sim| G[nível golpe]
  F -->|não| N[nota e nível]
  N --> R[revisar.ts e lote.ts<br>marca]
  N --> U[nu.ts<br>só o pedido]
  G --> U
  K[plano.ts<br>quem já caiu]
  R & U & K --> A[Site, CLI e MCP]
```

## Pastas

| Pasta | O que guarda |
|---|---|
| `motor/` | A regra de negócio, em TypeScript puro |
| `modelo/` | Extração, treino em Python e medição |
| `dados/` | Exemplos do projeto, conjunto público, domínios conferidos e medidas |
| `site/` | React, sem biblioteca de componente. Three.js só nas cenas |
| `cli/`, `mcp/` | Outras duas portas para o mesmo motor |
| `testes/`, `e2e/` | Regra e navegador |

## Caminho de um número até a tela

`modelo/extrair.ts` roda as regras do site sobre o corpus. `modelo/treinar.py` aprende os pesos e guarda a nota que cada mensagem recebeu de um modelo que não a viu. `modelo/medir.ts` transforma as notas em `dados/medidas/evidencia.json`. A página de evidência lê esse arquivo, e um teste refaz a contagem a partir de `notas.csv`.

As regras são as mesmas no treino e no site porque o treino chama o código do site, em vez de uma cópia em Python.

## Privacidade

- A política de segurança da página (`connect-src 'self'`) impede chamada para fora. Um teste no navegador confere.
- O texto compartilhado pelo celular chega por POST ao service worker. Não passa por endereço nem por servidor.
- O dicionário do leitor de print só é baixado quando alguém escolhe uma imagem, e vem do próprio site.
- Nada é guardado, fora a língua escolhida.

## Cenas em 3D

A cena da leitura não é enfeite pronto: monta a mensagem que está no campo. Em cima, o texto com os trechos marcados; no meio, as palavras; embaixo, a conta e a nota. O anzol só desce quando há um pedido ou uma prova falsa. Sem WebGL ou com movimento reduzido, a página diz o mesmo em texto. As cenas param fora da tela.
