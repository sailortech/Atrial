import { textoDaVariacao } from './comparacao.js'
import { porDia } from './datas.js'

/**
 * A linha de números de destaque do topo do relatório.
 *
 * Um número sozinho não precisa de gráfico: grande e com um rótulo
 * claro, ele se lê num relance.
 */
function Indicador({ rotulo, valor, extra, variacao }) {
  return (
    <div className="indicador">
      <span className="indicador-rotulo">{rotulo}</span>
      <span className="indicador-valor">{valor}</span>
      {extra && <span className="indicador-extra">{extra}</span>}
      {variacao && <span className="indicador-variacao">{variacao}</span>}
    </div>
  )
}

/**
 * dados.dias só existe no relatório do período. dados.comparacao vem
 * nos dois (dia: mesmo dia da semana passada; período: o anterior).
 */
export default function Indicadores({ dados }) {
  const comparacao = dados.comparacao
  // Sem comparação, "comparacao && ..." dá undefined e a linha não aparece
  const variacao = (campo, unidade) => comparacao && textoDaVariacao(comparacao[campo], unidade)

  return (
    <div className="indicadores">
      <Indicador
        rotulo="Chegaram"
        valor={dados.chegaram}
        extra={dados.dias > 1 ? porDia(dados.chegaram, dados.dias) : undefined}
        variacao={variacao('chegaram')}
      />
      <Indicador
        rotulo="Atendidos"
        valor={dados.atendidos}
        extra={`não compareceram: ${dados.nao_compareceram}`}
        variacao={variacao('atendidos')}
      />
      <Indicador
        rotulo="Espera média"
        valor={dados.espera_media}
        extra={`maior: ${dados.maior_espera}`}
        variacao={variacao('espera_media', ' min')}
      />
      <Indicador
        rotulo="Duração média"
        valor={dados.duracao_media}
        extra="por atendimento"
        variacao={variacao('duracao_media', ' min')}
      />
    </div>
  )
}
