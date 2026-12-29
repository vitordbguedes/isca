import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js'
import { describe, expect, it } from 'vitest'
import medidas from '../dados/medidas/evidencia.json' with { type: 'json' }
import { criarServidor } from '../mcp/ferramentas.ts'
import { avaliarEndereco } from '../motor/dominios.ts'
import { ler } from '../motor/ler.ts'
import { exportar, lerLote, resumo, revisarLote } from '../motor/lote.ts'
import { MARCAS } from '../motor/marcas.ts'
import { pedidoNu } from '../motor/nu.ts'
import { agenda, CONFERIDO_EM, diasEntre, limiteMed, plano, SITUACOES, somarDias, textos } from '../motor/plano.ts'
import { aplicar, chave, revisar } from '../motor/revisar.ts'
import { ENVIADAS, RECEBIDAS } from '../site/src/exemplos.ts'
import { desempacotar, empacotar } from '../site/src/meuTreino.ts'
import { RODADA } from '../site/src/rodada.ts'

const texto = (id: string) => RECEBIDAS.find((e) => e.id === id)!.texto

describe('pedido sem a pressão', () => {
  it('mostra o valor cobrado, não o ganho anunciado', () => {
    const n = pedidoNu(ler(texto('advogado')))
    expect(n.pedidos.map((p) => p.pt)).toEqual(['Pague R$ 1.280,00.'])
    expect(n.tirado).toContain('ainda hoje')
  })
  it('mostra o endereço e o telefone que a mensagem quer', () => {
    expect(pedidoNu(ler(texto('entrega'))).pedidos.map((p) => p.pt)).toContain('Abra correios-taxas.example.')
    expect(pedidoNu(ler(texto('central'))).pedidos.map((p) => p.pt)).toEqual(['Ligue para 0800 000 0000.'])
  })
})

describe('plano para quem caiu', () => {
  it('conta 80 dias, atravessando mês, ano e fevereiro bissexto', () => {
    expect(limiteMed('2026-12-28')).toBe('2027-03-18')
    expect(limiteMed('2028-01-01')).toBe('2028-03-21')
    expect(somarDias('2028-02-28', 1)).toBe('2028-02-29')
    expect(diasEntre('2026-12-28', limiteMed('2026-12-28'))).toBe(80)
  })
  it('manda contestar antes de guardar provas, e todo mundo recebe o boletim', () => {
    expect(plano(['pix'])[0]!.id).toBe('med')
    for (const s of SITUACOES) expect(plano([s.id]).map((p) => p.id)).toContain('bo')
    expect(plano(['whatsapp']).map((p) => p.id)).not.toContain('med')
  })
  it('todo prazo escrito tem fonte oficial em https', () => {
    for (const s of SITUACOES) for (const p of plano([s.id])) {
      if (/\d+ dias/.test(p.detalhe.pt + p.faca.pt)) expect(p.fonte, p.id).toBeDefined()
      if (p.fonte) expect(new URL(p.fonte.url).hostname).toMatch(/(gov\.br|ebc\.com\.br|whatsapp\.com)$/)
    }
  })
  it('a conferência das fontes não passou de 180 dias', () => {
    expect(diasEntre(CONFERIDO_EM, new Date().toISOString().slice(0, 10))).toBeLessThan(180)
  })
  it('o texto usa o que a pessoa preencheu e mostra o que falta', () => {
    const [banco] = textos(['pix'], { valor: '1.450,00', data: '2026-12-20', hora: '14:30' })
    expect(banco!.texto).toContain('R$ 1.450,00 em 20/12/2026, às 14:30')
    expect(banco!.texto).toContain('[nome ou chave de quem recebeu]')
  })
  it('o calendário sai válido e com as duas datas', () => {
    const ics = agenda('2026-12-20', '2026-12-28')
    expect(ics.split('\r\n')[0]).toBe('BEGIN:VCALENDAR')
    expect(ics).toContain('DTSTART;VALUE=DATE:20270104')
    expect(ics).toContain('DTSTART;VALUE=DATE:20270310')
  })
})

describe('revisor para marcas', () => {
  it('a revisão nunca piora a nota dos exemplos', () => {
    for (const e of ENVIADAS) { const r = revisar(e.texto); expect(r.depois.chance).toBeLessThanOrEqual(r.antes.chance) }
  })
  it('recusar tudo devolve o texto original', () => {
    const e = ENVIADAS[0]!.texto
    expect(aplicar(e, revisar(e).trocas, new Set())).toBe(e)
  })
  it('aceitar só uma troca muda só aquele trecho', () => {
    const e = ENVIADAS[0]!.texto
    const t = revisar(e).trocas.find((x) => x.id === 'aviso-final')!
    expect(aplicar(e, [t], new Set([chave(t)]))).toBe('Sua fatura venceu. Evite multas e juros pagando agora: https://pag.example/f82k')
  })
})

