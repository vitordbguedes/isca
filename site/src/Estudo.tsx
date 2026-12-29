import medidas from '../../dados/medidas/evidencia.json' with { type: 'json' }
import { REPO, REPO_ABERTO } from './Autoria.tsx'
import { Curvas } from './Cenas.tsx'
import { useLingua } from './lingua.tsx'

const v = medidas.validacao

/** O trecho curto que fecha a página de leitura. */
export function ResumoEstudo() {
  const { t, pct } = useLingua()
  return (
    <section className="resumo">
      <h2>{t('O quanto ela acerta', 'How often it is right', 'Cuánto acierta')}</h2>
      <dl>
        <div><dt>{t('dos golpes reais por SMS receberam alerta', 'of real scam texts raised an alert', 'de los fraudes reales por SMS recibieron alerta')}</dt><dd>{pct(v.sms.confira.taxa)}</dd></div>
        <div><dt>{t('das mensagens comuns receberam alerta sem precisar', 'of everyday messages raised a false alarm', 'de los mensajes comunes recibieron alerta sin necesidad')}</dt><dd>{pct(v.dia.confira.taxa)}</dd></div>
        <div><dt>{t('dos golpes de grupos do Telegram foram percebidos. É onde ela falha', 'of scams from Telegram groups were noticed. This is where it fails', 'de los fraudes de grupos de Telegram fueron percibidos. Ahí es donde falla')}</dt><dd>{pct(medidas.telegram.golpes.confira.taxa)}</dd></div>
      </dl>
      <a className="segue" href="#/estudo">{t('Ver o método, os erros e os limites', 'See the method, the errors and the limits', 'Ver el método, los errores y los límites')}</a>
    </section>
  )
}

