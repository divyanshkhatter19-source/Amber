import * as Tone from 'tone'

let hum: Tone.Oscillator | null = null
let ping: Tone.PolySynth | null = null
let muted = false

export const setMuted = (m: boolean) => {
  muted = m
  Tone.getDestination().mute = m
}
export const isMuted = () => muted

export async function unlock() {
  await Tone.start()
  if (!ping) ping = new Tone.PolySynth(Tone.Synth, { envelope: { attack: 0.005, decay: 0.3, sustain: 0, release: 0.4 } }).toDestination()
}

export function humStart() {
  if (hum) return
  hum = new Tone.Oscillator(60, 'sawtooth').toDestination()
  hum.volume.value = -22
  hum.start()
}
export function humSet(p: number) {
  hum?.frequency.rampTo(60 + p * 420, 0.05)
  if (hum) hum.volume.rampTo(-22 + p * 10, 0.05)
}
export function humStop() {
  hum?.stop()
  hum?.dispose()
  hum = null
}

// The bond "snap" when H–H forms
export function bondSnap() {
  const s = new Tone.MembraneSynth().toDestination()
  s.triggerAttackRelease('C1', '8n')
  ping?.triggerAttackRelease(['C5', 'G5', 'E6'], '8n')
}

export function note(f: number) {
  ping?.triggerAttackRelease(f, '16n')
}

// ---- Genesis score: a drone + riser that climbs for `dur` seconds ----
type Score = { nodes: { dispose: () => void; stop?: () => void }[]; vols: Tone.Volume[] }
let score: Score | null = null

export function musicStart(dur: number) {
  const lp = new Tone.Filter(180, 'lowpass').toDestination()
  const oscs = [new Tone.Oscillator(55, 'sawtooth'), new Tone.Oscillator(82.4, 'triangle'), new Tone.Oscillator(110, 'sine')]
  oscs.forEach((o, i) => { o.connect(lp); o.volume.value = -34; o.start(); o.volume.rampTo([-14, -16, -18][i], dur); o.frequency.rampTo([110, 164.8, 220][i], dur) })
  lp.frequency.rampTo(5200, dur)
  const hp = new Tone.Filter(300, 'highpass').toDestination()
  const noise = new Tone.Noise('pink').connect(hp)
  noise.volume.value = -44; noise.start(); noise.volume.rampTo(-22, dur); hp.frequency.rampTo(9000, dur)
  score = { nodes: [...oscs, noise, lp, hp], vols: [] }
}
export function musicStage(i: number) {
  ping?.triggerAttackRelease(['A3', 'E4', 'A4', 'C5', 'E5'][i] ?? 'E5', '2n')
}
export function musicBoom() {
  const s = new Tone.MembraneSynth().toDestination()
  s.triggerAttackRelease('A0', '2n')
  ping?.triggerAttackRelease(['A3', 'E4', 'A4', 'C#5', 'E5', 'A5'], '1n')
  if (score) { const n = score.nodes; setTimeout(() => n.forEach((x) => { x.stop?.(); x.dispose() }), 1800) ; score = null }
}
export function musicStop() {
  if (!score) return
  const n = score.nodes; score = null
  n.forEach((x) => x.stop?.()); n.forEach((x) => x.dispose())
}

// ---- Intro score: dissonant drone for the problem, a riser for the vortex, a bloom for the reveal ----
type Intro = { o: Tone.Oscillator[]; nz: Tone.Noise; lp: Tone.Filter; bp: Tone.Filter }
let intro: Intro | null = null
export function introStart() {
  const lp = new Tone.Filter(700, 'lowpass').toDestination()
  const o = [new Tone.Oscillator(55, 'sawtooth'), new Tone.Oscillator(58.27, 'sawtooth')]
  o.forEach((x) => { x.connect(lp); x.volume.value = -36; x.start(); x.volume.rampTo(-20, 3) })
  const bp = new Tone.Filter(2200, 'bandpass').toDestination()
  const nz = new Tone.Noise('white').connect(bp)
  nz.volume.value = -40; nz.start(); nz.volume.rampTo(-30, 4)
  intro = { o, nz, lp, bp }
}
export function introSlam(hi = false) {
  const m = new Tone.MembraneSynth().toDestination(); m.volume.value = -6
  m.triggerAttackRelease(hi ? 'G1' : 'C1', '8n'); setTimeout(() => m.dispose(), 1500)
  ping?.triggerAttackRelease(hi ? ['F#5'] : ['C#6', 'G6'], '32n')
}
export function introSuck(dur: number) {
  if (!intro) return
  intro.o.forEach((x, i) => { x.frequency.rampTo(i ? 466 : 440, dur); x.volume.rampTo(-12, dur) })
  intro.lp.frequency.rampTo(9000, dur); intro.bp.frequency.rampTo(9000, dur); intro.nz.volume.rampTo(-14, dur)
}
export function introStop() {
  if (!intro) return
  const k = intro; intro = null
  ;[...k.o, k.nz].forEach((x) => x.stop()); [...k.o, k.nz, k.lp, k.bp].forEach((x) => x.dispose())
}
export function introBurst() {
  introStop()
  const m = new Tone.MembraneSynth().toDestination(); m.triggerAttackRelease('A0', '1n'); setTimeout(() => m.dispose(), 3000)
  ping?.triggerAttackRelease(['A3', 'E4', 'A4', 'C#5', 'E5'], '1n')
  ;['A5', 'C#6', 'E6', 'A6'].forEach((n, i) => setTimeout(() => ping?.triggerAttackRelease(n, '16n'), 300 + i * 140))
}

