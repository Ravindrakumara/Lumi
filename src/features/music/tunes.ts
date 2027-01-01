/** Soft endless tunes, made in the browser: no sound files to download, and
 * nothing that belongs to somebody else. */

export type TuneKey = "none" | "sunrise" | "garden" | "meadow" | "river" | "sunset" | "lullaby" | "stars" | "waves";

export const TUNES: { value: TuneKey; label: string }[] = [
  { value: "sunrise", label: "Sunrise: a slow harp" },
  { value: "garden", label: "Garden: small bells" },
  { value: "meadow", label: "Meadow: a warm guitar" },
  { value: "river", label: "River: a quiet piano" },
  { value: "sunset", label: "Sunset: long soft strings" },
  { value: "lullaby", label: "Lullaby: a music box" },
  { value: "stars", label: "Stars: a few high notes" },
  { value: "waves", label: "Waves: the sea" },
  { value: "none", label: "No music" },
];

/** One instrument: how loud each overtone is, and how the note begins and ends. */
interface Voice {
  overtones: [times: number, loud: number][];
  attack: number;
  ring: number;
  loud: number;
}

const VOICES = {
  harp: { overtones: [[1, 1], [2, 0.35], [3, 0.12], [4, 0.05]], attack: 0.008, ring: 2.6, loud: 0.2 },
  bell: { overtones: [[1, 1], [2.76, 0.25], [5.4, 0.08]], attack: 0.004, ring: 3.4, loud: 0.13 },
  guitar: { overtones: [[1, 1], [2, 0.5], [3, 0.25], [4, 0.1]], attack: 0.01, ring: 1.9, loud: 0.17 },
  piano: { overtones: [[1, 1], [2, 0.3], [3, 0.1], [4, 0.04]], attack: 0.012, ring: 3, loud: 0.2 },
  box: { overtones: [[1, 1], [3, 0.18], [6.2, 0.06]], attack: 0.003, ring: 2.2, loud: 0.14 },
} satisfies Record<string, Voice>;

interface Tune {
  voice?: keyof typeof VOICES;
  /** Seconds between two possible notes. */
  beat: number;
  /** Notes in one bar; each chord lasts one bar. */
  bar: number;
  /** MIDI notes; the lowest is the bass. */
  chords: number[][];
  /** Which beats play: 1 always, 0 never. */
  chance: number[];
  /** Octaves above the chord for the melody. */
  up: number;
  /** How loud the soft chord behind the melody is. */
  pad: number;
  sea?: number;
}

const SONGS: Record<Exclude<TuneKey, "none">, Tune> = {
  sunrise: { voice: "harp", beat: 0.46, bar: 8, chords: [[48, 60, 64, 67, 71], [45, 57, 60, 64, 67], [41, 57, 60, 65, 69], [43, 59, 62, 67, 69]], chance: [1, 0.8, 0.9, 0.6, 0.9, 0.7, 0.8, 0.3], up: 0, pad: 0.5 },
  garden: { voice: "bell", beat: 0.75, bar: 8, chords: [[43, 62, 67, 71, 74], [48, 64, 67, 72, 76], [40, 64, 67, 71, 76], [50, 62, 66, 69, 74]], chance: [0.9, 0.2, 0.6, 0.3, 0.7, 0.2, 0.5, 0.1], up: 0, pad: 0.6 },
  meadow: { voice: "guitar", beat: 0.38, bar: 8, chords: [[50, 57, 62, 66, 69], [47, 59, 62, 66, 71], [43, 59, 62, 67, 71], [45, 57, 61, 64, 69]], chance: [1, 0.7, 0.8, 0.7, 0.9, 0.7, 0.8, 0.5], up: 0, pad: 0.3 },
  river: { voice: "piano", beat: 0.62, bar: 8, chords: [[41, 57, 60, 64, 67], [38, 57, 60, 65, 69], [46, 58, 62, 65, 69], [48, 58, 62, 64, 67]], chance: [1, 0.3, 0.7, 0.5, 0.8, 0.3, 0.6, 0.2], up: 0, pad: 0.45 },
  sunset: { beat: 1, bar: 8, chords: [[46, 58, 62, 65, 69], [43, 58, 62, 65, 67], [39, 58, 63, 67, 70], [41, 57, 60, 65, 67]], chance: [0], up: 0, pad: 1 },
  lullaby: { voice: "box", beat: 0.55, bar: 6, chords: [[48, 60, 64, 67], [41, 60, 65, 69], [48, 60, 64, 67], [43, 59, 62, 67]], chance: [1, 0.4, 0.8, 0.9, 0.4, 0.6], up: 1, pad: 0.35 },
  stars: { voice: "bell", beat: 1.1, bar: 8, chords: [[45, 57, 60, 64, 67], [41, 57, 60, 64, 69], [48, 55, 60, 64, 67], [43, 55, 59, 62, 69]], chance: [0.6, 0.15, 0.35, 0.2, 0.45, 0.1, 0.3, 0.1], up: 1, pad: 0.8 },
  waves: { beat: 1, bar: 8, chords: [[45, 57, 64]], chance: [0], up: 0, pad: 0, sea: 0.5 },
};

const hertz = (note: number) => 440 * 2 ** ((note - 69) / 12);

