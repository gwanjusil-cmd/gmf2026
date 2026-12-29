let context: AudioContext | null = null
let bgmNodes: { oscillator: OscillatorNode; gain: GainNode } | null = null

function getContext(): AudioContext {
  if (!context) {
    context = new AudioContext()
  }
  return context
}

export async function unlockAudio(): Promise<void> {
  const ctx = getContext()
  if (ctx.state === 'suspended') {
    await ctx.resume()
  }
}

function tone(
  frequency: number,
  duration: number,
  volume: number,
  type: OscillatorType = 'sine',
  delay = 0,
): void {
  const ctx = getContext()
  const oscillator = ctx.createOscillator()
  const gain = ctx.createGain()
  oscillator.type = type
  oscillator.frequency.value = frequency
  gain.gain.value = 0
  oscillator.connect(gain)
  gain.connect(ctx.destination)
  const start = ctx.currentTime + delay
  gain.gain.setValueAtTime(0, start)
  gain.gain.linearRampToValueAtTime(volume, start + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration)
  oscillator.start(start)
  oscillator.stop(start + duration + 0.02)
}

export function playSound(
  kind: 'correct' | 'wrong' | 'pass' | 'timeout' | 'success' | 'countdown' | 'start',
  volume: number,
): void {
  const v = Math.max(0, Math.min(1, volume)) * 0.18
  if (kind === 'correct') {
    tone(523.25, 0.12, v, 'triangle')
    tone(659.25, 0.12, v, 'triangle', 0.1)
    tone(783.99, 0.22, v, 'triangle', 0.2)
  } else if (kind === 'wrong') {
    tone(220, 0.18, v, 'sawtooth')
    tone(164.81, 0.28, v, 'sawtooth', 0.12)
  } else if (kind === 'pass') {
    tone(392, 0.12, v, 'square')
    tone(349.23, 0.16, v, 'square', 0.1)
  } else if (kind === 'timeout') {
    tone(196, 0.4, v, 'square')
  } else if (kind === 'success') {
    tone(523.25, 0.12, v, 'triangle')
    tone(659.25, 0.12, v, 'triangle', 0.1)
    tone(783.99, 0.12, v, 'triangle', 0.2)
    tone(1046.5, 0.3, v, 'triangle', 0.32)
  } else if (kind === 'countdown') {
    tone(440, 0.1, v, 'sine')
  } else {
    tone(330, 0.1, v, 'triangle')
    tone(495, 0.18, v, 'triangle', 0.1)
  }
}

export function startBgm(volume: number): void {
  stopBgm()
  const ctx = getContext()
  const oscillator = ctx.createOscillator()
  const gain = ctx.createGain()
  oscillator.type = 'sine'
  oscillator.frequency.value = 110
  gain.gain.value = Math.max(0, Math.min(1, volume)) * 0.03
  oscillator.connect(gain)
  gain.connect(ctx.destination)
  oscillator.start()
  bgmNodes = { oscillator, gain }
}

export function stopBgm(): void {
  if (!bgmNodes) return
  try {
    bgmNodes.oscillator.stop()
  } catch {
    // already stopped
  }
  bgmNodes.oscillator.disconnect()
  bgmNodes.gain.disconnect()
  bgmNodes = null
}

export function setBgmVolume(volume: number): void {
  if (!bgmNodes) return
  bgmNodes.gain.gain.value = Math.max(0, Math.min(1, volume)) * 0.03
}
