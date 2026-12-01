import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'

import { simularApi } from '../testes/simularApi.js'
import Configuracoes from './Configuracoes.jsx'

const resposta = (urgente, preferencial, normal) => ({
  limites: [
    { prioridade: 'Urgente', minutos: urgente },
    { prioridade: 'Preferencial', minutos: preferencial },
    { prioridade: 'Normal', minutos: normal },
  ],
  maximo: 600,
})

function desenhar(rotas = {}) {
  const api = simularApi({
    'GET /api/limites-de-espera': resposta(10, 20, 30),
    'PUT /api/limites-de-espera': (corpo) => ({
      mensagem: 'Limites de espera salvos.',
      ...resposta(corpo.Urgente, corpo.Preferencial, corpo.Normal),
    }),
    ...rotas,
  })
  render(<Configuracoes />)
  return api
}

// O rótulo de cada campo é a etiqueta da prioridade
const campo = (prioridade) => screen.findByLabelText(prioridade)

it('mostra os limites que estão valendo', async () => {
  desenhar()

  expect(await campo('Urgente')).toHaveValue(10)
  expect(await campo('Preferencial')).toHaveValue(20)
  expect(await campo('Normal')).toHaveValue(30)
})

it('salvar manda os três limites como NÚMEROS', async () => {
  const api = desenhar()
  const normal = await campo('Normal')

  await userEvent.clear(normal)
  await userEvent.type(normal, '45')
  await userEvent.click(screen.getByRole('button', { name: 'Salvar limites' }))

  expect(await screen.findByText('Limites de espera salvos.')).toBeInTheDocument()
  const pedido = api.pedidos.find((p) => p.metodo === 'PUT')
  expect(pedido.corpo).toEqual({ Urgente: 10, Preferencial: 20, Normal: 45 })
})

it('erro do servidor aparece embaixo do campo certo', async () => {
  desenhar({
    'PUT /api/limites-de-espera': [422, {
      erro: 'Confira os campos destacados.',
      erros: { Urgente: 'Use um valor entre 1 e 600 minutos.' },
    }],
  })
  const urgente = await campo('Urgente')

  await userEvent.clear(urgente)
  await userEvent.type(urgente, '0')
  await userEvent.click(screen.getByRole('button', { name: 'Salvar limites' }))

  expect(await screen.findByText('Use um valor entre 1 e 600 minutos.')).toBeInTheDocument()
  expect(urgente).toHaveAttribute('aria-invalid', 'true')
  expect(await campo('Normal')).not.toHaveAttribute('aria-invalid')
})

it('avisa (sem impedir) quando Urgente fica maior que Normal', async () => {
  desenhar()
  const urgente = await campo('Urgente')
  expect(screen.queryByRole('note')).not.toBeInTheDocument()

  await userEvent.clear(urgente)
  await userEvent.type(urgente, '40')

  expect(screen.getByRole('note')).toHaveTextContent('o limite de Urgente está maior que o de Normal')
  expect(screen.getByRole('button', { name: 'Salvar limites' })).toBeEnabled()
})
