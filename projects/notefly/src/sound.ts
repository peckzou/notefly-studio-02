let context: AudioContext | undefined
export function unlock() {
  if (typeof AudioContext === 'undefined') return
  try {
    context ??= new AudioContext()
    if (context.state === 'suspended') void context.resume().catch(() => {})
  } catch { /* The game stays playable with audio disabled. */ }
}

// Tapered overtones emulate a small struck keyboard, tuned to A4 = 440 Hz.
export function play(midi: number, delay = 0, duration = 0.82) {
  const ctx = context
  if (!ctx) return
  const at = ctx.currentTime + delay
  const hz = 440 * 2 ** ((midi - 69) / 12)
  const partials = [1, .46, .23, .13, .05, .05, .034]
  partials.forEach((level, i) => {
    const wave = ctx.createOscillator()
    const gain = ctx.createGain()
    const peak = .17 * level
    const length = duration / (1 + i * .48)
    wave.frequency.value = hz * (i+1) * (1 + i*i*.00009)
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(peak, at + .006)
    gain.gain.exponentialRampToValueAtTime(peak*.31, at + length*.22)
    gain.gain.exponentialRampToValueAtTime(.00001, at + length)
    wave.connect(gain).connect(ctx.destination)
    wave.start(at)
    wave.stop(at + length + .01)
  })
}
