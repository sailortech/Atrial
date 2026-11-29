import { useState } from 'react'

import { caminhoBarra, chegadas, escalaDoEixo } from './escala.js'

// Medidas do desenho (em "unidades do SVG"; o navegador estica tudo
// para a largura da tela, mantendo a proporção)
const LARGURA = 720
const ALTURA = 240
const MARGEM = { esquerda: 36, direita: 8, topo: 12, base: 28 }
const AREA_L = LARGURA - MARGEM.esquerda - MARGEM.direita
const AREA_A = ALTURA - MARGEM.topo - MARGEM.base
const CHAO = MARGEM.topo + AREA_A // o "y" do zero

/**
 * Gráfico de barras de chegadas, que não sabe se as colunas são horas
 * ou dias: quem usa diz o texto de cada coluna. É assim que o mesmo
 * desenho serve ao GraficoPorHora e ao GraficoPorDia.
 *
 * linhas: [{ chave, total, nome, quando, eixo }]
 *   nome   -> leitor de tela e tabela ("09h", "seg 16/11")
 *   quando -> a dica ("às 09h", "em seg 16/11")
 *   eixo   -> texto embaixo da coluna ('' = sem texto, para não encavalar)
 */
export default function GraficoDeBarras({ linhas, descricao, vazio, cabecalho, tabela = true }) {
  // Qual coluna está com o mouse em cima (ou com foco do teclado)
  const [ativa, setAtiva] = useState(null)

  if (linhas.length === 0) {
    return <p className="vazio">{vazio}</p>
  }

  const { topo, marcas } = escalaDoEixo(Math.max(...linhas.map((l) => l.total)))
  const y = (valor) => MARGEM.topo + AREA_A - (valor / topo) * AREA_A

  const coluna = AREA_L / linhas.length
  const larguraBarra = Math.min(coluna * 0.6, 32) // barras finas

  // Uma "descrição" de cada coluna, calculada uma vez
  const colunas = linhas.map((linha, i) => {
    const inicio = MARGEM.esquerda + i * coluna
    return { ...linha, inicio, centro: inicio + coluna / 2 }
  })

  const destaque = ativa === null ? null : colunas[ativa]

  return (
    <>
      <div className="grafico-area">
        <svg viewBox={`0 0 ${LARGURA} ${ALTURA}`} role="img" aria-label={descricao}>
          {/* Grade bem clara, com os números do eixo */}
          {marcas.map((valor) => (
            <g key={valor}>
              <line className="grade" x1={MARGEM.esquerda} x2={LARGURA - MARGEM.direita}
                    y1={y(valor)} y2={y(valor)} />
              <text className="eixo" x={MARGEM.esquerda - 8} y={y(valor)}
                    textAnchor="end" dominantBaseline="middle">{valor}</text>
            </g>
          ))}

          {colunas.map((c, i) => (
            <g
              key={c.chave}
              className="coluna"
              tabIndex={0}
              aria-label={`${c.nome}: ${chegadas(c.total)}`}
              onMouseEnter={() => setAtiva(i)}
              onMouseLeave={() => setAtiva(null)}
              onFocus={() => setAtiva(i)}
              onBlur={() => setAtiva(null)}
            >
              {/* Área invisível do tamanho da coluna: fácil de acertar com o mouse */}
              <rect className="alvo" x={c.inicio} y={MARGEM.topo} width={coluna} height={AREA_A} />
              {c.total > 0 && (
                <path className="barra" d={caminhoBarra(c.centro - larguraBarra / 2, y(c.total), larguraBarra, CHAO)} />
              )}
              {c.eixo && (
                <text className="eixo" x={c.centro} y={CHAO + 18} textAnchor="middle">{c.eixo}</text>
              )}
            </g>
          ))}

          <line className="chao" x1={MARGEM.esquerda} x2={LARGURA - MARGEM.direita} y1={CHAO} y2={CHAO} />
        </svg>

        {/* A dica é posicionada em PORCENTAGEM do desenho: como o SVG
            estica junto com a tela, a conta vale em qualquer largura */}
        {destaque && (
          <div
            className="grafico-dica"
            style={{
              left: `${(destaque.centro / LARGURA) * 100}%`,
              top: `${(y(destaque.total) / ALTURA) * 100}%`,
            }}
          >
            <strong>{chegadas(destaque.total)}</strong> {destaque.quando}
          </div>
        )}
      </div>

      {/* Os mesmos números em tabela: para leitor de tela, ou para
          quem só quer o valor exato */}
      {tabela && (
        <details>
          <summary>Ver como tabela</summary>
          <table>
            <thead><tr>{cabecalho.map((titulo) => <th key={titulo}>{titulo}</th>)}</tr></thead>
            <tbody>
              {linhas.filter((l) => l.total > 0).map((l) => (
                <tr key={l.chave}><td>{l.nome}</td><td>{l.total}</td></tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </>
  )
}
