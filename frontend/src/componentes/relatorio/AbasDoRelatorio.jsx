import { NavLink } from 'react-router-dom'

/** "Um dia | Período": troca entre os dois relatórios. */
export default function AbasDoRelatorio() {
  return (
    <nav className="abas" aria-label="Tipo de relatório">
      {/* end: em /relatorio/periodo, a aba "Um dia" NÃO fica ativa */}
      <NavLink to="/relatorio" end>Um dia</NavLink>
      <NavLink to="/relatorio/periodo">Período</NavLink>
    </nav>
  )
}
