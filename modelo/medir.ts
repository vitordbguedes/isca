/**
 * Mede a Isca e grava tudo o que o site mostra. Nenhum número do site é digitado à mão.
 *   node modelo/extrair.ts && python3 modelo/treinar.py && node modelo/medir.ts
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { avaliarEndereco } from '../motor/dominios.ts'
import { ler } from '../motor/ler.ts'
import { MARCAS } from '../motor/marcas.ts'
import { PESOS } from '../motor/modelo.ts'
import { carregar, lerCsv, PRIVADO } from './corpus.ts'

const RAIZ = new URL('..', import.meta.url).pathname
const EXTERNO = process.env['ISCA_EXTERNO'] ?? '/root/ext'
type Nota = { id: string; origem: string; fonte: string; familia: string; golpe: boolean; juntos: number; so_regras: number; so_texto: number; so_trocas: number; com_prova: number }
const { notas, limiares, semente } = JSON.parse(readFileSync(join(PRIVADO, 'notas.json'), 'utf8')) as { notas: Nota[]; limiares: { confira: number; golpe: number }; semente: number }
const logito = (p: number) => Math.log(p / (1 - p))
const sig = (z: number) => 1 / (1 + Math.exp(-z))
const corte = { confira: logito(limiares.confira), golpe: logito(limiares.golpe) }

/** Gerador com semente: rodar de novo dá o mesmo intervalo. */
let estado = semente
const acaso = () => { estado = (estado + 0x6d2b79f5) | 0; let t = Math.imul(estado ^ (estado >>> 15), 1 | estado); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }

/** Intervalo de 95% sorteando famílias inteiras, porque mensagens da mesma família não são independentes. */
function taxa(itens: { familia: string; sim: boolean }[]) {
  const grupos = new Map<string, boolean[]>()
  for (const x of itens) grupos.set(x.familia, [...(grupos.get(x.familia) ?? []), x.sim])
  const g = [...grupos.values()]
  const r: number[] = []
  for (let k = 0; k < 2000; k++) {
    let s = 0
    let n = 0
    for (let i = 0; i < g.length; i++) for (const v of g[Math.floor(acaso() * g.length)] as boolean[]) { s += +v; n++ }
    r.push(s / n)
  }
  r.sort((a, b) => a - b)
  const sim = itens.filter((x) => x.sim).length
  const c = (v: number) => Math.round(v * 1000) / 1000
  return { n: itens.length, familias: g.length, sim, taxa: c(sim / itens.length), de: c(r[50] as number), ate: c(r[1949] as number) }
}
function auc(pos: number[], neg: number[]): number {
  let s = 0
  for (const p of pos) for (const n of neg) s += p > n ? 1 : p === n ? 0.5 : 0
  return Math.round((s / pos.length / neg.length) * 1000) / 1000
}
const de = (origem: string, golpe: boolean) => notas.filter((n) => n.origem === origem && n.golpe === golpe)
const faixa = (l: Nota[], v: 'juntos' | 'so_regras' | 'so_texto' | 'so_trocas' | 'com_prova', c: number) => taxa(l.map((n) => ({ familia: n.familia, sim: n[v] >= c })))

const grupos = { sms: de('sms-real', true), recentes: de('golpe-2026', true), escritos: de('escrita', true), dia: de('escrita', false), marcas: de('modelo-de-marca', false) }
const porVersao = (v: 'juntos' | 'so_regras' | 'so_texto') => Object.fromEntries(Object.entries(grupos).map(([k, l]) => [k, { confira: faixa(l, v, corte.confira), golpe: faixa(l, v, corte.golpe) }]))
/** Mesma conta para as três versões: quanto cada uma acerta aceitando 7% de alarme falso no dia a dia. */
const comparacao = (['juntos', 'so_regras', 'so_texto'] as const).map((v) => {
  const leg = grupos.dia.map((n) => n[v]).sort((a, b) => b - a)
  const c = leg[Math.floor(leg.length * 0.07)] as number
  const acerto = (l: Nota[]) => Math.round((l.filter((n) => n[v] > c).length / l.length) * 1000) / 1000
  const golpes = [...grupos.sms, ...grupos.recentes, ...grupos.escritos].map((n) => n[v])
  return { versao: v, sms: acerto(grupos.sms), recentes: acerto(grupos.recentes), marcas: acerto(grupos.marcas), auc: auc(golpes, [...grupos.dia, ...grupos.marcas].map((n) => n[v])) }
})
const hist = (l: number[]) => { const h = Array.from({ length: 20 }, () => 0); for (const z of l) { const i = Math.min(19, Math.max(0, Math.floor(sig(z) * 20))); h[i] = (h[i] as number) + 1 } return h }

