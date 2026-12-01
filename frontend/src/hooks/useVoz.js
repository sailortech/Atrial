import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * A voz do painel: o navegador lê a chamada em voz alta.
 *
 * Usa a "síntese de fala" que já vem no navegador (speechSynthesis),
 * sem instalar nada e sem internet: as vozes são as do próprio
 * Windows/Android da TV.
 *
 * Igual ao som, só funciona depois de um clique na página (ativar()).
 * Ligada ou desligada fica guardado neste navegador (cada TV decide).
 *
 * Devolve { disponivel, ligada, alternar, ativar, falar }.
 */

const CHAVE = 'atrial-voz'

/** "N014" -> "Senha N 14. Consultório 2." (veja useVoz.test.js) */
export function fraseDaChamada(chamada) {
  const partes = []
  const senha = chamada.senha?.match(/^([A-Z])0*(\d+)$/)
  // Sem os zeros da frente: "N 14" a voz lê "ene catorze"; "N014" ela
  // leria letra por letra, ou "ene zero catorze"
  partes.push(senha ? `Senha ${senha[1]} ${senha[2]}` : chamada.nome)
  if (chamada.de_novo) partes.push('novamente')
  let frase = partes.join(', ')
  // "Ana L." já termina em ponto: não vira "Ana L.."
  if (!frase.endsWith('.')) frase += '.'
  if (chamada.local) frase += ` ${chamada.local}.`
  return frase
}

function lerPreferencia() {
  try {
    return localStorage.getItem(CHAVE) !== 'desligada' // padrão: ligada
  } catch {
    return true
  }
}

export default function useVoz() {
  // Navegador sem síntese de fala (raro, mas existe): o botão nem aparece
  const disponivel = typeof window !== 'undefined' && 'speechSynthesis' in window
  const [ligada, setLigada] = useState(lerPreferencia)
  const ativada = useRef(false)
  const espera = useRef(null) // o setTimeout de uma fala agendada

  const falar = useCallback((texto, { atraso = 0 } = {}) => {
    if (!disponivel || !ativada.current || !ligada) return
    clearTimeout(espera.current)
    espera.current = setTimeout(() => {
      // Chamada nova "atropela" a anterior, em vez de entrar na fila
      window.speechSynthesis.cancel()
      const fala = new SpeechSynthesisUtterance(texto)
      fala.lang = 'pt-BR'
      // Prefere uma voz em português, se a TV tiver (senão, a padrão)
      const voz = window.speechSynthesis.getVoices().find((v) => v.lang?.startsWith('pt'))
      if (voz) fala.voice = voz
      fala.rate = 0.9 // um pouco mais devagar: sala de espera tem barulho
      window.speechSynthesis.speak(fala)
    }, atraso)
  }, [disponivel, ligada])

  const ativar = useCallback(() => {
    ativada.current = true // este clique é a "permissão" do navegador
  }, [])

  const alternar = useCallback(() => {
    setLigada((antes) => {
      const agora = !antes
      try {
        localStorage.setItem(CHAVE, agora ? 'ligada' : 'desligada')
      } catch {
        // sem localStorage: vale só até fechar a aba
      }
      if (!agora && disponivel) window.speechSynthesis.cancel()
      return agora
    })
  }, [disponivel])

  // Saiu da tela: nada de fala agendada "órfã"
  useEffect(() => () => clearTimeout(espera.current), [])

  return { disponivel, ligada, alternar, ativar, falar }
}
