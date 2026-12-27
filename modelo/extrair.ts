/** Passa cada mensagem pelo motor e grava o que o treino precisa. O Python nunca reescreve uma regra. */
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { COMBINACOES, termos } from '../motor/modelo.ts'
import { NADA_PEDE, REGRAS } from '../motor/sinais.ts'
import { sinaisDe } from '../motor/ler.ts'
import { carregar, PRIVADO } from './corpus.ts'

const saida = {
  regras: [...REGRAS, NADA_PEDE].map((r) => ({ id: r.id, eixo: r.eixo, sentido: r.sentido })),
  combinacoes: COMBINACOES.map((c) => c.id),
  mensagens: carregar().map((m) => {
    const s = sinaisDe(m.texto)
    return { id: m.id, origem: m.origem, golpe: m.golpe, familia: m.familia, fonte: m.fonte, plano: s.plano.texto, sinais: s.ids, combinacoes: s.combinacoes, termos: termos(s.plano.texto) }
  }),
}
writeFileSync(join(PRIVADO, 'extraido.json'), JSON.stringify(saida))
console.log(`${saida.mensagens.length} mensagens, ${saida.regras.length} sinais, ${saida.combinacoes.length} combinações`)
