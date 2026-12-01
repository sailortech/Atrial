import { Link } from 'react-router-dom'

import Prioridade from './Prioridade.jsx'

export default function TabelaFila({ pacientes }) {
  // Quem passou do limite de espera da prioridade (o servidor decide)
  const esperandoDemais = pacientes.filter((p) => p.espera_longa).length

  return (
    <section>
      <h3>
        Fila de espera ({pacientes.length})
        {esperandoDemais > 0 && (
          <span className="aviso-espera">
            {esperandoDemais === 1
              ? '1 esperando além do limite'
              : `${esperandoDemais} esperando além do limite`}
          </span>
        )}
      </h3>

      {pacientes.length === 0 ? (
        <p className="vazio">A fila está vazia.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Posição</th>
              <th>Senha</th>
              <th>Nome</th>
              <th>Prioridade</th>
              <th>Chegada</th>
              <th>Esperando há</th>
              <th>CPF</th>
              <th>Telefone</th>
            </tr>
          </thead>
          <tbody>
            {pacientes.map((p) => (
              <tr key={p.id} className={p.espera_longa ? 'espera-longa' : undefined}>
                <td>{p.posicao}º</td>
                <td className="senha">{p.senha ?? '-'}</td>
                <td>
                  {p.nome}
                  <Link to={`/pacientes/${p.id}/editar`} className="editar">editar</Link>
                </td>
                <td><Prioridade valor={p.prioridade} /></td>
                <td>{p.chegada}</td>
                <td>
                  {p.esperando_ha}
                  {/* O aviso é TEXTO, não só cor: quem não distingue o
                      vermelho (ou usa leitor de tela) também fica sabendo */}
                  {p.espera_longa && (
                    <span className="etiqueta-alerta">acima de {p.limite_de_espera} min</span>
                  )}
                </td>
                <td>{p.cpf}</td>
                <td>{p.telefone || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
