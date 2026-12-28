#!/usr/bin/env node
import { ler } from '../motor/ler.ts'
import { revisar } from '../motor/revisar.ts'

const args = process.argv.slice(2)
const modo = args[0] === 'revisar' ? 'revisar' : 'ler'
const partes = modo === 'revisar' ? args.slice(1) : args
const texto = (partes.join(' ') || (await lerStdin())).trim()

if (!texto) {
  console.error('Uso: node cli/isca.ts "mensagem"\n     node cli/isca.ts revisar "mensagem da marca"')
  process.exit(1)
}

if (modo === 'revisar') {
  const r = revisar(texto)
  console.log(`antes: ${r.antes.nivel}`)
  for (const t of r.trocas) console.log(`- ${t.antes || '(acrescenta)'} -> ${t.depois || '(tira)'} | ${t.porque.pt}`)
  console.log(`depois: ${r.depois.nivel}`)
  console.log(r.texto)
} else {
  const r = ler(texto)
  console.log(r.nivel)
  console.log(`nota: ${Math.round(r.chance * 100)}`)
  if (r.golpe) console.log(`roteiro: ${r.golpe.nome.pt}`)
  if (r.trava) console.log(`trava: ${r.trava.pt}`)
  for (const a of r.achados) console.log(`- ${a.eixo}: ${a.nome.pt}`)
}

async function lerStdin(): Promise<string> {
  if (process.stdin.isTTY) return ''
  const partes: Buffer[] = []
  for await (const p of process.stdin) partes.push(p as Buffer)
  return Buffer.concat(partes).toString('utf8')
}
