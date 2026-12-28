#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { z } from 'zod'
import { ler } from '../motor/ler.ts'
import { revisar } from '../motor/revisar.ts'

const servidor = new McpServer({ name: 'isca', version: '1.0.0' })

servidor.registerTool('ler', {
  description: 'Lê uma mensagem em português do Brasil e devolve o nível, os sinais e o que conferir.',
  inputSchema: { texto: z.string().min(1).max(4000) },
}, async ({ texto }) => {
  const r = ler(texto)
  return {
    content: [{
      type: 'text',
      text: JSON.stringify({
        nivel: r.nivel,
        chance: r.chance,
        golpe: r.golpe ? { id: r.golpe.id, nome: r.golpe.nome.pt, confira: r.golpe.confira.pt } : null,
        trava: r.trava?.pt ?? null,
        achados: r.achados.map((a) => ({ id: a.id, eixo: a.eixo, nome: a.nome.pt })),
        links: r.links.map((l) => ({ host: l.host, situacao: l.situacao, motivo: l.motivo.pt })),
        legivel: r.legivel,
      }, null, 2),
    }],
  }
})

servidor.registerTool('revisar', {
  description: 'Revisa uma mensagem de marca em português do Brasil antes do envio.',
  inputSchema: { texto: z.string().min(1).max(4000) },
}, async ({ texto }) => {
  const r = revisar(texto)
  return {
    content: [{
      type: 'text',
      text: JSON.stringify({
        antes: r.antes.nivel,
        depois: r.depois.nivel,
        texto: r.texto,
        trocas: r.trocas.map((t) => ({ id: t.id, antes: t.antes, depois: t.depois, porque: t.porque.pt })),
      }, null, 2),
    }],
  }
})

await servidor.connect(new StdioServerTransport())
