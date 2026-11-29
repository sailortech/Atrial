import GraficoDeBarras from './GraficoDeBarras.jsx'
import { doisDigitos } from './escala.js'

/**
 * Chegadas por hora, no relatório do dia. O desenho é do
 * GraficoDeBarras; aqui só se diz como cada coluna se chama.
 */
export default function GraficoPorHora({ porHora }) {
  const linhas = porHora.map(({ hora, total }) => ({
    chave: hora,
    total,
    nome: doisDigitos(hora),
    quando: `às ${doisDigitos(hora)}`,
    eixo: `${hora}h`,
  }))

  return (
    <GraficoDeBarras
      linhas={linhas}
      descricao="Gráfico de barras: chegadas de pacientes por hora"
      vazio="Nenhuma chegada registrada neste dia."
      cabecalho={['Hora', 'Chegadas']}
    />
  )
}
