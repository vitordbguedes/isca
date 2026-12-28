# Dados

| Conjunto | Mensagens | Está aqui? | Origem |
|---|---|---|---|
| Golpes reais por SMS | 201, mais 9 legítimas | Sim, `dados/externos/imc25-pt.csv` | IMC 2025, CC BY 4.0 |
| Golpes de 2026 | 120 | Não | [ManoelVictorD/golpes-texto](https://github.com/ManoelVictorD/golpes-texto), MIT, reconstruídos de relatos |
| Golpes escritos para o projeto | 84 | Sim, `dados/proprios/golpes.txt` | Projeto |
| Mensagens comuns | 155 | Sim, `dados/proprios/legitimas.txt` | Projeto |
| Modelos prontos de marca | 202 | Só a nota e o endereço da fonte | Páginas públicas, abaixo |

Os 202 modelos não são republicados porque o texto é de quem escreveu. `dados/medidas/notas.csv` traz a nota de cada um, com a fonte numerada: o achado é sobre o texto pronto, não sobre quem publicou.

## Páginas de onde vieram os modelos, lidas em 27/12/2026

- sinch.com/pt/blog/modelos-de-sms/
- sinch.com/pt/engage/resources/sms-automation/sms-de-lembrete-de-pagamento-pendente/
- sinch.com/pt/engage/resources/sms-marketing/modelos-de-sms-para-black-friday/
- nuvemshop.com.br/blog/mensagem-de-cobranca/
- tray.com.br/escola/mensagem-de-cobranca/
- cora.com.br/blog/mensagem-de-cobranca-sms-exemplos/
- jivochat.com.br/blog/comunicacao/texto-para-copiar.html
- jivochat.com.br/blog/vendas/mensagem-de-cobranca.html
- clevertap.com/pt/blog/45-modelos-de-notificacoes-push-em-tempo-real/ (parte da página)
- m.aisensy.com/blog/pt/100-mensagens-de-alta-conversao-no-whatsapp/ (parte da página)

## Só para medir, sem entrar no treino

- Telegram com rótulo humano, 490 mensagens: `WebMeireSantos/dataset-golpes-telegram-tcc`, CC BY 4.0.
- Grupos públicos de WhatsApp, 2018 e 2020: projeto FakeWhatsApp.Br, GPL-3.0. Publico só as contagens.
- Domínios mais acessados: Cisco Umbrella.

## Domínios oficiais

`dados/dominios-conferidos.csv` traz o titular de cada domínio .br no registro.br em 27/12/2026. Quatro candidatos ficaram de fora porque o titular é outra empresa. Os que não terminam em .br, e google.com.br, foram conferidos só pela presença na lista de mais acessados.

## Cuidado com pessoas

O recorte de SMS já vem mascarado pelos autores, e retirei nomes que sobraram. Os nomes nos exemplos do projeto são inventados. Endereço falso de exemplo termina em `.example`, que ninguém consegue registrar.