export function Estudo() {
  const { t, l, num, pct } = useLingua()
  const faixa = (x: { de: number; ate: number }) => t(`${pct(x.de)} a ${pct(x.ate)}`, `${pct(x.de)} to ${pct(x.ate)}`, `${pct(x.de)} a ${pct(x.ate)}`)
  const linhas = [
    [t('Golpes reais por SMS', 'Real scam texts', 'Fraudes reales por SMS'), v.sms.confira],
    [t('Golpes de 2026, reconstruídos de relatos', '2026 scams, rebuilt from reports', 'Fraudes de 2026, reconstruidos de relatos'), v.recentes.confira],
    [t('Golpes escritos para o projeto', 'Scams written for the project', 'Fraudes escritos para el proyecto'), v.escritos.confira],
    [t('Mensagens comuns (o certo é zero)', 'Everyday messages (zero is right)', 'Mensajes comunes (lo correcto es cero)'), v.dia.confira],
    [t('Modelos de marca (o certo é zero)', 'Brand templates (zero is right)', 'Modelos de marca (lo correcto es cero)'), medidas.marcas.antes.confira],
    [t('Modelos de marca, depois da revisão', 'Brand templates, after the review', 'Modelos de marca, después de la revisión'), medidas.marcas.depois.confira],
  ] as const
  const nomes: Record<string, string> = { juntos: t('Regras e texto juntos', 'Rules and text together', 'Reglas y texto juntos'), so_regras: t('Só as regras', 'Rules only', 'Solo las reglas'), so_texto: t('Só o texto', 'Text only', 'Solo el texto') }
  const falsos = medidas.enderecos.falsos.reduce((s, x) => ({ n: s.n + x.n, p: s.p + x.pegos }), { n: 0, p: 0 })
  const cobranca = medidas.marcas.por_assunto.find((x) => x.categoria === 'cobranca')
  const promo = medidas.marcas.por_assunto.find((x) => x.categoria === 'promocao')
  const zap = medidas.whatsapp
  const doc = (p: string) => `${REPO}/blob/main/${p}`
  return (
    <div className="pagina larga estudo">
      <h1>{t('O golpe copia a marca. A marca ajuda.', 'Scams copy brands. Brands help them.', 'El fraude copia a la marca. La marca ayuda.')}</h1>
      <section className="duas">
        <div>
          <h2>{t('O problema', 'The problem', 'El problema')}</h2>
          <p>{t('Em 12 meses, 15,8% dos brasileiros perderam dinheiro em golpe por internet ou telefone, cerca de 26 milhões de pessoas.', 'In 12 months, 15.8% of Brazilians lost money to an online or phone scam, about 26 million people.', 'En 12 meses, el 15,8% de los brasileños perdió dinero en un fraude por internet o teléfono, cerca de 26 millones de personas.')} <a href="https://forumseguranca.org.br/wp-content/uploads/2026/05/os-gatilhos-da-inseguranca-resumo-executivo-2026.pdf" rel="noopener">Datafolha e FBSP, 2026</a></p>
          <p>{t('A resposta comum é ensinar a pessoa a desconfiar. Só que a mensagem verdadeira usa a mesma pressa, o mesmo link e o mesmo tom. Quem desconfia de tudo perde o aviso do banco; quem confia, perde o dinheiro.', 'The usual answer is to teach people to be suspicious. But genuine messages use the same rush, the same link and the same tone. Those who distrust everything miss the bank’s warning; those who trust lose money.', 'La respuesta común es enseñar a desconfiar. Pero el mensaje verdadero usa la misma prisa, el mismo enlace y el mismo tono. Quien desconfía de todo pierde el aviso del banco; quien confía, pierde el dinero.')}</p>
        </div>
        <div>
          <h2>{t('A minha aposta', 'My bet', 'Mi apuesta')}</h2>
          <p>{t('Persuadir não é crime. O que separa o golpe é a soma de três coisas: como a mensagem empurra, o que ela pede e o que dá para conferir. Por isso a Isca tem dois lados com o mesmo motor. Ajuda quem recebe a ler e quem envia a não parecer golpe.', 'Persuasion is not a crime. What sets a scam apart is three things together: how it pushes, what it asks for and what can be checked. So Isca has two sides on one engine. It helps those who receive to read, and those who send not to look like a scam.', 'Persuadir no es delito. Lo que separa al fraude es la suma de tres cosas: cómo empuja, qué pide y qué se puede comprobar. Por eso Isca tiene dos lados con el mismo motor. Ayuda a quien recibe a leer y a quien envía a no parecer fraude.')}</p>
        </div>
      </section>
      <section>
        <h2>{t(`${medidas.marcas.antes.confira.sim} de ${medidas.marcas.antes.confira.n} modelos prontos de marca parecem golpe`, `${medidas.marcas.antes.confira.sim} of ${medidas.marcas.antes.confira.n} ready-made brand templates look like scams`, `${medidas.marcas.antes.confira.sim} de ${medidas.marcas.antes.confira.n} modelos listos de marca parecen fraude`)}</h2>
        <p>{t(`São textos publicados por plataformas de mensageria e de e-commerce para as empresas copiarem. Cobrança (${cobranca?.antes} de ${cobranca?.n}) e promoção (${promo?.antes} de ${promo?.n}) são os piores. Com as trocas da Isca, sobram ${medidas.marcas.depois.confira.sim}. Quem mede é um modelo que não viu a fonte do texto.`, `These are texts published by messaging and e-commerce platforms for companies to copy. Collections (${cobranca?.antes} of ${cobranca?.n}) and promotions (${promo?.antes} of ${promo?.n}) are the worst. With Isca’s changes, ${medidas.marcas.depois.confira.sim} remain. The measuring model never saw the source of the text.`, `Son textos publicados por plataformas de mensajería y de comercio electrónico para que las empresas los copien. Cobranza (${cobranca?.antes} de ${cobranca?.n}) y promoción (${promo?.antes} de ${promo?.n}) son los peores. Con los cambios de Isca quedan ${medidas.marcas.depois.confira.sim}. Mide un modelo que no vio la fuente del texto.`)}</p>
        <Curvas />
      </section>
      <section>
        <h2>{t('Como ela decide', 'How it decides', 'Cómo decide')}</h2>
        <ol className="fluxo">
          <li><b>{t('Regras de linguagem', 'Language rules', 'Reglas de lenguaje')}</b>{t(`${medidas.corpus.sinais} sinais de pressão, pedido e prova, cada um com o motivo escrito.`, `${medidas.corpus.sinais} signals of pressure, request and proof, each with a written reason.`, `${medidas.corpus.sinais} señales de presión, pedido y prueba, cada una con su motivo escrito.`)}</li>
          <li><b>{t('Leitura do endereço', 'Address reading', 'Lectura de la dirección')}</b>{t(`Compara o link com ${medidas.enderecos.dominios} domínios de ${medidas.enderecos.marcas} marcas, sem abrir a página.`, `Compares the link with ${medidas.enderecos.dominios} domains of ${medidas.enderecos.marcas} brands, without opening the page.`, `Compara el enlace con ${medidas.enderecos.dominios} dominios de ${medidas.enderecos.marcas} marcas, sin abrir la página.`)}</li>
          <li><b>{t('Modelo treinado', 'Trained model', 'Modelo entrenado')}</b>{t(`Regressão logística em ${num(medidas.corpus.mensagens)} mensagens. Aprende o peso de cada sinal e de ${num(medidas.corpus.palavras)} palavras e trechos.`, `Logistic regression on ${num(medidas.corpus.mensagens)} messages. It learns the weight of each signal and of ${num(medidas.corpus.palavras)} words and fragments.`, `Regresión logística en ${num(medidas.corpus.mensagens)} mensajes. Aprende el peso de cada señal y de ${num(medidas.corpus.palavras)} palabras y fragmentos.`)}</li>
          <li><b>{t('Regras fixas', 'Fixed rules', 'Reglas fijas')}</b>{t('Pedir código ou senha é golpe, qualquer que seja a nota.', 'Asking for a code or password is a scam, whatever the score.', 'Pedir código o contraseña es fraude, sea cual sea la nota.')}</li>
        </ol>
        <p>{t(`Não uso modelo de linguagem na leitura. Ele daria uma resposta sem conta aberta, exigiria mandar a mensagem para um servidor e custaria por uso. Este responde em ${num(medidas.tempo_ms.p50, 2)} ms, no aparelho.`, `I do not use a language model for the reading. It would answer without showing its sums, require sending the message to a server and cost money per use. This one answers in ${num(medidas.tempo_ms.p50, 2)} ms, on the device.`, `No uso un modelo de lenguaje en la lectura. Daría una respuesta sin mostrar la cuenta, exigiría enviar el mensaje a un servidor y costaría por uso. Este responde en ${num(medidas.tempo_ms.p50, 2)} ms, en el aparato.`)}</p>
      </section>
      <section>
        <h2>{t('Quanto acerta', 'How often it is right', 'Cuánto acierta')}</h2>
        <div className="rolagem" tabIndex={0} role="region" aria-label={t('Medidas', 'Measurements', 'Medidas')}>
          <table>
            <thead><tr><th>{t('Grupo', 'Group', 'Grupo')}</th><th>{t('Mensagens', 'Messages', 'Mensajes')}</th><th>{t('Com alerta', 'Alerted', 'Con alerta')}</th><th>{t('Margem de 95%', '95% interval', 'Margen del 95%')}</th></tr></thead>
            <tbody>{linhas.map(([n, x]) => <tr key={n}><td>{n}</td><td>{num(x.n)}</td><td><b>{pct(x.taxa, 1)}</b></td><td>{faixa(x)}</td></tr>)}</tbody>
          </table>
        </div>
        <p>{t('Cada mensagem é avaliada por um modelo que não viu nenhuma parecida: textos da mesma família ficam sempre do mesmo lado da divisão. A nota vai de 0 a 100 e não é a chance de golpe no mundo real, porque no treino os dois grupos pesam igual.', 'Each message is scored by a model that never saw a similar one: texts from the same family always stay on the same side of the split. The score runs from 0 to 100 and is not the real-world chance of a scam, because both groups weigh the same in training.', 'Cada mensaje lo evalúa un modelo que no vio ninguno parecido: los textos de la misma familia quedan siempre del mismo lado de la división. La nota va de 0 a 100 y no es la probabilidad real de fraude, porque en el entrenamiento los dos grupos pesan igual.')}</p>
        <div className="rolagem" tabIndex={0} role="region" aria-label={t('Comparação de versões', 'Version comparison', 'Comparación de versiones')}>
          <table>
            <thead><tr><th>{t('Com o mesmo alarme falso (7%)', 'At the same false alarm rate (7%)', 'Con la misma falsa alarma (7%)')}</th><th>{t('Pega dos SMS', 'Scam texts caught', 'Detecta de los SMS')}</th><th>{t('Separação (AUC)', 'Separation (AUC)', 'Separación (AUC)')}</th></tr></thead>
            <tbody>{medidas.comparacao.map((x) => <tr key={x.versao}><td>{nomes[x.versao]}</td><td>{pct(x.sms, 1)}</td><td>{num(x.auc, 3)}</td></tr>)}</tbody>
          </table>
        </div>
        <p>{t(`Endereços: pega ${falsos.p} de ${falsos.n} endereços falsos, gerados por mim com oito truques conhecidos, e acusa ${medidas.enderecos.populares.acusados} dos ${num(medidas.enderecos.populares.n)} domínios .br mais acessados.`, `Addresses: it catches ${falsos.p} of ${falsos.n} fake addresses, which I generated with eight known tricks, and flags ${medidas.enderecos.populares.acusados} of the ${num(medidas.enderecos.populares.n)} most visited .br domains.`, `Direcciones: detecta ${falsos.p} de ${falsos.n} direcciones falsas, generadas por mí con ocho trucos conocidos, y acusa ${medidas.enderecos.populares.acusados} de los ${num(medidas.enderecos.populares.n)} dominios .br más visitados.`)}</p>
      </section>
      <section className="painel limites">
        <h2>{t('Onde ela falha', 'Where it fails', 'Dónde falla')}</h2>
        <ul>
          <li><b>{t('Grupos do Telegram.', 'Telegram groups.', 'Grupos de Telegram.')}</b> {t(`Percebeu só ${medidas.telegram.golpes.confira.sim} de ${medidas.telegram.golpes.confira.n} golpes. A separação ficou no nível do acaso (AUC ${num(medidas.telegram.auc, 2)}). Não use a Isca para isso.`, `It noticed only ${medidas.telegram.golpes.confira.sim} of ${medidas.telegram.golpes.confira.n} scams. Separation was no better than chance (AUC ${num(medidas.telegram.auc, 2)}). Do not use Isca for that.`, `Percibió solo ${medidas.telegram.golpes.confira.sim} de ${medidas.telegram.golpes.confira.n} fraudes. La separación quedó al nivel del azar (AUC ${num(medidas.telegram.auc, 2)}). No use Isca para eso.`)}</li>
          <li><b>{t('Conversas de WhatsApp.', 'WhatsApp chats.', 'Conversaciones de WhatsApp.')}</b> {t(`Em mensagens públicas de grupos, sem rótulo de golpe, deu alerta em ${zap.map((x) => `${pct(x.confira.taxa, 1)} (${x.ano})`).join(' e ')}.`, `On public group messages, with no scam label, it raised alerts in ${zap.map((x) => `${pct(x.confira.taxa, 1)} (${x.ano})`).join(' and ')}.`, `En mensajes públicos de grupos, sin etiqueta de fraude, dio alerta en ${zap.map((x) => `${pct(x.confira.taxa, 1)} (${x.ano})`).join(' y ')}.`)}</li>
          <li><b>{t('Eu li os erros.', 'I read the errors.', 'Yo leí los errores.')}</b> {t('Escrevi regras depois de ver mensagens do conjunto de SMS. A validação mede bem os pesos, mas é otimista sobre as regras.', 'I wrote rules after seeing messages from the SMS set. Validation measures the weights well but is optimistic about the rules.', 'Escribí reglas después de ver mensajes del conjunto de SMS. La validación mide bien los pesos, pero es optimista con las reglas.')}</li>
          <li><b>{t('Ninguém de fora testou.', 'Nobody outside has tested it.', 'Nadie de afuera la probó.')}</b> {t('Não há usuários nem dado de campanha real. O efeito sobre golpe evitado ou clique em campanha é hipótese.', 'There are no users and no real campaign data. The effect on scams avoided or campaign clicks is a hypothesis.', 'No hay usuarios ni datos de campaña real. El efecto sobre fraude evitado o clics de campaña es hipótesis.')}</li>
        </ul>
      </section>
      <section className="duas">
        <div>
          <h2>{t('Próximo passo', 'Next step', 'Próximo paso')}</h2>
          <p>{t('Testar o revisor em uma régua real de cobrança: metade recebe o texto atual, metade o revisado. Eu olharia pagamento em dia, chamados perguntando “é golpe?” e bloqueios do remetente.', 'Test the reviewer on a real collections flow: half get the current text, half the revised one. I would watch on-time payment, tickets asking “is this a scam?” and sender blocks.', 'Probar el revisor en un flujo real de cobranza: la mitad recibe el texto actual y la mitad el revisado. Miraría pago a tiempo, consultas de “¿es un fraude?” y bloqueos del remitente.')}</p>
          {REPO_ABERTO && <p><a href={doc('docs/metodologia.md')}>{t('Metodologia', 'Methodology', 'Metodología')}</a> · <a href={doc('docs/dados.md')}>{t('Fontes dos dados', 'Data sources', 'Fuentes de los datos')}</a> · <a href={doc('docs/decisoes')}>{t('Decisões', 'Decisions', 'Decisiones')}</a></p>}
        </div>
        <dl className="ficha">
          <div><dt>{t('Estado', 'Status', 'Estado')}</dt><dd>{t('MVP, sem usuários', 'MVP, no users yet', 'MVP, sin usuarios')}</dd></div>
          <div><dt>{t('Período', 'Period', 'Período')}</dt><dd>{l === 'en' ? 'December 2026' : t('dezembro de 2026', '', 'diciembre de 2026')}</dd></div>
          <div><dt>{t('Papel', 'Role', 'Papel')}</dt><dd>{t('produto, regra de negócio, dados e validação', 'product, business rules, data and validation', 'producto, regla de negocio, datos y validación')}</dd></div>
          <div><dt>Stack</dt><dd>TypeScript, React, Three.js, scikit-learn, Tesseract, MCP</dd></div>
          <div><dt>{t('Dados', 'Data', 'Datos')}</dt><dd>{t('públicos e escritos para o projeto', 'public and written for the project', 'públicos y escritos para el proyecto')}</dd></div>
          <div><dt>{t('Testes', 'Tests', 'Pruebas')}</dt><dd>{t('motor, plano, lote, MCP e navegador', 'engine, plan, batch, MCP and browser', 'motor, plan, lote, MCP y navegador')}</dd></div>
          {REPO_ABERTO && <div><dt>{t('Código', 'Code', 'Código')}</dt><dd><a href={REPO}>github.com/vitordbguedes/isca</a></dd></div>}
        </dl>
      </section>
    </div>
  )
}
