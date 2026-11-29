/**
 * Texto da comparação com o período anterior, para os cartões:
 *   textoDaVariacao(12)          -> '↑ 12 vs. anterior'
 *   textoDaVariacao(-3, ' min')  -> '↓ 3 min vs. anterior'
 *   textoDaVariacao(0)           -> 'igual ao anterior'
 *   textoDaVariacao(null)        -> 'sem dados antes'
 *
 * A seta diz só para onde o número foi; não pinta de verde ou vermelho.
 * "Chegaram mais pacientes" não é bom nem ruim, e até uma espera menor
 * pode ter outra explicação (um dia de pouco movimento). Quem lê decide.
 */
export function textoDaVariacao(diferenca, unidade = '') {
  if (diferenca === null || diferenca === undefined) return 'sem dados antes'
  if (diferenca === 0) return 'igual ao anterior'
  const seta = diferenca > 0 ? '↑' : '↓'
  return `${seta} ${Math.abs(diferenca)}${unidade} vs. anterior`
}
