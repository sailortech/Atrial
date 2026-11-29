import { Link, useSearchParams } from 'react-router-dom'

import AbasDoRelatorio from '../componentes/relatorio/AbasDoRelatorio.jsx'
import AcoesDoRelatorio from '../componentes/relatorio/AcoesDoRelatorio.jsx'
import RodapeDeImpressao from '../componentes/relatorio/RodapeDeImpressao.jsx'
import GraficoPorHora from '../componentes/relatorio/GraficoPorHora.jsx'
import Indicadores from '../componentes/relatorio/Indicadores.jsx'
import { TabelaPorLocal, TabelaPorPrioridade } from '../componentes/relatorio/Tabelas.jsx'
import { dataCompleta, diaComSemana, diaDaSemana } from '../componentes/relatorio/datas.js'
import useRelatorio from '../hooks/useRelatorio.js'

/**
 * Relatório do dia.
 *
 * O dia escolhido fica no ENDEREÇO (/relatorio?dia=2026-11-18), e não
 * num useState. Vantagens: dá para mandar o link para alguém, o F5
 * mantém o dia, e o "Voltar" do navegador volta para o dia anterior.
 * useSearchParams é o useState do "?..." do endereço.
 */
export default function Relatorio() {
  const [parametros, setParametros] = useSearchParams()
  const dia = parametros.get('dia') ?? '' // vazio = hoje

  const { dados, erro, carregando } = useRelatorio(`/api/relatorio?dia=${encodeURIComponent(dia)}`)

  if (!dados) {
    return <p className="carregando">{erro ?? 'Carregando...'}</p>
  }

  // Datas "AAAA-MM-DD" podem ser comparadas como texto
  const eHoje = dados.dia >= dados.hoje

  return (
    <>
      <AbasDoRelatorio />

      <div className="titulo-com-acao">
        <h2>
          Relatório do dia
          {/* No papel não há o campo de data: o dia vai no título */}
          <span className="so-impressao"> · {diaDaSemana(dados.dia)} {dataCompleta(dados.dia)}</span>
        </h2>
        <AcoesDoRelatorio planilha={`/api/relatorio/planilha?dia=${dados.dia}`} />
      </div>

      {erro && <p className="mensagem erro">{erro}</p>}

      <div className="relatorio-dia">
        <Link to={`?dia=${dados.anterior}`}>← Anterior</Link>
        <input
          type="date"
          aria-label="Dia do relatório"
          value={dados.dia}
          max={dados.hoje}
          // Escolheu uma data? Muda o endereço, e o hook busca o dia novo
          onChange={(e) => e.target.value && setParametros({ dia: e.target.value })}
        />
        {!eHoje && <Link to={`?dia=${dados.seguinte}`}>Seguinte →</Link>}
        {!eHoje && <Link to="/relatorio">Hoje</Link>}
        {carregando && <span className="dica">Carregando...</span>}
      </div>

      {/* Enquanto carrega outro dia, os números antigos ficam apagados */}
      <div className={carregando ? 'desatualizado' : undefined}>
        <p className="dica">
          “vs. anterior” compara com {diaComSemana(dados.comparacao.dia)}, o mesmo dia da semana passada
          {/* Hoje ainda não acabou: o servidor contou a semana passada só até agora */}
          {dados.comparacao.ate && `, até as ${dados.comparacao.ate}`}.
        </p>
        <Indicadores dados={dados} />

        <section className="grafico">
          <h3>Chegadas por hora</h3>
          <GraficoPorHora porHora={dados.por_hora} />
        </section>

        <TabelaPorPrioridade linhas={dados.por_prioridade} />
        <TabelaPorLocal linhas={dados.por_local} />
      </div>

      <RodapeDeImpressao />
    </>
  )
}