describe('lote', () => {
  it('lê aspas, separador e quebra de linha dentro da célula', () => {
    expect(lerLote('mensagem;volume\r\n"Oi; ""você""\nvem?";1.200\r\nTudo bem;3')).toEqual([{ mensagem: 'Oi; "você"\nvem?', volume: 1200 }, { mensagem: 'Tudo bem', volume: 3 }])
    expect(lerLote('volume,texto\n10,"a, b"')).toEqual([{ mensagem: 'a, b', volume: 10 }])
    expect(lerLote('primeira\n\nsegunda')).toHaveLength(2)
  })
  it('pesa pelo volume e não deixa a planilha executar fórmula', () => {
    const r = revisarLote([{ mensagem: ENVIADAS[0]!.texto, volume: 100 }, { mensagem: '=1+1 seu pedido chegou', volume: 5 }])
    expect(resumo(r)).toMatchObject({ envios: 105, enviosAntes: 100, enviosDepois: 0 })
    expect(exportar(r)).toContain(`"'=1+1`)
  })
  it('a linha de comando reprova com saída 1 e aprova com 0', () => {
    const d = mkdtempSync(join(tmpdir(), 'isca-'))
    writeFileSync(join(d, 'ruim.csv'), `mensagem\n"${ENVIADAS[0]!.texto}"`)
    writeFileSync(join(d, 'boa.csv'), 'mensagem\nSeu pedido final 2231 saiu para entrega. Acompanhe no nosso app.')
    expect(spawnSync('node', ['cli/isca.ts', 'lote', join(d, 'ruim.csv')]).status).toBe(1)
    expect(execFileSync('node', ['cli/isca.ts', 'lote', join(d, 'boa.csv')]).toString()).toContain('0 com nota 51')
  })
})

describe('treino', () => {
  it('tem cinco golpes, cinco verdadeiras, três línguas e só endereço reservado', () => {
    expect(RODADA.filter((x) => x.golpe)).toHaveLength(5)
    expect(RODADA).toHaveLength(10)
    for (const x of RODADA) {
      expect(x.en && x.es && x.porque.es).toBeTruthy()
      for (const l of ler(x.texto).links) expect(l.host).toMatch(/\.example$/)
    }
  })
})

describe('treino de quem acessa', () => {
  it('vai e volta pelo link, com acento e emoji', () => {
    const l = [{ id: 'a', golpe: true, texto: 'Ação já! ☕ 100% + grátis/hoje?' }, { id: 'b', golpe: false, texto: 'Oi' }]
    expect(desempacotar(`#/treino?t=${empacotar(l)}`)!.map((x) => [x.golpe, x.texto])).toEqual(l.map((x) => [x.golpe, x.texto]))
  })
  it('link quebrado ou vazio não derruba a página', () => {
    for (const h of ['#/treino', '#/treino?t=abc', '#/treino?t=W10', '#/treino?t=eyJhIjoxfQ', '#/treino?t=____']) expect(desempacotar(h), h).toBeNull()
  })
})

describe('servidor MCP', () => {
  it('oferece quatro ferramentas e responde com as mesmas regras', async () => {
    const [a, b] = InMemoryTransport.createLinkedPair()
    const c = new Client({ name: 'teste', version: '1' })
    await Promise.all([criarServidor().connect(a), c.connect(b)])
    expect((await c.listTools()).tools.map((t) => t.name).sort()).toEqual(['conferir_dominio', 'ler_mensagem', 'plano_de_acao', 'revisar_campanha'])
    const chama = async (name: string, args: Record<string, unknown>) => JSON.parse(((await c.callTool({ name, arguments: args })).content as { text: string }[])[0]!.text)
    expect((await chama('ler_mensagem', { texto: texto('entrega') })).nivel).toBe('golpe')
    expect((await chama('conferir_dominio', { host: 'https://www.correios.com.br/rastreio' })).situacao).toBe('oficial')
    expect((await chama('plano_de_acao', { situacoes: ['pix'], data: '2026-12-28' })).ultimo_dia_para_contestar_o_pix).toBe('2027-03-18')
    expect((await chama('revisar_campanha', { texto: ENVIADAS[0]!.texto })).depois.nivel).toBe('sem-sinal')
    await c.close()
  })
})

describe('evidência publicada', () => {
  const notas = readFileSync('dados/medidas/notas.csv', 'utf8').trim().split('\n').slice(1).map((l) => l.split(','))
  const corte = Math.log(medidas.limiares.confira / (1 - medidas.limiares.confira))
  const conta = (origem: string, golpe: string, col: number) => notas.filter((n) => n[1] === origem && n[2] === golpe && Number(n[col]) >= corte).length
  it('os números do site saem da tabela de notas', () => {
    expect(conta('sms-real', '1', 3)).toBe(medidas.validacao.sms.confira.sim)
    expect(conta('escrita', '0', 3)).toBe(medidas.validacao.dia.confira.sim)
    expect(conta('modelo-de-marca', '0', 3)).toBe(medidas.marcas.antes.confira.sim)
    expect(conta('modelo-de-marca', '0', 6)).toBe(medidas.marcas.depois.confira.sim)
  })
  it('o README repete os números medidos', () => {
    const r = readFileSync('README.md', 'utf8')
    const p = (x: number) => `${(x * 100).toFixed(1).replace('.', ',')}%`
    for (const v of [medidas.validacao.sms.confira.taxa, medidas.validacao.dia.confira.taxa, medidas.marcas.antes.confira.taxa, medidas.telegram.golpes.confira.taxa]) expect(r).toContain(p(v))
  })
  it('todo domínio oficial é aceito e a letra trocada é pega', () => {
    // wa.me é do WhatsApp, mas leva a uma conversa que qualquer pessoa cria. Fica de fora de propósito.
    expect(avaliarEndereco('wa.me').situacao).toBe('desconhecido')
    for (const m of MARCAS) for (const d of m.dominios.filter((x) => x !== 'wa.me')) expect(['oficial', 'restrito'], d).toContain(avaliarEndereco(d).situacao)
    for (const d of ['c0rreios.com', 'nubank.com.br.validar.net', 'itaú-seguro.online', 'xn--nubnk-3ve.com.br']) expect(avaliarEndereco(d).situacao, d).toBe('imita')
  })
})