const corpus = carregar()
const categoria = new Map<string, string>()
const pasta = join(PRIVADO, 'marcas')
for (const f of new Set(grupos.marcas.map((n) => n.fonte))) readFileSync(join(pasta, `${f}.txt`), 'utf8').split('\n').filter((l) => l.trim()).forEach((l, i) => categoria.set(`${f}-${i + 1}`, l.split('|')[0] as string))
const cats = [...new Set(categoria.values())].map((c) => { const l = grupos.marcas.filter((n) => categoria.get(n.id) === c); return { categoria: c, n: l.length, antes: l.filter((n) => n.juntos >= corte.confira).length, depois: l.filter((n) => n.so_trocas >= corte.confira).length } }).sort((a, b) => b.antes / b.n - a.antes / a.n)

// Fora do domínio: Telegram com rótulo humano e grupos públicos de WhatsApp. Nenhum entrou no treino.
const tg = join(EXTERNO, 'WebMeireSantos_dataset-golpes-telegram-tcc/dataset_completo.csv')
let telegram = null
if (existsSync(tg)) {
  const humano = lerCsv(readFileSync(tg, 'utf8')).filter((x) => /human|manual/i.test(x['origem'] ?? ''))
  const l = humano.map((x) => ({ golpe: /golpe|scam|fraude|1/i.test(x['rotulo'] ?? '') && !/nao|não|legit/i.test(x['rotulo'] ?? ''), r: ler(x['texto'] ?? '') }))
  const t = (g: boolean, f: (n: string) => boolean) => taxa(l.filter((x) => x.golpe === g).map((x, i) => ({ familia: String(i), sim: f(x.r.nivel) })))
  telegram = { golpes: { confira: t(true, (n) => n !== 'sem-sinal'), golpe: t(true, (n) => n === 'golpe') }, legitimas: { confira: t(false, (n) => n !== 'sem-sinal'), golpe: t(false, (n) => n === 'golpe') }, auc: auc(l.filter((x) => x.golpe).map((x) => x.r.conta.total), l.filter((x) => !x.golpe).map((x) => x.r.conta.total)) }
}
const zap = []
for (const [ano, f, col] of [['2018', 'data/2018/fakeWhatsApp.BR_2018_content_only.csv', ''], ['2020', 'data/wpp_2020.csv', '']] as const) {
  const c = join(EXTERNO, 'fakewhats', f)
  if (!existsSync(c)) continue
  const linhas = lerCsv(readFileSync(c, 'utf8'))
  const k = col || (Object.keys(linhas[0] ?? {}).find((x) => /content|text/i.test(x)) as string)
  const textos = [...new Set(linhas.map((x) => (x[k] ?? '').trim()))].filter((t) => t.length >= 15 && t.length <= 700)
  const passo = Math.max(1, Math.floor(textos.length / 2500))
  const am = textos.filter((_, i) => i % passo === 0).map((t) => ({ t, r: ler(t) })).filter((x) => x.r.legivel)
  zap.push({ ano, confira: taxa(am.map((x, i) => ({ familia: String(i), sim: x.r.nivel !== 'sem-sinal' }))), golpe: taxa(am.map((x, i) => ({ familia: String(i), sim: x.r.nivel === 'golpe' }))) })
  writeFileSync(join(PRIVADO, `zap-${ano}.txt`), am.filter((x) => x.r.nivel === 'golpe').map((x) => `${x.r.chance.toFixed(2)}|${x.r.achados.map((a) => a.id).join(' ')}|${x.t.replace(/\s+/g, ' ').slice(0, 220)}`).join('\n'))
}

// Endereços: falsos gerados por técnica conhecida, e os .br mais acessados para contar alarme falso.
const TECNICAS: Record<string, (k: string, d: string) => string> = {
  'nome da marca com outra palavra': (k) => `${k}-atendimento.com`, 'marca antes de outro dono': (_, d) => `${d}.validar-acesso.net`, 'outra terminação': (k) => `${k}.online`,
  'letra por número': (k) => `${k.replace(/o/, '0').replace(/i/, '1').replace(/e(?=[^e]*$)/, '3')}.com`, 'letra dobrada': (k) => `${k.slice(0, 3)}${k[2]}${k.slice(3)}.com.br`, 'letra faltando': (k) => `${k.slice(0, -2)}${k.slice(-1)}.com.br`,
  'letra de outro alfabeto': (k) => `${k.replace(/a/, 'а').replace(/o/, 'о').replace(/e/, 'е')}.com.br`, 'página gratuita com a marca': (k) => `${k}.web.app`,
}
const comChave = MARCAS.filter((x) => x.chaves[0] && x.setor !== 'governo')
const falsos = Object.entries(TECNICAS).map(([tecnica, f]) => {
  const l = comChave.map((x) => ({ x, h: f(x.chaves[0] as string, x.dominios[0] as string) })).filter(({ x, h }) => !x.dominios.includes(h))
  const pegos = l.filter(({ h }) => ['imita'].includes(avaliarEndereco(h).situacao))
  return { tecnica, n: l.length, pegos: pegos.length, escaparam: l.filter((a) => !pegos.includes(a)).slice(0, 4).map((a) => a.h) }
})
let populares = null
const umb = join(EXTERNO, 'dominios/umb/top-1m.csv')
if (existsSync(umb)) {
  const l = readFileSync(umb, 'utf8').split('\n').map((x) => (x.trim().split(',')[1] ?? '')).filter((x) => x.endsWith('.br'))
  const acusados = l.filter((h) => avaliarEndereco(h).situacao === 'imita')
  populares = { n: l.length, acusados: acusados.length }
  writeFileSync(join(PRIVADO, 'populares-acusados.txt'), acusados.join('\n'))
  const todos = new Set(readFileSync(umb, 'utf8').split('\n').map((x) => x.trim().split(',')[1]))
  console.log('sem presença na lista popular:', MARCAS.flatMap((x) => x.dominios).filter((d) => !d.endsWith('.br') && !todos.has(d) && !todos.has(`www.${d}`)).join(' ') || 'nenhum')
}

