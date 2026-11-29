import { useEffect, useState } from 'react'

import { api } from '../api.js'
import { useSessao } from '../sessao.jsx'

/**
 * Busca os números de um relatório. Recebe o endereço inteiro da API:
 *   useRelatorio('/api/relatorio?dia=2026-11-18')
 *   useRelatorio('/api/relatorio/periodo?inicio=...&fim=...')
 * (data vazia = o servidor escolhe: hoje, ou os últimos 7 dias)
 *
 * Devolve { dados, erro, carregando }. Enquanto troca de dia/período,
 * os dados ANTIGOS continuam na tela (carregando = true): assim a
 * página não "pisca" vazia a cada clique.
 */
export default function useRelatorio(endereco) {
  const { atualizar: atualizarSessao } = useSessao()

  const [dados, setDados] = useState(null)
  const [erro, setErro] = useState(null)
  // De qual endereço vieram os dados na tela (para saber se está carregando)
  const [enderecoCarregado, setEnderecoCarregado] = useState(null)

  useEffect(() => {
    let ignorar = false // endereço mudou antes da resposta chegar? descarta

    api.get(endereco)
      .then((resposta) => {
        if (ignorar) return
        setDados(resposta)
        setErro(null)
        setEnderecoCarregado(endereco)
      })
      .catch((e) => {
        if (ignorar) return
        if (e.status === 401 || e.status === 403) atualizarSessao()
        else setErro(e.message)
      })

    return () => { ignorar = true }
  }, [endereco, atualizarSessao])

  // "Estado derivado": não precisa de um useState só para isso
  const carregando = enderecoCarregado !== endereco

  return { dados, erro, carregando }
}
