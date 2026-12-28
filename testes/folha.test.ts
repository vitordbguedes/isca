import { describe, expect, it } from 'vitest'
import { ler, pesoDesenho } from '../motor/ler.ts'
import { RECEBIDAS } from '../site/src/exemplos.ts'
import { montarFolha, quebrar } from '../site/src/folha.ts'

const entrega = RECEBIDAS.find((e) => e.id === 'entrega')!

describe('folha da cena', () => {
  it('quebra por palavra sem passar da largura', () => {
    for (const { inicio, fim } of quebrar(entrega.texto, 27)) expect(fim - inicio).toBeLessThanOrEqual(27)
  })
  it('cada bloco é o trecho marcado, na altura do peso', () => {
    const l = ler(entrega.texto)
    const f = montarFolha(entrega.texto, l.achados, 27)
    expect(f.blocos.length).toBeGreaterThan(3)
    for (const b of f.blocos) {
      expect(f.linhas[b.linha]!.slice(b.col, b.col + b.n)).toBe(b.texto)
      for (const c of b.camadas) expect(c.altura).toBe(pesoDesenho(l.achados.find((a) => a.id === c.id)!))
    }
  })
})
