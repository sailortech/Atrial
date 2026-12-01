import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { vozFalsa } from '../testes/vozFalsa.js'
import useVoz, { fraseDaChamada } from './useVoz.js'

let falado
beforeEach(() => {
  falado = vozFalsa()
  vi.useFakeTimers() // controla o "atraso" da fala sem esperar de verdade
})
afterEach(() => {
  vi.useRealTimers()
  localStorage.clear()
})

// ---------- A frase ----------

const chamada = (extra) => ({ senha: 'N014', nome: 'Ana L.', local: 'Consultório 2', de_novo: false, ...extra })

it('a senha sem os zeros da frente, e o local', () => {
  expect(fraseDaChamada(chamada())).toBe('Senha N 14. Consultório 2.')
  expect(fraseDaChamada(chamada({ senha: 'U001' }))).toBe('Senha U 1. Consultório 2.')
  expect(fraseDaChamada(chamada({ senha: 'P120' }))).toBe('Senha P 120. Consultório 2.')
})

it('chamar de novo diz "novamente"', () => {
  expect(fraseDaChamada(chamada({ de_novo: true }))).toBe('Senha N 14, novamente. Consultório 2.')
})

it('paciente antigo, sem senha, é chamado pelo nome abreviado', () => {
  // "Ana L." já termina em ponto: sem ponto duplicado
  expect(fraseDaChamada(chamada({ senha: null }))).toBe('Ana L. Consultório 2.')
  expect(fraseDaChamada(chamada({ senha: null, nome: 'Ana' }))).toBe('Ana. Consultório 2.')
})

it('sem local (chamada antiga): só a senha', () => {
  expect(fraseDaChamada(chamada({ local: null }))).toBe('Senha N 14.')
})

// ---------- O hook ----------

it('antes do clique de ativar, não fala nada', () => {
  const { result } = renderHook(() => useVoz())

  act(() => result.current.falar('Teste'))
  act(() => vi.runAllTimers())

  expect(falado).toEqual([])
})

it('depois de ativar, fala (depois do atraso pedido)', () => {
  const { result } = renderHook(() => useVoz())
  act(() => result.current.ativar())

  act(() => result.current.falar('Senha N 14.', { atraso: 1300 }))
  act(() => vi.advanceTimersByTime(1299))
  expect(falado).toEqual([])          // ainda tocando o "plim-plom"

  act(() => vi.advanceTimersByTime(1))
  expect(falado).toEqual(['Senha N 14.'])
})

it('desligada: não fala, e a escolha fica guardada neste navegador', () => {
  const { result } = renderHook(() => useVoz())
  act(() => result.current.ativar())

  act(() => result.current.alternar())
  act(() => result.current.falar('Teste'))
  act(() => vi.runAllTimers())

  expect(result.current.ligada).toBe(false)
  expect(falado).toEqual([])
  expect(localStorage.getItem('atrial-voz')).toBe('desligada')

  // Abrindo o painel de novo, continua desligada
  expect(renderHook(() => useVoz()).result.current.ligada).toBe(false)
})
