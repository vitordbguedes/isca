#!/usr/bin/env node
import { readFileSync } from 'node:fs'
import { ler } from '../motor/ler.ts'
import { lerLote, reprovadas, resumo, revisarLote } from '../motor/lote.ts'
import { pedidoNu } from '../motor/nu.ts'
import { revisar } from '../motor/revisar.ts'

const USO = `Uso:
  node cli/isca.ts "mensagem"                          lê uma mensagem recebida
  node cli/isca.ts revisar "mensagem da marca"         sugere as trocas
  node cli/isca.ts lote mensagens.csv [--limite 51]    reprova (saída 1) se alguma nota passar do limite`

const args = process.argv.slice(2)
const modo = args[0] === 'revisar' || args[0] === 'lote' ? args.shift() : 'ler'

if (modo === 'lote') {
  const i = args.indexOf('--limite')
  const limite = i < 0 ? 51 : Number(args.splice(i, 2)[1])
  if (!args[0] || !Number.isFinite(limite)) sair(USO)
  const linhas = lerLote(readFileSync(args[0] as string, 'utf8'))
  if (!linhas.length) sair('Nenhuma mensagem no arquivo.')
  const r = resumo(revisarLote(linhas))
  const ruins = reprovadas(linhas, limite)
  for (const x of ruins) console.log(`${String(x.nota).padStart(3)}  ${x.mensagem}\n     sugestão: ${revisar(x.mensagem).texto}`)
  console.log(`${r.mensagens} mensagens, ${ruins.length} com nota ${limite} ou mais. Geram alerta: ${r.alertaAntes}; depois das trocas: ${r.alertaDepois}.`)
  process.exitCode = ruins.length ? 1 : 0
} else {
  const texto = (args.join(' ') || (await entrada())).trim()
  if (!texto) sair(USO)
  if (modo === 'revisar') {
    const r = revisar(texto)
    console.log(`antes: ${r.antes.nivel} (${Math.round(r.antes.chance * 100)})`)
    for (const t of r.trocas) console.log(`- ${t.antes || '(acrescenta)'} -> ${t.depois || '(tira)'} | ${t.porque.pt}`)
    console.log(`depois: ${r.depois.nivel} (${Math.round(r.depois.chance * 100)})\n${r.texto}`)
  } else {
    const r = ler(texto)
    console.log(`${r.nivel}\nnota: ${Math.round(r.chance * 100)}`)
    if (r.golpe) console.log(`roteiro: ${r.golpe.nome.pt}`)
    if (r.trava) console.log(`trava: ${r.trava.pt}`)
    for (const a of r.achados) console.log(`- ${a.eixo}: ${a.nome.pt}`)
    if (r.nivel !== 'sem-sinal') console.log(`sem a pressão: ${pedidoNu(r).pedidos.map((p) => p.pt).join(' ') || 'não sobra pedido'}`)
  }
}

function sair(m: string): never {
  console.error(m)
  process.exit(2)
}
async function entrada(): Promise<string> {
  if (process.stdin.isTTY) return ''
  const partes: Buffer[] = []
  for await (const p of process.stdin) partes.push(p as Buffer)
  return Buffer.concat(partes).toString('utf8')
}
