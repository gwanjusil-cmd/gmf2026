export function synthMelody(notes: Array<[number, number]>, bpm = 132): Blob {
  const sampleRate = 22050
  const samples: number[] = []
  for (const [frequency, beats] of notes) {
    const count = Math.max(1, Math.floor((sampleRate * beats * 60) / bpm))
    for (let index = 0; index < count; index += 1) {
      const time = index / sampleRate
      const attack = Math.min(1, index / 180)
      const release = Math.min(1, (count - index) / 500)
      const envelope = attack * release
      const tone = Math.sin(2 * Math.PI * frequency * time)
      const overtone = Math.sin(2 * Math.PI * frequency * 2 * time) * 0.18
      samples.push((tone + overtone) * envelope * 0.55)
    }
  }
  return encodeWav(samples, sampleRate)
}

export function encodeWav(samples: number[], sampleRate: number): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2)
  const view = new DataView(buffer)
  writeText(view, 0, 'RIFF')
  view.setUint32(4, 36 + samples.length * 2, true)
  writeText(view, 8, 'WAVE')
  writeText(view, 12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  writeText(view, 36, 'data')
  view.setUint32(40, samples.length * 2, true)
  for (let index = 0; index < samples.length; index += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[index] ?? 0))
    view.setInt16(44 + index * 2, Math.round(clamped * 32767), true)
  }
  return new Blob([buffer], { type: 'audio/wav' })
}

function writeText(view: DataView, offset: number, text: string): void {
  for (let index = 0; index < text.length; index += 1) {
    view.setUint8(offset + index, text.charCodeAt(index))
  }
}
