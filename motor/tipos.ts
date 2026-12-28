/** Os três eixos da leitura: como a mensagem empurra, o que ela quer e o que dá para conferir. */
export type Eixo = 'pressao' | 'pedido' | 'prova'

/** Texto nas três línguas da interface. O motor lê mensagens em português do Brasil. */
export type Bi = { pt: string; en: string; es: string }

/** Trecho do texto original. `fim` é exclusivo. */
export type Trecho = { inicio: number; fim: number }

export type Sinal = {
  id: string
  eixo: Eixo
  /** `contra` aproxima a mensagem de um golpe; `favor` afasta. */
  sentido: 'contra' | 'favor'
  nome: Bi
  porque: Bi
}

export type Achado = Sinal & {
  trechos: Trecho[]
  /** Quanto o sinal somou ou tirou da conta, em log-chance. Vem do modelo, não de palpite. */
  peso: number
}

export type SituacaoDominio = 'oficial' | 'restrito' | 'imita' | 'outra-marca' | 'encurtador' | 'ip' | 'hospedagem' | 'desconhecido' | 'mascarado'

export type LinkLido = Trecho & {
  texto: string
  host: string | null
  raiz: string | null
  situacao: SituacaoDominio
  /** Marca que o endereço usa ou imita. */
  marca: string | null
  motivo: Bi
}

export type Contexto = {
  remetente?: 'contato' | 'desconhecido' | 'numero-curto' | 'nao-sei'
  esperava?: 'sim' | 'nao' | 'nao-sei'
}

export type Nivel = 'golpe' | 'confira' | 'sem-sinal'

export type Leitura = {
  texto: string
  nivel: Nivel
  /** Chance calibrada de ser golpe, de 0 a 1. */
  chance: number
  /** Força de cada eixo, de 0 a 1. Em `prova`, é o quanto falta de prova. */
  eixos: Record<Eixo, number>
  achados: Achado[]
  links: LinkLido[]
  marcas: string[]
  /** Regra que levantou o nível acima do que o modelo daria. */
  trava: Bi | null
  /** O texto está em português e tem tamanho para ser lido. */
  legivel: boolean
}
