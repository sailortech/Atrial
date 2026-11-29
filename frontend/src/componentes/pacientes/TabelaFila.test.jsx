import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { expect, it } from 'vitest'

import TabelaFila from './TabelaFila.jsx'

function paciente(id, nome, extra = {}) {
  return {
    id, nome, posicao: id, prioridade: 'Normal', chegada: '08:00',
    esperando_ha: '10 min', espera_longa: false, limite_de_espera: 30,
    cpf: '529.982.247-25', telefone: '', ...extra,
  }
}

// O Link de "editar" precisa de um roteador em volta
const desenhar = (pacientes) =>
  render(<MemoryRouter><TabelaFila pacientes={pacientes} /></MemoryRouter>)

const linhaDe = (nome) => screen.getByText(nome).closest('tr')

it('quem passou do limite ganha a etiqueta e a marca na linha', () => {
  desenhar([
    paciente(1, 'Ana', { esperando_ha: '45 min', espera_longa: true }),
    paciente(2, 'Bruno'),
  ])

  expect(linhaDe('Ana')).toHaveClass('espera-longa')
  expect(linhaDe('Ana')).toHaveTextContent('45 minacima de 30 min')
  expect(linhaDe('Bruno')).not.toHaveClass('espera-longa')
  expect(linhaDe('Bruno')).not.toHaveTextContent('acima de')
})

it('a etiqueta mostra o limite da prioridade do paciente', () => {
  desenhar([paciente(1, 'Caio', { prioridade: 'Urgente', espera_longa: true, limite_de_espera: 10 })])

  expect(screen.getByText('acima de 10 min')).toBeInTheDocument()
})

it('o título conta quantos estão esperando além do limite', () => {
  desenhar([
    paciente(1, 'Ana', { espera_longa: true }),
    paciente(2, 'Bruno', { espera_longa: true }),
    paciente(3, 'Carla'),
  ])

  expect(screen.getByRole('heading')).toHaveTextContent('Fila de espera (3)2 esperando além do limite')
})

it('ninguém além do limite: o título fica como sempre', () => {
  desenhar([paciente(1, 'Ana')])

  expect(screen.getByRole('heading')).toHaveTextContent(/^Fila de espera \(1\)$/)
})
