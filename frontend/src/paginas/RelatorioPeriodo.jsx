import { Link, useSearchParams } from 'react-router-dom'

import AbasDoRelatorio from '../componentes/relatorio/AbasDoRelatorio.jsx'
import AcoesDoRelatorio from '../componentes/relatorio/AcoesDoRelatorio.jsx'
import RodapeDeImpressao from '../componentes/relatorio/RodapeDeImpressao.jsx'
import GraficoPorDia from '../componentes/relatorio/GraficoPorDia.jsx'
import Indicadores from '../componentes/relatorio/Indicadores.jsx'
import { TabelaPorLocal, TabelaPorPrioridade } from '../componentes/relatorio/Tabelas.jsx'
import { atalhosDePeriodo, dataCompleta, diaComSemana, diaCurto } from '../componentes/relatorio/datas.js'
import useRelatorio from '../hooks/useRelatorio.js'

/**
 * Relatório de vários dias (/relatorio/periodo?inicio=...&fim=...).
 *
 * Igual ao do dia, o período mora no endereço. Sem nada no endereço,
 * o servidor escolhe os últimos 7 dias, e a tela mostra o que ele
 * respondeu (dados.inicio / dados.fim).
 */
export default function RelatorioPeriodo() {
  const [parametros, setParametros] = useSearchParams()
  const inicio = parametros.get('inicio') ?? ''
  const fim = parametros.get('fim') ?? ''

  const { dados, erro, carregando } = useRelatorio(
    `/api/relatorio/periodo?inicio=${encodeURIComponent(inicio)}&fim=${encodeURIComponent(fim)}`,
  )

  if (!dados) {
    return <p className="carregando">{erro ?? 'Carregando...'}</p>
  }

  // Troca SÓ uma das pontas; a outra continua a que está na tela
  const mudar = (campo, valor) => {
    if (!valor) return // o campo de data foi apagado: ignora
    setParametros({ inicio: dados.inicio, fim: dados.fim, [campo]: valor })
  }

  return (
    <>
      <AbasDoRelatorio />

      <div className="titulo-com-acao">
        <h2>
          Relatório do período
          {/* No papel não há os campos de data: o período vai no título */}
          <span className="so-impressao"> · {dataCompleta(dados.inicio)} a {dataCompleta(dados.fim)}</span>
        </h2>
        <AcoesDoRelatorio
          planilha={`/api/relatorio/periodo/planilha?inicio=${dados.inicio}&fim=${dados.fim}`}
        />
      </div>

      {erro && <p className="mensagem erro">{erro}</p>}

      <div className="relatorio-dia">
        <label>
          De{' '}
          <input type="date" value={dados.inicio} max={dados.fim}
                 onChange={(e) => mudar('inicio', e.target.value)} />
        </label>
        <label>
          até{' '}
          <input type="date" value={dados.fim} max={dados.hoje}
                 onChange={(e) => mudar('fim', e.target.value)} />
        </label>
        {carregando && <span className="dica">Carregando...</span>}
      </div>

      <nav className="atalhos" aria-label="Períodos prontos">
        {atalhosDePeriodo(dados.hoje).map((atalho) => {
          const atual = atalho.inicio === dados.inicio && atalho.fim === dados.fim
          return (
            <Link
              key={atalho.nome}
              to={`?inicio=${atalho.inicio}&fim=${atalho.fim}`}
              // aria-current: o leitor de tela anuncia "atual"; o CSS pinta
              aria-current={atual ? 'true' : undefined}
            >
              {atalho.nome}
            </Link>
          )
        })}
      </nav>

      {/* Enquanto carrega outro período, os números antigos ficam apagados */}
      <div className={carregando ? 'desatualizado' : undefined}>
        <p className="dica">
          “vs. anterior” compara com {diaCurto(dados.comparacao.inicio)} a {diaCurto(dados.comparacao.fim)},
          {' '}{dados.dias === 1 ? 'o dia antes' : `os ${dados.dias} dias antes`}.
        </p>
        <Indicadores dados={dados} />

        <section className="grafico">
          <h3>Chegadas por dia</h3>
          <GraficoPorDia porDia={dados.por_dia} />
        </section>

        <section>
          <h3>Dia a dia</h3>
          <p className="dica">
            {dados.dias} {dados.dias === 1 ? 'dia' : 'dias'}, de {diaCurto(dados.inicio)} a {diaCurto(dados.fim)}.
            <span className="nao-imprimir"> Clique num dia para ver o relatório dele.</span>
          </p>
          <table>
            <thead>
              <tr><th>Dia</th><th>Chegaram</th><th>Atendidos</th><th>Não compareceram</th><th>Espera média</th></tr>
            </thead>
            <tbody>
              {dados.por_dia.map((d) => (
                <tr key={d.dia}>
                  <td><Link to={`/relatorio?dia=${d.dia}`}>{diaComSemana(d.dia)}</Link></td>
                  <td>{d.chegaram}</td>
                  <td>{d.atendidos}</td>
                  <td>{d.nao_compareceram}</td>
                  <td>{d.espera_media}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <TabelaPorPrioridade linhas={dados.por_prioridade} />
        <TabelaPorLocal linhas={dados.por_local} />
      </div>

      <RodapeDeImpressao />
    </>
  )
}
