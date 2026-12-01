import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'

import AreaLogada from './componentes/AreaLogada.jsx'
import Painel from './componentes/Painel.jsx'
import SoAdmin from './componentes/SoAdmin.jsx'
import Configuracoes from './paginas/Configuracoes.jsx'
import EditarPaciente from './paginas/EditarPaciente.jsx'
import Locais from './paginas/Locais.jsx'
import MinhaSenha from './paginas/MinhaSenha.jsx'
import NovoPaciente from './paginas/NovoPaciente.jsx'
import Pacientes from './paginas/Pacientes.jsx'
import Relatorio from './paginas/Relatorio.jsx'
import RelatorioPeriodo from './paginas/RelatorioPeriodo.jsx'
import Usuarios from './paginas/Usuarios.jsx'
import { SessaoProvider } from './sessao.jsx'

/**
 * As "rotas" do React: qual tela aparece para cada endereço.
 *
 * Diferente do Flask, trocar de tela aqui NÃO recarrega a página:
 * o React Router só troca o componente desenhado (por isso é rápido).
 */
// "/app/" -> "/app": o começo de todos os endereços do React.
// Com ele, <Link to="/pacientes"> leva para /app/pacientes.
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '')

export default function App() {
  return (
    <SessaoProvider>
      <BrowserRouter basename={BASE}>
        <Routes>
          {/* A TV não pede login (igual ao /painel do Flask) */}
          <Route path="/painel" element={<Painel />} />

          {/* Tudo aqui dentro só aparece para quem está logado */}
          <Route element={<AreaLogada />}>
            <Route path="/pacientes" element={<Pacientes />} />
            <Route path="/pacientes/novo" element={<NovoPaciente />} />
            {/* :id = pedaço variável (o EditarPaciente lê com useParams) */}
            <Route path="/pacientes/:id/editar" element={<EditarPaciente />} />
            <Route path="/relatorio" element={<Relatorio />} />
            <Route path="/relatorio/periodo" element={<RelatorioPeriodo />} />
            <Route path="/minha-senha" element={<MinhaSenha />} />

            {/* Portaria dentro da portaria: além de logado, precisa ser admin */}
            <Route element={<SoAdmin />}>
              <Route path="/locais" element={<Locais />} />
              <Route path="/usuarios" element={<Usuarios />} />
              <Route path="/configuracoes" element={<Configuracoes />} />
            </Route>
          </Route>

          {/* Qualquer outro endereço vai para a lista de pacientes */}
          <Route path="*" element={<Navigate to="/pacientes" replace />} />
        </Routes>
      </BrowserRouter>
    </SessaoProvider>
  )
}
