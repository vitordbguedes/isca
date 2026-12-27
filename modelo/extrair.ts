/** Passa cada mensagem pelo motor e grava o que o treino precisa. O Python nunca reescreve uma regra. */
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { COMBINACOES, termos } from '../motor/modelo.ts'
import { NADA_PEDE, REGRAS } from '../motor/sinais.ts'
import { sinaisDe } from '../motor/ler.ts'
import { aplicar, revisar } from '../motor/revisar.ts'
import { carregar, PRIVADO } from './corpus.ts'

const partes = (texto: string) => {
  const s = sinaisDe(texto)
  return { sinais: s.ids, combinacoes: s.combinacoes, termos: termos(s.plano.texto) }
}

const saida = {
  regras: [...REGRAS, NADA_PEDE].map((r) => ({ id: r.id, eixo: r.eixo, sentido: r.sentido })),
  combinacoes: COMBINACOES.map((c) => c.id),
  mensagens: carregar().map((m) => {
    const base = { id: m.id, origem: m.origem, golpe: m.golpe, familia: m.familia, fonte: m.fonte, plano: sinaisDe(m.texto).plano.texto, ...partes(m.texto) }
    if (m.origem !== 'modelo-de-marca') return base
    // Duas versões da revisão: só com as trocas, e com as frases de prova. A primeira é a que vale como medida,
    // porque frase de prova qualquer golpista também pode escrever.
    const r = revisar(m.texto)
    return { ...base, trocas: r.trocas.filter((t) => t.inicio !== t.fim).map((t) => t.id), so_trocas: partes(aplicar(m.texto, r.trocas.filter((t) => t.inicio !== t.fim))), com_prova: partes(r.texto) }
  }),
}
writeFileSync(join(PRIVADO, 'extraido.json'), JSON.stringify(saida))
console.log(`${saida.mensagens.length} mensagens, ${saida.regras.length} sinais, ${saida.combinacoes.length} combinações`)
