import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { expect, it, vi } from 'vitest'

import { SessaoProvider } from '../sessao.jsx'
import { simularApi } from '../testes/simularApi.js'
import Relatorio from './Relatorio.jsx'

/** Resposta do /api/relatorio para um dia qualquer (sem movimento). */
function diaVazio(dia) {
  const [a, m, d] = dia.split('-').map(Number)
  const outro = (n) => new Date(Date.UTC(a, m - 1, d + n)).toISOString().slice(0, 10)
  return {
    dia, hoje: '2026-11-28', anterior: outro(-1), seguinte: outro(1),
    chegaram: 0, atendidos: 0, nao_compareceram: 0,
    espera_media: '-', maior_espera: '-', duracao_media: '-',
    por_hora: [], por_prioridade: [], por_local: [],
    comparacao: {
      dia: outro(-7),
      ate: dia === '2026-11-28' ? '10:30' : null, // "hoje" ainda não acabou
      chegaram: 0, atendidos: 0, espera_media: null, duracao_media: null,
    },
  }
}

function desenhar(endereco) {
  simularApi({
    'GET /api/sessao': { usuario: { nome: 'Ana', admin: false }, csrf: 'codigo' },
    // O dia pedido vem no "?dia=..."; vazio = hoje
    'GET /api/relatorio': (_corpo, caminho) =>
      diaVazio(new URLSearchParams(caminho.split('?')[1]).get('dia') || '2026-11-28'),
  })
  render(
    <SessaoProvider>
      <MemoryRouter initialEntries={[endereco]}>
        <Relatorio />
      </MemoryRouter>
    </SessaoProvider>,
  )
}

const botaoDaPlanilha = () => screen.findByRole('link', { name: 'Baixar planilha (CSV)' })

it('a planilha é a do dia que está na tela', async () => {
  desenhar('/relatorio?dia=2026-11-25')

  const link = await botaoDaPlanilha()
  expect(link).toHaveAttribute('href', '/api/relatorio/planilha?dia=2026-11-25')
  expect(link).toHaveAttribute('download')
})

it('trocar de dia troca a planilha junto', async () => {
  desenhar('/relatorio?dia=2026-11-25')
  await botaoDaPlanilha()

  await userEvent.click(screen.getByRole('link', { name: '← Anterior' }))

  expect(await screen.findByRole('link', { name: 'Baixar planilha (CSV)' }))
    .toHaveAttribute('href', '/api/relatorio/planilha?dia=2026-11-24')
})

it('compara com o mesmo dia da semana passada', async () => {
  desenhar('/relatorio?dia=2026-11-25')

  expect(await screen.findByText(/compara com qua 18\/11, o mesmo dia da semana passada\.$/))
    .toBeInTheDocument()
  expect(screen.getByText('Chegaram', { selector: '.indicador-rotulo' }).parentElement)
    .toHaveTextContent('igual ao anterior')
})

it('hoje: avisa até que horário a semana passada foi contada', async () => {
  desenhar('/relatorio')

  expect(await screen.findByText(/sáb 21\/11, o mesmo dia da semana passada, até as 10:30\.$/))
    .toBeInTheDocument()
})

it('o botão Imprimir abre a impressão do navegador', async () => {
  const imprimir = vi.spyOn(window, 'print').mockImplementation(() => {})
  desenhar('/relatorio?dia=2026-11-26')

  await userEvent.click(await screen.findByRole('button', { name: 'Imprimir' }))

  expect(imprimir).toHaveBeenCalledOnce()
})

it('no papel, o título leva o dia e o pé diz quem emitiu', async () => {
  desenhar('/relatorio?dia=2026-11-26')

  // so-impressao: na tela, o CSS esconde; o texto está lá para o papel
  expect(await screen.findByRole('heading', { level: 2 }))
    .toHaveTextContent('Relatório do dia · qui 26/11/2026')
  expect(screen.getByText(/^Atrial · emitido em .* por Ana$/)).toHaveClass('so-impressao')
})

it('sem dia no endereço, usa o dia que o servidor disse que é hoje', async () => {
  desenhar('/relatorio')

  expect(await botaoDaPlanilha())
    .toHaveAttribute('href', '/api/relatorio/planilha?dia=2026-11-28')
})
