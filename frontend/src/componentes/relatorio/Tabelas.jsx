import Prioridade from '../pacientes/Prioridade.jsx'

/*
 * As tabelas que aparecem igualzinhas no relatório do dia e no do
 * período. Um arquivo com DUAS exportações com nome (export function),
 * em vez de um "export default": importa-se com chaves,
 *   import { TabelaPorLocal, TabelaPorPrioridade } from './Tabelas.jsx'
 */

export function TabelaPorPrioridade({ linhas }) {
  return (
    <section>
      <h3>Por prioridade</h3>
      <table>
        <thead>
          <tr><th>Prioridade</th><th>Chegaram</th><th>Chamados</th><th>Espera média</th></tr>
        </thead>
        <tbody>
          {linhas.map((l) => (
            <tr key={l.prioridade}>
              <td><Prioridade valor={l.prioridade} /></td>
              <td>{l.chegaram}</td>
              <td>{l.chamados}</td>
              <td>{l.espera_media}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

export function TabelaPorLocal({ linhas }) {
  return (
    <section>
      <h3>Por local</h3>
      <table>
        <thead>
          <tr><th>Local</th><th>Atendimentos concluídos</th><th>Duração média</th></tr>
        </thead>
        <tbody>
          {linhas.map((l) => (
            <tr key={l.local}>
              <td>{l.local}</td>
              <td>{l.atendidos}</td>
              <td>{l.duracao_media}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
