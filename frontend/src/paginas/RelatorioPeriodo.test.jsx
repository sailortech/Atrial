import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { expect, it } from 'vitest'

import { porDia, somarDias } from '../componentes/relatorio/datas.js'
import { SessaoProvider } from '../sessao.jsx'
import { simularApi } from '../testes/simularApi.js'
import RelatorioPeriodo from './RelatorioPeriodo.jsx'

const HOJE = '2026-11-28'

/** Resposta do /api/relatorio/periodo: 2 chegadas por dia, todo dia. */
function periodo(inicio, fim) {
  const por_dia = []
  for (let dia = inicio; dia <= fim; dia = somarDias(dia, 1)) {
    por_dia.push({ dia, chegaram: 2, atendidos: 2, nao_compareceram: 0, espera_media: '10 min' })
  }
  return {
    inicio, fim, hoje: HOJE, dias: por_dia.length,
    chegaram: 2 * por_dia.length, atendidos: 2 * por_dia.length, nao_compareceram: 0,
    espera_media: '10 min', maior_espera: '15 min', duracao_media: '20 min',
    por_dia, por_prioridade: [], por_local: [],
    comparacao: {
      inicio: somarDias(inicio, -por_dia.length), fim: somarDias(inicio, -1),
      chegaram: 5, atendidos: -2, espera_media: 0, duracao_media: null,
    },
  }
}

function desenhar(endereco) {
  const api = simularApi({
    'GET /api/sessao': { usuario: { nome: 'Ana', admin: false }, csrf: 'codigo' },
    // Igual ao servidor: sem datas, os últimos 7 dias
    'GET /api/relatorio/periodo': (_corpo, caminho) => {
      const busca = new URLSearchParams(caminho.split('?')[1])
      const fim = busca.get('fim') || HOJE
      return periodo(busca.get('inicio') || somarDias(fim, -6), fim)
    },
  })
  render(
    <SessaoProvider>
      <MemoryRouter initialEntries={[endereco]}>
        <RelatorioPeriodo />
      </MemoryRouter>
    </SessaoProvider>,
  )
  return api
}

const linhasDaTabela = async () => {
  const tabela = (await screen.findByRole('heading', { name: 'Dia a dia' })).parentElement
  return within(tabela).getAllByRole('row').slice(1) // sem o cabeçalho
}

it('sem datas no endereço, mostra os 7 dias que o servidor escolheu', async () => {
  desenhar('/relatorio/periodo')

  const linhas = await linhasDaTabela()
  expect(linhas).toHaveLength(7)
  expect(linhas[0]).toHaveTextContent('dom 22/11')
  expect(linhas[6]).toHaveTextContent('sáb 28/11')
  expect(screen.getByLabelText('De')).toHaveValue('2026-11-22')
  expect(screen.getByLabelText('até')).toHaveValue('2026-11-28')
})

it('o atalho do período na tela fica marcado', async () => {
  desenhar('/relatorio/periodo')
  await linhasDaTabela()

  expect(screen.getByRole('link', { name: 'Últimos 7 dias' })).toHaveAttribute('aria-current', 'true')
  expect(screen.getByRole('link', { name: 'Últimos 30 dias' })).not.toHaveAttribute('aria-current')
})

it('clicar num atalho busca o período novo', async () => {
  const api = desenhar('/relatorio/periodo')
  await linhasDaTabela()

  await userEvent.click(screen.getByRole('link', { name: 'Este mês' }))

  expect(await linhasDaTabela()).toHaveLength(28) // 1 a 28 de novembro
  expect(api.pedidos.at(-1).caminho).toBe('/api/relatorio/periodo?inicio=2026-11-01&fim=2026-11-28')
  expect(screen.getByRole('link', { name: 'Este mês' })).toHaveAttribute('aria-current', 'true')
})

it('a planilha é a do período que está na tela', async () => {
  desenhar('/relatorio/periodo')
  await linhasDaTabela()

  const link = screen.getByRole('link', { name: 'Baixar planilha (CSV)' })
  expect(link).toHaveAttribute('href', '/api/relatorio/periodo/planilha?inicio=2026-11-22&fim=2026-11-28')
  expect(link).toHaveAttribute('download')

  // Trocou o período? A planilha troca junto
  await userEvent.click(screen.getByRole('link', { name: 'Este mês' }))
  expect(await screen.findByRole('link', { name: 'Baixar planilha (CSV)' }))
    .toHaveAttribute('href', '/api/relatorio/periodo/planilha?inicio=2026-11-01&fim=2026-11-28')
})

it('no papel, o título leva o período', async () => {
  desenhar('/relatorio/periodo?inicio=2026-11-16&fim=2026-11-18')

  expect(await screen.findByRole('heading', { level: 2 }))
    .toHaveTextContent('Relatório do período · 16/11/2026 a 18/11/2026')
})

it('cada dia da tabela leva ao relatório daquele dia', async () => {
  desenhar('/relatorio/periodo?inicio=2026-11-16&fim=2026-11-18')

  const [segunda] = await linhasDaTabela()
  expect(within(segunda).getByRole('link', { name: 'seg 16/11' }))
    .toHaveAttribute('href', '/relatorio?dia=2026-11-16')
})

it('média de chegadas por dia', async () => {
  desenhar('/relatorio/periodo?inicio=2026-11-16&fim=2026-11-18')

  expect(await screen.findByText('2 por dia')).toBeInTheDocument() // 6 em 3 dias
})

it('cada cartão compara com o período anterior', async () => {
  desenhar('/relatorio/periodo?inicio=2026-11-16&fim=2026-11-18')

  expect(await screen.findByText(/compara com 13\/11 a 15\/11, os 3 dias antes/)).toBeInTheDocument()
  // selector: só o rótulo do cartão ("Chegaram" também é coluna da tabela)
  const cartao = (rotulo) => screen.getByText(rotulo, { selector: '.indicador-rotulo' }).parentElement
  expect(cartao('Chegaram')).toHaveTextContent('↑ 5 vs. anterior')
  expect(cartao('Atendidos')).toHaveTextContent('↓ 2 vs. anterior')
  expect(cartao('Espera média')).toHaveTextContent('igual ao anterior')
  expect(cartao('Duração média')).toHaveTextContent('sem dados antes')
})

it('a média usa vírgula e no máximo uma casa', () => {
  expect(porDia(12, 5)).toBe('2,4 por dia')
  expect(porDia(10, 3)).toBe('3,3 por dia')
})

it('o gráfico tem uma coluna por dia', async () => {
  desenhar('/relatorio/periodo?inicio=2026-11-16&fim=2026-11-18')

  expect(await screen.findByLabelText('ter 17/11: 2 chegadas')).toBeInTheDocument()
})
