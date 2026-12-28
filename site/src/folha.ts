import { pesoDesenho } from '../../motor/ler.ts'
import type { Achado, Eixo } from '../../motor/tipos.ts'
import { pedacos } from './Anotada.tsx'

/** Um sinal empilhado no bloco. `altura` é o peso do desenho, em log-chance. */
export type Camada = { id: string; eixo: Eixo; altura: number }

/** Trecho marcado numa linha da folha. `col` e `n` contam caracteres de largura fixa. */
export type Bloco = { linha: number; col: number; n: number; texto: string; camadas: Camada[] }

/** Nome que sobe com o bloco. Cada sinal ganha um só, no primeiro trecho em que aparece. */
export type Rotulo = { bloco: number; ids: string[] }

export type Folha = { colunas: number; linhas: string[]; blocos: Bloco[]; rotulos: Rotulo[]; maior: number }

const ORDEM: Eixo[] = ['pressao', 'pedido', 'prova']

/** Quebra por palavra em linhas de até `colunas` caracteres. Palavra maior que a linha é cortada. */
export function quebrar(texto: string, colunas: number): { inicio: number; fim: number }[] {
  const linhas: { inicio: number; fim: number }[] = []
  let i = 0
  while (i < texto.length) {
    while (texto[i] === ' ' || texto[i] === '\n') i++
    if (i >= texto.length) break
    let fim = Math.min(texto.length, i + colunas)
    const nova = texto.indexOf('\n', i)
    if (nova !== -1 && nova < fim) fim = nova
    else if (fim < texto.length && texto[fim] !== ' ') {
      const espaco = texto.lastIndexOf(' ', fim)
      if (espaco > i) fim = espaco
    }
    let f = fim
    while (f > i && texto[f - 1] === ' ') f--
    linhas.push({ inicio: i, fim: f })
    i = fim
  }
  return linhas
}

/** A mensagem posta na folha: o texto corrido e, por cima, um bloco por trecho que pesa contra. */
export function montarFolha(texto: string, achados: Achado[], colunas: number): Folha {
  const contra = achados.filter((a) => a.sentido === 'contra' && a.trechos.length)
  const porId = new Map(contra.map((a) => [a.id, a]))
  const faixas = quebrar(texto, colunas)
  const blocos: Bloco[] = []
  for (const p of pedacos(texto, contra)) {
    if (!p.ids.length) continue
    const camadas = p.ids
      .map((id) => porId.get(id) as Achado)
      .sort((x, y) => ORDEM.indexOf(x.eixo) - ORDEM.indexOf(y.eixo))
      .map((a) => ({ id: a.id, eixo: a.eixo, altura: pesoDesenho(a) }))
    faixas.forEach((f, linha) => {
      let inicio = Math.max(p.inicio, f.inicio)
      let fim = Math.min(p.fim, f.fim)
      while (inicio < fim && texto[inicio] === ' ') inicio++
      while (fim > inicio && texto[fim - 1] === ' ') fim--
      if (fim <= inicio) return
      const anterior = blocos.at(-1)
      // Pedaços vizinhos com os mesmos sinais formam um bloco só.
      if (anterior && anterior.linha === linha && anterior.col + anterior.n === inicio - f.inicio && mesmas(anterior.camadas, camadas)) {
        anterior.n += fim - inicio
        anterior.texto += texto.slice(inicio, fim)
        return
      }
      blocos.push({ linha, col: inicio - f.inicio, n: fim - inicio, texto: texto.slice(inicio, fim), camadas })
    })
  }
  const vistos = new Set<string>()
  const rotulos: Rotulo[] = []
  blocos.forEach((b, i) => {
    const novos = b.camadas.map((c) => c.id).filter((id) => !vistos.has(id))
    if (!novos.length) return
    novos.forEach((id) => vistos.add(id))
    rotulos.push({ bloco: i, ids: novos })
  })
  const maior = Math.max(0, ...blocos.map((b) => alturaDe(b)))
  return { colunas, linhas: faixas.map((f) => texto.slice(f.inicio, f.fim)), blocos, rotulos, maior }
}

export const alturaDe = (b: Bloco): number => b.camadas.reduce((s, c) => s + c.altura, 0)

const mesmas = (a: Camada[], b: Camada[]) => a.length === b.length && a.every((c, i) => c.id === b[i]?.id)
