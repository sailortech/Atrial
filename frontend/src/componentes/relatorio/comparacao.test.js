import { expect, it } from 'vitest'

import { textoDaVariacao } from './comparacao.js'

it('subiu, desceu, ficou igual', () => {
  expect(textoDaVariacao(12)).toBe('↑ 12 vs. anterior')
  expect(textoDaVariacao(-3, ' min')).toBe('↓ 3 min vs. anterior') // sem o sinal de menos
  expect(textoDaVariacao(0, ' min')).toBe('igual ao anterior')
})

it('sem número antes não inventa comparação', () => {
  expect(textoDaVariacao(null, ' min')).toBe('sem dados antes')
})
