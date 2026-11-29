import GraficoDeBarras from './GraficoDeBarras.jsx'
import { diaComSemana, diaCurto, passoDoEixo } from './datas.js'

/**
 * Chegadas por dia, no relatório do período. A tabela do gráfico fica
 * desligada: a página já tem a tabela "Dia a dia", mais completa.
 */
export default function GraficoPorDia({ porDia }) {
  const passo = passoDoEixo(porDia.length)

  const linhas = porDia.map(({ dia, chegaram }, i) => ({
    chave: dia,
    total: chegaram,
    nome: diaComSemana(dia),
    quando: `em ${diaComSemana(dia)}`,
    // Só uma data a cada "passo" colunas, para os textos não encavalarem
    eixo: i % passo === 0 ? diaCurto(dia) : '',
  }))

  // Período inteiro sem ninguém: aviso em vez de um gráfico só de chão
  const vazio = linhas.every((l) => l.total === 0)

  return (
    <GraficoDeBarras
      linhas={vazio ? [] : linhas}
      descricao="Gráfico de barras: chegadas de pacientes por dia"
      vazio="Nenhuma chegada registrada neste período."
      tabela={false}
    />
  )
}