const tempos: number[] = []
for (let k = 0; k < 5; k++) for (const x of corpus) { const t = performance.now(); ler(x.texto); if (k) tempos.push(performance.now() - t) }
tempos.sort((a, b) => a - b)
const q = (p: number) => Math.round((tempos[Math.floor(tempos.length * p)] as number) * 100) / 100

const evidencia = {
  gerado: new Date().toISOString().slice(0, 10), versao: PESOS.versao, limiares,
  corpus: { mensagens: notas.length, familias: new Set(notas.map((n) => n.familia)).size, sinais: Object.keys(PESOS.sinais).length, combinacoes: Object.keys(PESOS.combinacoes).length, palavras: Object.keys(PESOS.texto.palavras).length, sms: grupos.sms.length, recentes: grupos.recentes.length, escritos: grupos.escritos.length, dia: grupos.dia.length, marcas: grupos.marcas.length, fontes_marcas: new Set(grupos.marcas.map((n) => n.fonte)).size },
  validacao: porVersao('juntos'), comparacao,
  marcas: { antes: { confira: faixa(grupos.marcas, 'juntos', corte.confira), golpe: faixa(grupos.marcas, 'juntos', corte.golpe) }, depois: { confira: faixa(grupos.marcas, 'so_trocas', corte.confira), golpe: faixa(grupos.marcas, 'so_trocas', corte.golpe) }, com_prova: { confira: faixa(grupos.marcas, 'com_prova', corte.confira) }, por_assunto: cats },
  curvas: { golpes: hist(grupos.sms.map((n) => n.juntos)), marcas: hist(grupos.marcas.map((n) => n.juntos)), revisadas: hist(grupos.marcas.map((n) => n.so_trocas)), auc_antes: auc(grupos.sms.map((n) => n.juntos), grupos.marcas.map((n) => n.juntos)), auc_depois: auc(grupos.sms.map((n) => n.juntos), grupos.marcas.map((n) => n.so_trocas)) },
  pesos: Object.entries(PESOS.sinais).sort((a, b) => b[1] - a[1]), combinacoes: Object.entries(PESOS.combinacoes).sort((a, b) => b[1] - a[1]), base: PESOS.intercepto, peso_texto: PESOS.texto.peso,
  telegram, whatsapp: zap, enderecos: { marcas: MARCAS.length, dominios: new Set(MARCAS.flatMap((x) => x.dominios)).size, falsos, populares },
  tempo_ms: { p50: q(0.5), p95: q(0.95), n: tempos.length },
}
mkdirSync(join(RAIZ, 'dados/medidas'), { recursive: true })
writeFileSync(join(RAIZ, 'dados/medidas/evidencia.json'), JSON.stringify(evidencia, null, 1) + '\n')
// O nome da plataforma não entra na tabela pública: o achado é sobre o texto pronto, não sobre quem publicou.
const fontes = [...new Set(grupos.marcas.map((n) => n.fonte))].sort()
const idPublico = (n: Nota) => (n.origem === 'modelo-de-marca' ? `fonte${fontes.indexOf(n.fonte) + 1}-${n.id.split('-').at(-1)}` : n.id)
writeFileSync(join(RAIZ, 'dados/medidas/notas.csv'), 'id,origem,golpe,juntos,so_regras,so_texto,revisada\n' + notas.map((n) => [idPublico(n), n.origem, +n.golpe, n.juntos, n.so_regras, n.so_texto, n.origem === 'modelo-de-marca' ? n.so_trocas : ''].join(',')).join('\n') + '\n')
const { validacao, marcas, curvas, telegram: tel, whatsapp, enderecos, tempo_ms } = evidencia
console.log(JSON.stringify({ comparacao, marcas: { antes: marcas.antes, depois: marcas.depois, prova: marcas.com_prova }, cats, auc: [curvas.auc_antes, curvas.auc_depois], tel, whatsapp, falsos: enderecos.falsos.map((f) => [f.tecnica, f.pegos, f.n, f.escaparam.join(' ')]), populares, tempo_ms, sms: validacao['sms'], dia: validacao['dia'] }))
