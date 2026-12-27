import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

export type Mensagem = {
  id: string
  /** De onde veio. A avaliação é aberta por origem, para um número bom não esconder um ruim. */
  origem: 'sms-real' | 'golpe-2026' | 'escrita' | 'modelo-de-marca'
  golpe: boolean
  /** Família de texto: a validação cruzada nunca separa uma família entre treino e teste. */
  familia: string
  fonte: string
  texto: string
}

const RAIZ = new URL('..', import.meta.url).pathname

/** CSV com aspas, o bastante para os arquivos deste projeto. */
export function lerCsv(conteudo: string): Record<string, string>[] {
  const linhas: string[][] = [[]]
  let campo = ''
  let aspas = false
  for (let i = 0; i < conteudo.length; i++) {
    const c = conteudo[i] as string
    if (aspas) {
      if (c === '"' && conteudo[i + 1] === '"') { campo += '"'; i++ } else if (c === '"') aspas = false
      else campo += c
    } else if (c === '"') aspas = true
    else if (c === ',') { (linhas.at(-1) as string[]).push(campo); campo = '' } else if (c === '\n') { (linhas.at(-1) as string[]).push(campo); campo = ''; linhas.push([]) } else if (c !== '\r') campo += c
  }
  if (campo || (linhas.at(-1) as string[]).length) (linhas.at(-1) as string[]).push(campo)
  const [cab, ...resto] = linhas.filter((l) => l.length > 1)
  return resto.map((l) => Object.fromEntries((cab as string[]).map((k, i) => [k, l[i] ?? ''])))
}

const linhasDe = (arquivo: string): string[][] => readFileSync(arquivo, 'utf8').split('\n').filter((l) => l.trim() && !l.startsWith('#')).map((l) => l.split('|'))

/** Pasta fora do repositório com o que não republico: modelos de plataformas e golpes-texto. */
export const PRIVADO = process.env['ISCA_CORPUS'] ?? '/root/corpus'

export function carregar(): Mensagem[] {
  const r: Mensagem[] = []
  for (const x of lerCsv(readFileSync(join(RAIZ, 'dados/externos/imc25-pt.csv'), 'utf8'))) {
    r.push({ id: x['id'] as string, origem: 'sms-real', golpe: x['rotulo'] === 'golpe', familia: '', fonte: 'imc25', texto: x['texto'] as string })
  }
  linhasDe(join(RAIZ, 'dados/proprios/golpes.txt')).forEach(([f, , ...t], i) => r.push({ id: `g-${i}`, origem: 'escrita', golpe: true, familia: `g-${f}`, fonte: 'proprias', texto: t.join('|') }))
  linhasDe(join(RAIZ, 'dados/proprios/legitimas.txt')).forEach(([f, , ...t], i) => r.push({ id: `l-${i}`, origem: 'escrita', golpe: false, familia: `l-${f}`, fonte: 'proprias', texto: t.join('|') }))
  const marcas = join(PRIVADO, 'marcas')
  if (existsSync(marcas)) {
    for (const f of readdirSync(marcas).filter((x) => x.endsWith('.txt')).sort()) {
      linhasDe(join(marcas, f)).forEach(([, ...t], i) => r.push({ id: `${f.replace('.txt', '')}-${i + 1}`, origem: 'modelo-de-marca', golpe: false, familia: `m-${f}`, fonte: f.replace('.txt', ''), texto: t.join('|') }))
    }
  }
  const gt = join(PRIVADO, 'golpes-texto.csv')
  if (existsSync(gt)) for (const x of lerCsv(readFileSync(gt, 'utf8'))) r.push({ id: `gt-${x['id']}`, origem: 'golpe-2026', golpe: true, familia: `t-${x['tipo_golpe']}`, fonte: 'golpes-texto', texto: x['texto'] as string })
  return r
}
