import { useEffect, useState } from 'react'

import { useSessao } from '../../sessao.jsx'

const formatar = (momento) =>
  momento.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

/**
 * "Emitido em 29/11/2026, 14:32 por Ana": só aparece no papel
 * (classe so-impressao). Uma folha impressa sai da tela e fica
 * solta numa pasta; sem isso, ninguém sabe de quando ela é.
 *
 * O horário é o do momento da IMPRESSÃO, e não o de quando a página
 * abriu: o evento beforeprint avisa e o horário é atualizado.
 */
export default function RodapeDeImpressao() {
  const { usuario } = useSessao()
  const [momento, setMomento] = useState(() => new Date())

  useEffect(() => {
    const atualizar = () => setMomento(new Date())
    window.addEventListener('beforeprint', atualizar)
    // Limpeza: a página saiu da tela? Para de ouvir o evento
    return () => window.removeEventListener('beforeprint', atualizar)
  }, [])

  return (
    <p className="so-impressao rodape-de-impressao">
      Atrial · emitido em {formatar(momento)}
      {usuario && ` por ${usuario.nome}`}
    </p>
  )
}
