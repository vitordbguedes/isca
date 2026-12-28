import { describe, expect, it } from 'vitest'
import { avaliarEndereco } from '../motor/dominios.ts'
import { ler } from '../motor/ler.ts'
import { revisar } from '../motor/revisar.ts'
import { REGRAS } from '../motor/sinais.ts'
import { pareceportugues, aplanar } from '../motor/texto.ts'
import { RECEBIDAS, ENVIADAS } from '../site/src/exemplos.ts'

describe('língua da interface', () => {
  it('cada sinal tem português, inglês e espanhol', () => {
    for (const r of REGRAS) {
      expect(r.nome.pt.length).toBeGreaterThan(0)
      expect(r.nome.en.length).toBeGreaterThan(0)
      expect(r.nome.es.length).toBeGreaterThan(0)
      expect(r.porque.es.length).toBeGreaterThan(0)
    }
  })
})

describe('leitura', () => {
  it('marca a encomenda retida como golpe', () => {
    const r = ler((RECEBIDAS[0] as (typeof RECEBIDAS)[number]).texto)
    expect(r.nivel).toBe('golpe')
    expect(r.golpe?.id).toBe('entrega')
    expect(r.legivel).toBe(true)
  })

  it('não trata o recado de casa como golpe', () => {
    const r = ler('Mãe, chego umas 19h. Quer que eu leve pão? Te devolvi o dinheiro da passagem, obrigado!')
    expect(r.nivel).toBe('sem-sinal')
  })

  it('trava quando a mensagem pede o código', () => {
    const r = ler('Me passa o código que chegou no seu celular agora.')
    expect(r.nivel).toBe('golpe')
    expect(r.trava?.pt).toMatch(/código/)
    expect(r.trava?.es.length).toBeGreaterThan(0)
  })

  it('reconhece português e recusa texto curto demais', () => {
    expect(pareceportugues(aplanar('sua conta foi bloqueada hoje clique aqui').texto)).toBe(true)
    expect(pareceportugues(aplanar('hello').texto)).toBe(false)
  })
})

describe('endereço', () => {
  it('reconhece o domínio oficial dos Correios', () => {
    const a = avaliarEndereco('www.correios.com.br')
    expect(a.situacao).toBe('oficial')
    expect(a.motivo.es).toMatch(/Correios/)
  })

  it('marca endereço que imita a marca', () => {
    const a = avaliarEndereco('correios-taxas.example')
    expect(['imita', 'desconhecido', 'outra-marca']).toContain(a.situacao)
  })
})

describe('revisão de envio', () => {
  it('tira o link e a pressa da fatura de exemplo', () => {
    const r = revisar((ENVIADAS[0] as (typeof ENVIADAS)[number]).texto)
    expect(r.trocas.length).toBeGreaterThan(0)
    expect(r.texto).not.toMatch(/https:\/\/pag\.example/)
    expect(r.depois.nivel === 'golpe').toBe(false)
  })
})