// A warm reverb pad under Act 3 that fades slowly after the hand-off, so the music never cuts out.
let pad: { s: Tone.PolySynth; rv: Tone.Reverb } | null = null
export function introPad() {
  const rv = new Tone.Reverb({ decay: 7, wet: 0.55 }).toDestination()
  const s = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'triangle' }, envelope: { attack: 1.2, decay: 0.6, sustain: 0.8, release: 5 } }).connect(rv)
  s.volume.value = -20; s.triggerAttack(['A2', 'E3', 'A3', 'C#4', 'E4', 'B4'])
  pad = { s, rv }
}
export function introPadOut(sec = 4) {
  if (!pad) return
  const p = pad; pad = null
  p.s.volume.rampTo(-50, sec); p.s.releaseAll(Tone.now() + sec * 0.4)
  setTimeout(() => { p.s.dispose(); p.rv.dispose() }, (sec + 6) * 1000)
}
export function introLand() { ping?.triggerAttackRelease(['E5', 'A5', 'C#6'], '2n') }

// a short filtered-noise whoosh, panned to the side the caption flies in from
export function introWhoosh(pan = 0) {
  const f = new Tone.Filter(300, 'bandpass').toDestination(); f.Q.value = 1.4
  const p = new Tone.Panner(Math.max(-1, Math.min(1, pan * 0.8))).connect(f)
  const n = new Tone.Noise('white').connect(p), now = Tone.now()
  n.volume.value = -24; n.start(now)
  f.frequency.setValueAtTime(260, now); f.frequency.exponentialRampToValueAtTime(4200, now + 0.3)
  n.volume.rampTo(-60, 0.42); n.stop(now + 0.5)
  setTimeout(() => { n.dispose(); p.dispose(); f.dispose() }, 900)
}

// glass: a bright tick as a crack runs, and a full shatter (noise sweep plus a spray of metallic pings)
export function glassCrack(k = 1) {
  const f = new Tone.Filter(2600 + k * 1400, 'highpass').toDestination()
  const n = new Tone.Noise('white').connect(f), now = Tone.now()
  n.volume.value = -22; n.start(now); n.stop(now + 0.07)
  const m = new Tone.MetalSynth({ envelope: { attack: 0.001, decay: 0.25, release: 0.1 }, harmonicity: 5.1, modulationIndex: 24, resonance: 5200, octaves: 1.2 }).toDestination()
  m.volume.value = -30; m.triggerAttackRelease(900 + k * 400, '32n', now)
  setTimeout(() => { n.dispose(); f.dispose(); m.dispose() }, 900)
}
export function glassShatter() {
  const f = new Tone.Filter(6000, 'bandpass').toDestination(); f.Q.value = 0.8
  const n = new Tone.Noise('white').connect(f), now = Tone.now()
  n.volume.value = -14; n.start(now)
  f.frequency.setValueAtTime(7000, now); f.frequency.exponentialRampToValueAtTime(900, now + 0.7)
  n.volume.rampTo(-60, 0.8); n.stop(now + 0.9)
  const m = new Tone.MetalSynth({ envelope: { attack: 0.001, decay: 0.5, release: 0.2 }, harmonicity: 5.1, modulationIndex: 30, resonance: 6000, octaves: 1.5 }).toDestination()
  m.volume.value = -28
  for (let i = 0; i < 9; i++) m.triggerAttackRelease(700 + Math.random() * 2400, '32n', now + 0.02 + i * (0.04 + Math.random() * 0.06))
  setTimeout(() => { n.dispose(); f.dispose(); m.dispose() }, 2000)
}
