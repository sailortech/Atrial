import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'

import ChamadaAtual from './ChamadaAtual.jsx'
import UltimasChamadas from './UltimasChamadas.jsx'

const chamada = (extra = {}) => ({
  chave: '1-x', nome: 'Ana L.', senha: 'N012', prioridade: 'Normal',
  hora: '10:32', local: 'Consultório 2', de_novo: false, ...extra,
})

it('com senha: a senha é o destaque e o nome fica de apoio', () => {
  render(<ChamadaAtual chamada={chamada()} />)

  expect(screen.getByText('N012')).toHaveClass('senha')
  expect(screen.getByText('Ana L.')).toHaveClass('nome-apoio')
  expect(screen.getByText('→ Consultório 2')).toBeInTheDocument()
})

it('paciente antigo, sem senha: mostra o nome como antes', () => {
  render(<ChamadaAtual chamada={chamada({ senha: null })} />)

  expect(screen.getByText('Ana L.')).toHaveClass('nome')
})

it('últimas chamadas: senha na frente do nome (quando houver)', () => {
  render(<UltimasChamadas chamadas={[
    chamada({ chave: 'a', senha: 'U003', nome: 'Bia M.' }),
    chamada({ chave: 'b', senha: null, nome: 'Caio R.' }),
  ]} />)

  const [primeira, segunda] = screen.getAllByRole('listitem')
  expect(primeira).toHaveTextContent(/^U003Bia M\./)
  expect(segunda).toHaveTextContent(/^Caio R\./)
})
