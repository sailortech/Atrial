/**
 * Contas com datas "AAAA-MM-DD" (o formato que a API manda).
 *
 * Cuidado clássico: new Date('2026-11-16') é meia-noite em LONDRES
 * (UTC). No Brasil (UTC-3) isso ainda é dia 15, às 21h! Por isso tudo
 * aqui usa as funções "UTC" do Date: a conta e a leitura ficam no
 * mesmo fuso, e o dia nunca escorrega para trás.
 */

const SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']

function paraData(iso) {
  const [ano, mes, dia] = iso.split('-').map(Number)
  return new Date(Date.UTC(ano, mes - 1, dia))
}

/** somarDias('2026-11-30', 1) -> '2026-12-01' (o Date vira o mês sozinho) */
export function somarDias(iso, dias) {
  const data = paraData(iso)
  data.setUTCDate(data.getUTCDate() + dias)
  return data.toISOString().slice(0, 10)
}

/** '2026-11-16' -> '16/11' */
export const diaCurto = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`

/** '2026-11-16' -> 'seg' */
export const diaDaSemana = (iso) => SEMANA[paraData(iso).getUTCDay()]

/** '2026-11-16' -> '16/11/2026' */
export const dataCompleta = (iso) => `${diaCurto(iso)}/${iso.slice(0, 4)}`

/** '2026-11-16' -> 'seg 16/11' */
export const diaComSemana = (iso) => `${diaDaSemana(iso)} ${diaCurto(iso)}`

/** '2026-11-16' -> '2026-11-01' */
export const primeiroDoMes = (iso) => `${iso.slice(0, 8)}01`

/**
 * Atalhos de período, contados a partir de "hoje" (que vem do
 * servidor: o relógio do computador da recepção pode estar errado).
 */
export function atalhosDePeriodo(hoje) {
  const inicioDoMes = primeiroDoMes(hoje)
  const fimDoMesPassado = somarDias(inicioDoMes, -1)
  return [
    { nome: 'Últimos 7 dias', inicio: somarDias(hoje, -6), fim: hoje },
    { nome: 'Últimos 30 dias', inicio: somarDias(hoje, -29), fim: hoje },
    { nome: 'Este mês', inicio: inicioDoMes, fim: hoje },
    { nome: 'Mês passado', inicio: primeiroDoMes(fimDoMesPassado), fim: fimDoMesPassado },
  ]
}

/** 12 chegadas em 5 dias -> "2,4 por dia" (vírgula, como no Brasil) */
export function porDia(total, dias) {
  const valor = (total / dias).toLocaleString('pt-BR', { maximumFractionDigits: 1 })
  return `${valor} por dia`
}

/**
 * De quantas em quantas colunas escrever a data no eixo, para caberem
 * no máximo ~14 textos (com 30 dias, uma data a cada 3 colunas).
 */
export const passoDoEixo = (colunas, maximo = 14) => Math.max(1, Math.ceil(colunas / maximo))
