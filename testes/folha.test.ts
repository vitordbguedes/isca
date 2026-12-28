import { describe, expect, it } from 'vitest'
import { ler, pesoDesenho } from '../motor/ler.ts'
import { escondido, folhaPara } from '../site/src/desenho.ts'
import { RECEBIDAS } from '../site/src/exemplos.ts'
import { alturaDe, montarFolha, quebrar } from '../site/src/folha.ts'

const entrega = (RECEBIDAS.find((e) => e.id === 'entrega') as (typeof RECEBIDAS)[number]).texto

describe('maquete', () => {
  it('quebra por palavra sem passar da largura', () => {
    for (const colunas of [23, 31, 40]) {
      const linhas = quebrar(entrega, colunas)
      for (const l of linhas) expect(l.fim - l.inicio).toBeLessThanOrEqual(colunas)
      expect(linhas.map((l) => entrega.slice(l.inicio, l.fim)).join(' ')).toBe(entrega)
    }
  })

  it('cada bloco é o trecho que o detector marcou, na altura do peso dele', () => {
    const r = ler(entrega)
    const f = montarFolha(entrega, r.achados, 31)
    const contra = r.achados.filter((a) => a.sentido === 'contra' && a.trechos.length)
    for (const b of f.blocos) {
      expect(f.linhas[b.linha]!.slice(b.col, b.col + b.n)).toBe(b.texto)
      for (const c of b.camadas) expect(c.altura).toBe(pesoDesenho(contra.find((a) => a.id === c.id)!))
    }
    expect(new Set(f.rotulos.flatMap((x) => x.ids))).toEqual(new Set(contra.map((a) => a.id)))
    const link = f.blocos.find((b) => b.texto === 'correios-taxas.example')!
    expect(link.camadas.map((c) => c.id).sort()).toEqual(['abrir-link', 'imita-marca'])
    expect(alturaDe(link)).toBe(f.maior)
  })

  it('escolhe a largura da folha que não esconde um bloco atrás de outro nem corta palavra', () => {
    const r = ler(entrega)
    for (const largura of [1200, 500, 300]) {
      const f = folhaPara(entrega, r.achados, largura)
      expect(f.linhas.join(' ')).toBe(entrega)
      expect(escondido(f)).toBeLessThan(0.5)
    }
  })
})
