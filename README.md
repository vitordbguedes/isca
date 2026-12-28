# Isca

Lê mensagens suspeitas em português do Brasil. Mostra como a mensagem empurra, o que ela pede e o que dá para conferir. Serve para quem recebe e para quem envia.

A interface abre em português, inglês e espanhol, com os botões PT, EN e ES no topo. A leitura em si é de mensagens em português do Brasil.

O texto não sai do aparelho. Não há servidor.

## O que ela faz

- Marca pressão, pedido e prova no texto colado.
- Dá um nível: parece golpe, melhor conferir, ou sem sinal. Sem sinal não é garantia.
- Confere o endereço do link contra uma lista de marcas, sem abrir a página.
- Na página de quem envia, sugere trocas que tiram o que o golpe também usa.
- Lê um print no próprio aparelho quando os arquivos de OCR estão no site.

## Números

Os números abaixo saem de `dados/medidas/evidencia.json`, gerado em 27/12/2026.

| Recorte | Mensagens | Confira | Golpe |
| --- | --- | --- | --- |
| SMS | 201 | 86,6% | 65,2% |
| Recentes | 120 | 98,3% | 83,3% |
| Escritas | 84 | 91,7% | 60,7% |
| Dia a dia | 155 | 7,1% | 1,3% |
| Marcas, antes da revisão | 202 | 15,3% | 3,0% |
| Marcas, depois das trocas | 202 | 2,0% | 0% |

O corpus de treino tem 771 mensagens em 227 famílias. A leitura mediana no conjunto medido ficou em 0,18 ms.

## Como rodar

Precisa do Node 22.18 ou mais novo.

```sh
npm install
npm run dev
npm run verificar
node cli/isca.ts "Cole aqui a mensagem"
```

`npm run verificar` roda lint, tipos, testes e o build do site.

## English

Isca reads suspicious messages in Brazilian Portuguese and shows pressure, request and what can be checked. The interface is in Portuguese, English and Spanish. The detector is not a native reader of English or Spanish messages. The text stays on the device.

## Español

Isca lee mensajes sospechosos en portugués de Brasil y muestra la presión, el pedido y lo que se puede comprobar. La interfaz está en portugués, inglés y español. El detector no lee mensajes en inglés o español como lengua propia. El texto no sale del aparato.
