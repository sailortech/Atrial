import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { simularApi } from '../testes/simularApi.js'
import { vozFalsa } from '../testes/vozFalsa.js'
import Painel from './Painel.jsx'

let falado
let resposta // o que o "/painel/dados" responde agora (o teste troca)

const chamada = (chave, senha, local) => ({
  chave, senha, nome: 'Ana L.', prioridade: 'Normal', hora: '10:00', local, de_novo: false,
})

beforeEach(() => {
  falado = vozFalsa()
  vi.useFakeTimers() // o painel busca a cada 3 s: aqui o tempo anda à mão
  resposta = { atual: chamada('1-a', 'N013', 'Triagem'), anteriores: [], aguardando: 2 }
  simularApi({ 'GET /painel/dados': () => resposta })
})
afterEach(() => {
  vi.useRealTimers()
  localStorage.clear()
})

/** Deixa o tempo andar (e as respostas do "servidor" chegarem). */
const passar = (ms) => act(() => vi.advanceTimersByTimeAsync(ms))

async function ligarTv({ ativarSom = true } = {}) {
  render(<Painel />)
  await passar(0) // primeira busca
  if (ativarSom) {
    fireEvent.click(screen.getByRole('button', { name: /Ativar som/ }))
    await passar(1300)
    falado.length = 0 // esquece o "Som ativado." da confirmação
  }
}

it('chamada nova: fala a senha e o local, depois do bipe', async () => {
  await ligarTv()

  resposta = { ...resposta, atual: chamada('2-b', 'N014', 'Consultório 2') }
  await passar(3000) // próxima busca do painel (a resposta chega aqui)
  await passar(1000)
  expect(falado).toEqual([]) // 1 s depois: o bipe ainda está tocando

  await passar(300)
  expect(falado).toEqual(['Senha N 14. Consultório 2.'])
})

it('ao ligar a TV não fala a chamada que já estava na tela', async () => {
  await ligarTv()
  await passar(3000 * 3) // várias buscas, mesma chamada

  expect(falado).toEqual([])
})

it('ativar o som confirma em voz alta', async () => {
  await ligarTv({ ativarSom: false })

  fireEvent.click(screen.getByRole('button', { name: /Ativar som/ }))
  await passar(1300)

  expect(falado).toEqual(['Som ativado.'])
})

it('sem clicar em "Ativar som", fica em silêncio (o navegador exige o clique)', async () => {
  await ligarTv({ ativarSom: false })

  resposta = { ...resposta, atual: chamada('2-b', 'N014', 'Consultório 2') }
  await passar(3000 + 1300)

  expect(falado).toEqual([])
})

it('voz desligada no botão: só o bipe', async () => {
  await ligarTv()
  fireEvent.click(screen.getByRole('button', { name: /Voz: ligada/ }))
  expect(screen.getByRole('button', { name: /Voz: desligada/ })).toHaveAttribute('aria-pressed', 'false')

  resposta = { ...resposta, atual: chamada('2-b', 'N014', 'Consultório 2') }
  await passar(3000 + 1300)

  expect(falado).toEqual([])
})
