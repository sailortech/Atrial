import { expect, it } from 'vitest'

import { atalhosDePeriodo, diaComSemana, passoDoEixo, somarDias } from './datas.js'

it('somar dias atravessa o fim do mês e do ano', () => {
  expect(somarDias('2026-11-30', 1)).toBe('2026-12-01')
  expect(somarDias('2027-01-01', -1)).toBe('2026-12-31')
  expect(somarDias('2028-03-01', -1)).toBe('2028-02-29') // bissexto
})

it('o dia da semana não escorrega para o dia anterior (fuso do Brasil)', () => {
  // 16/11/2026 é uma segunda-feira
  expect(diaComSemana('2026-11-16')).toBe('seg 16/11')
  expect(diaComSemana('2026-11-22')).toBe('dom 22/11')
})

it('atalhos de período a partir de hoje', () => {
  const atalhos = Object.fromEntries(
    atalhosDePeriodo('2026-03-10').map((a) => [a.nome, [a.inicio, a.fim]]),
  )

  expect(atalhos['Últimos 7 dias']).toEqual(['2026-03-04', '2026-03-10'])
  expect(atalhos['Últimos 30 dias']).toEqual(['2026-02-09', '2026-03-10'])
  expect(atalhos['Este mês']).toEqual(['2026-03-01', '2026-03-10'])
  expect(atalhos['Mês passado']).toEqual(['2026-02-01', '2026-02-28'])
})

it('mês passado de janeiro é dezembro do ano anterior', () => {
  const mesPassado = atalhosDePeriodo('2027-01-15').find((a) => a.nome === 'Mês passado')
  expect([mesPassado.inicio, mesPassado.fim]).toEqual(['2026-12-01', '2026-12-31'])
})

it('datas do eixo: todas quando cabem, uma a cada 3 com 30 dias', () => {
  expect(passoDoEixo(7)).toBe(1)
  expect(passoDoEixo(14)).toBe(1)
  expect(passoDoEixo(30)).toBe(3)
  expect(passoDoEixo(366)).toBe(27)
})
