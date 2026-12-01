import { vi } from 'vitest'

/**
 * Troca a voz e o som do navegador por versões de MENTIRA (o jsdom
 * dos testes não tem nenhum dos dois). Devolve a lista do que foi
 * "falado", para o teste conferir:
 *
 *   const falado = vozFalsa()
 *   ...
 *   expect(falado).toEqual(['Senha N 14. Consultório 2.'])
 */
export function vozFalsa() {
  const falado = []

  vi.stubGlobal('SpeechSynthesisUtterance', class {
    constructor(texto) {
      this.text = texto
    }
  })
  vi.stubGlobal('speechSynthesis', {
    speak: (fala) => falado.push(fala.text),
    cancel: () => {},
    getVoices: () => [{ lang: 'pt-BR', name: 'Voz de teste' }],
  })

  // O "plim-plom" (Web Audio): só o suficiente para não quebrar
  const no = () => ({ connect: (destino) => destino ?? no() })
  vi.stubGlobal('AudioContext', class {
    currentTime = 0
    destination = {}
    createOscillator = () => ({ ...no(), frequency: {}, start() {}, stop() {} })
    createGain = () => ({ ...no(), gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} } })
  })

  return falado
}
