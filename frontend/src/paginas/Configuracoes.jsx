import { useEffect, useState } from 'react'

import { api } from '../api.js'
import ErroDoCampo from '../componentes/ErroDoCampo.jsx'
import Mensagem from '../componentes/Mensagem.jsx'
import Prioridade from '../componentes/pacientes/Prioridade.jsx'
import { marcarErro } from '../formularios.js'

/**
 * Configurações (só administração): por enquanto, os limites de
 * espera de cada prioridade, que acendem o aviso "acima de X min" na
 * fila de pacientes.
 */
export default function Configuracoes() {
  // [{ prioridade: 'Urgente', minutos: 10 }, ...] como veio do servidor
  const [limites, setLimites] = useState(null)
  const [maximo, setMaximo] = useState(null)
  // O que está nos campos: TEXTO ({ Urgente: '10', ... }), porque a
  // pessoa pode apagar o campo ou digitar algo errado no meio do caminho
  const [valores, setValores] = useState({})
  const [erros, setErros] = useState({})
  const [mensagem, setMensagem] = useState(null)
  const [erroAoCarregar, setErroAoCarregar] = useState(null)
  const [enviando, setEnviando] = useState(false)

  // Põe na tela o que o servidor mandou (ao abrir e depois de salvar)
  function mostrar(dados) {
    setLimites(dados.limites)
    setMaximo(dados.maximo)
    setValores(Object.fromEntries(dados.limites.map((l) => [l.prioridade, String(l.minutos)])))
  }

  useEffect(() => {
    api.get('/api/limites-de-espera')
      .then(mostrar)
      .catch((e) => setErroAoCarregar(e.message))
  }, [])

  async function salvar(evento) {
    evento.preventDefault()
    setEnviando(true)
    // "30" vira 30; o resto vai como está e o SERVIDOR diz o que há de
    // errado (assim a regra fica num lugar só: validar_limites no Flask)
    const corpo = Object.fromEntries(
      Object.entries(valores).map(([p, v]) => [p, /^\d+$/.test(v.trim()) ? Number(v) : v]),
    )
    try {
      const resposta = await api.put('/api/limites-de-espera', corpo)
      mostrar(resposta)
      setErros({})
      setMensagem({ tipo: 'sucesso', texto: resposta.mensagem })
    } catch (e) {
      if (e.status === 422) setErros(e.dados.erros)
      setMensagem({ tipo: 'erro', texto: e.message })
    } finally {
      setEnviando(false)
    }
  }

  if (!limites) {
    return <p className="carregando">{erroAoCarregar ?? 'Carregando...'}</p>
  }

  // Urgente esperando MAIS que Normal? Deixa salvar (quem decide é a
  // administração), mas avisa: quase sempre é engano de digitação.
  const invertido = Number(valores.Urgente) > Number(valores.Normal)

  return (
    <>
      <h2>Configurações</h2>

      <Mensagem mensagem={mensagem} aoFechar={() => setMensagem(null)} />

      <section className="formulario-estreito">
        <h3>Limites de espera</h3>
        <p className="dica">
          Quem espera na fila mais do que o limite da sua prioridade ganha o aviso
          “acima de X min” na lista de pacientes. Vale na hora, para a fila toda.
        </p>

        <form onSubmit={salvar} className="formulario" noValidate>
          {limites.map(({ prioridade }) => (
            <div key={prioridade} className="campo-limite">
              <label htmlFor={`limite-${prioridade}`}>
                <Prioridade valor={prioridade} />
              </label>
              <input
                id={`limite-${prioridade}`}
                type="number"
                inputMode="numeric"
                min={1}
                max={maximo}
                value={valores[prioridade]}
                onChange={(e) => {
                  setValores({ ...valores, [prioridade]: e.target.value })
                  // Mexeu no campo: o erro antigo dele some
                  setErros({ ...erros, [prioridade]: undefined })
                }}
                {...marcarErro(prioridade, erros)}
              />
              <span>minutos</span>
              <ErroDoCampo campo={prioridade} erros={erros} />
            </div>
          ))}

          {invertido && (
            <p className="dica aviso-limites" role="note">
              Atenção: o limite de <strong>Urgente</strong> está maior que o de{' '}
              <strong>Normal</strong>.
            </p>
          )}

          <div className="botoes">
            <button type="submit" className="principal" disabled={enviando}>
              Salvar limites
            </button>
          </div>
        </form>
      </section>
    </>
  )
}
