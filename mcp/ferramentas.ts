import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import { avaliarEndereco } from '../motor/dominios.ts'
import { ler } from '../motor/ler.ts'
import { pedidoNu } from '../motor/nu.ts'
import { CONFERIDO_EM, limiteMed, plano, SITUACOES, textos, type Situacao } from '../motor/plano.ts'
import { revisar } from '../motor/revisar.ts'

const json = (x: unknown) => ({ content: [{ type: 'text' as const, text: JSON.stringify(x, null, 2) }] })
const texto = z.string().min(1).max(4000)

/** As mesmas regras do site, para um assistente usar. Só leitura: nenhuma ferramenta abre link nem envia nada. */
export function criarServidor(): McpServer {
  const s = new McpServer({ name: 'isca', version: '1.2.0' })
  const annotations = { readOnlyHint: true, openWorldHint: false }

  s.registerTool('ler_mensagem', { description: 'Lê uma mensagem recebida, em português do Brasil. Devolve nível, nota, sinais e o que ela pede sem a pressão. "sem-sinal" não garante que a mensagem é verdadeira.', inputSchema: { texto }, annotations }, async (a) => {
    const r = ler(a.texto)
    return json({ nivel: r.nivel, nota: Math.round(r.chance * 100), roteiro: r.golpe && { nome: r.golpe.nome.pt, como: r.golpe.como.pt, confira: r.golpe.confira.pt }, trava: r.trava?.pt ?? null, pede: pedidoNu(r).pedidos.map((p) => p.pt), sinais: r.achados.map((x) => ({ eixo: x.eixo, sentido: x.sentido, nome: x.nome.pt, porque: x.porque.pt })), enderecos: r.links.map((l) => ({ host: l.host, situacao: l.situacao, motivo: l.motivo.pt })), legivel: r.legivel })
  })
  s.registerTool('revisar_campanha', { description: 'Revisa a mensagem de uma marca antes do envio e devolve o texto sem o que o golpe também usa.', inputSchema: { texto }, annotations }, async (a) => {
    const r = revisar(a.texto)
    return json({ antes: { nivel: r.antes.nivel, nota: Math.round(r.antes.chance * 100) }, depois: { nivel: r.depois.nivel, nota: Math.round(r.depois.chance * 100) }, texto: r.texto, trocas: r.trocas.map((t) => ({ de: t.antes, para: t.depois, porque: t.porque.pt })) })
  })
  s.registerTool('conferir_dominio', { description: 'Diz de quem é um endereço, comparando com domínios oficiais. Não abre a página.', inputSchema: { host: z.string().min(3).max(253) }, annotations }, async ({ host }) => {
    const r = avaliarEndereco(host.replace(/^https?:\/\//i, '').split(/[/?#]/)[0] ?? '')
    return json({ host: r.host, situacao: r.situacao, marca: r.marca?.nome ?? null, motivo: r.motivo.pt })
  })
  s.registerTool('plano_de_acao', { description: 'Passos para quem já caiu em um golpe no Brasil, em ordem, com fonte oficial e textos prontos.', inputSchema: { situacoes: z.array(z.enum(SITUACOES.map((x) => x.id) as [Situacao, ...Situacao[]])).min(1), data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional() }, annotations }, async ({ situacoes, data }) =>
    json({ conferido_em: CONFERIDO_EM, ultimo_dia_para_contestar_o_pix: situacoes.includes('pix') && data ? limiteMed(data) : null, passos: plano(situacoes).map((p) => ({ quando: p.quando, faca: p.faca.pt, detalhe: p.detalhe.pt, fonte: p.fonte?.url ?? null })), textos: textos(situacoes, data ? { data } : {}).map((t) => ({ para: t.nome.pt, texto: t.texto })) }))
  return s
}