function pluck(to: AudioNode, voice: Voice, note: number, at: number, strength: number) {
  const { context } = to;
  for (const [times, loud] of voice.overtones) {
    const sound = context.createOscillator();
    const shape = context.createGain();
    const ring = voice.ring / (1 + (times - 1) * 0.35);
    sound.frequency.value = hertz(note) * times;
    shape.gain.setValueAtTime(0, at);
    shape.gain.linearRampToValueAtTime(voice.loud * loud * strength, at + voice.attack);
    shape.gain.exponentialRampToValueAtTime(0.0001, at + ring);
    sound.connect(shape).connect(to);
    sound.start(at);
    sound.stop(at + ring + 0.05);
  }
}

/** A soft chord that comes and goes like breathing. */
function pad(to: AudioNode, chord: number[], at: number, long: number, loud: number) {
  const { context } = to;
  const soft = context.createBiquadFilter();
  const shape = context.createGain();
  soft.type = "lowpass";
  soft.frequency.value = 700;
  shape.gain.setValueAtTime(0, at);
  shape.gain.linearRampToValueAtTime(loud * 0.05, at + long * 0.4);
  shape.gain.linearRampToValueAtTime(0, at + long * 1.35);
  soft.connect(shape).connect(to);
  for (const note of chord) {
    for (const off of [-4, 4]) {
      const sound = context.createOscillator();
      sound.type = "triangle";
      sound.frequency.value = hertz(note);
      sound.detune.value = off;
      sound.connect(soft);
      sound.start(at);
      sound.stop(at + long * 1.4);
    }
  }
}

function noise(context: BaseAudioContext, seconds: number, shape: (part: number) => number) {
  const buffer = context.createBuffer(2, Math.ceil(seconds * context.sampleRate), context.sampleRate);
  for (const side of [0, 1]) {
    const data = buffer.getChannelData(side);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * shape(i / data.length);
  }
  return buffer;
}

/** One wave that rolls in and out. */
function wave(to: AudioNode, sand: AudioBuffer, at: number, long: number, loud: number) {
  const { context } = to;
  const water = context.createBufferSource();
  const tone = context.createBiquadFilter();
  const shape = context.createGain();
  water.buffer = sand;
  water.loop = true;
  tone.type = "lowpass";
  tone.frequency.setValueAtTime(250, at);
  tone.frequency.linearRampToValueAtTime(1100, at + long * 0.45);
  tone.frequency.linearRampToValueAtTime(250, at + long * 1.3);
  shape.gain.setValueAtTime(0, at);
  shape.gain.linearRampToValueAtTime(loud, at + long * 0.45);
  shape.gain.linearRampToValueAtTime(0, at + long * 1.3);
  water.connect(tone).connect(shape).connect(to);
  water.start(at);
  water.stop(at + long * 1.35);
}

/** Writes one bar of a tune into the sound line, beginning at `at`. Returns its length. */
export function writeBar(to: AudioNode, key: Exclude<TuneKey, "none">, bar: number, at: number, sand?: AudioBuffer): number {
  const song = SONGS[key];
  const chord = song.chords[bar % song.chords.length];
  const long = song.beat * song.bar;
  if (song.pad) pad(to, chord, at, long, song.pad);
  if (song.sea && sand) wave(to, sand, at, long, song.sea * (0.7 + Math.random() * 0.3));
  if (song.voice) {
    const voice = VOICES[song.voice];
    let last = -1;
    for (let i = 0; i < song.bar; i++) {
      if (Math.random() > song.chance[i % song.chance.length]) continue;
      // The bass begins the bar; then the notes of the chord, never the same one twice.
      let pick = i === 0 ? 0 : 1 + Math.floor(Math.random() * (chord.length - 1));
      if (pick === last) pick = 1 + (pick % (chord.length - 1));
      last = pick;
      const human = Math.random() * 0.02;
      pluck(to, voice, chord[pick] + (pick ? 12 * song.up : 0), at + i * song.beat + human, 0.65 + Math.random() * 0.35);
    }
  }
  return long;
}

/** The room the music plays in: a part of it comes back as a soft echo. */
export function makeRoom(context: BaseAudioContext) {
  const into = context.createGain();
  const out = context.createGain();
  const hall = context.createConvolver();
  const wet = context.createGain();
  hall.buffer = noise(context, 2.6, (part) => (1 - part) ** 3);
  wet.gain.value = 0.35;
  into.connect(out);
  into.connect(hall).connect(wet).connect(out);
  return { into, out };
}

const FADE = 2.5;
let context: AudioContext | null = null;

/** A browser only plays sound after the learner has pressed something. */
export function wakeSound() {
  context ??= new AudioContext();
  if (context.state === "suspended") void context.resume();
}

/** Starts a tune. Call the answer to let it fade away. */
export function playTune(key: TuneKey, volume: number): () => void {
  if (key === "none" || !volume) return () => {};
  wakeSound();
  const sound = context!;
  const { into, out } = makeRoom(sound);
  const sand = SONGS[key].sea ? noise(sound, 3, () => 1) : undefined;
  out.gain.setValueAtTime(0, sound.currentTime);
  out.gain.linearRampToValueAtTime(2.2 * (volume / 100) ** 1.5, sound.currentTime + FADE);
  out.connect(sound.destination);
  let bar = 0;
  let next = sound.currentTime + 0.1;
  const write = () => {
    // A page that slept must not catch up with all the bars it missed.
    if (next < sound.currentTime) next = sound.currentTime + 0.1;
    while (next < sound.currentTime + 1.5) next += writeBar(into, key, bar++, next, sand);
  };
  write();
  const timer = setInterval(write, 500);
  return () => {
    clearInterval(timer);
    out.gain.cancelScheduledValues(sound.currentTime);
    out.gain.setTargetAtTime(0, sound.currentTime, 0.35);
    setTimeout(() => out.disconnect(), 2500);
  };
}
