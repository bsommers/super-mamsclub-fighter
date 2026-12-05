// Short original procedural music loops (audio-kit song format): one per stage id (§4.7) plus title and select.
// Pure data, validated by test/ui/audio.test.mjs (every bar parses to 16 steps).

const D_BASIC = ['k.h.s.h.k.k.s.h.', 'k.h.s.hkk.h.s.hh'];

export const SONGS = {
  title: {
    bpm: 120, bars: 8, loop: true,
    channels: {
      lead: { wave: 'pulse', duty: 0.25, vel: 0.11, gate: 0.85, sus: 0.55, pat: ['F4:2 Bb4:2 D5:4 C5:2 Bb4:2 C5:4', 'Eb5:3 D5:1 C5:2 Bb4:2 C5:8', 'F4:2 Bb4:2 D5:4 F5:2 Eb5:2 D5:4', 'C5:2 D5:2 Bb4:12'] },
      bass: { wave: 'tri', vel: 0.24, gate: 0.9, sus: 0.8, pat: ['Bb2:4 F2:4 G2:4 D2:4', 'Eb2:4 Bb2:4 F2:8'] },
    },
    drums: { vel: 0.7, pat: ['k...s...k.k.s...'] },
  },
  select: {
    bpm: 118, bars: 4, loop: true,
    channels: {
      lead: { wave: 'pulse', duty: 0.125, vel: 0.09, gate: 0.7, sus: 0.5, pat: ['A4:2 .:2 D5:2 .:2 C5:2 A4:2 G4:4', 'F4:2 G4:2 A4:8 .:4'] },
      bass: { wave: 'tri', vel: 0.24, gate: 0.6, sus: 0.6, pat: ['D3:2 .:2 F3:2 .:2 G3:2 .:2 A3:2 .:2', 'Bb2:2 .:2 C3:2 .:2 A2:4 .:4'] },
    },
    drums: { vel: 0.55, pat: ['k.h.s.h.k.h.s.hh'] },
  },
  'pharmacy-counter': {
    bpm: 128, bars: 8, loop: true,
    channels: {
      lead: { wave: 'pulse', duty: 0.25, vel: 0.1, gate: 0.8, sus: 0.5, pat: ['G4:2 Bb4:2 C5:3 .:1 Bb4:2 G4:2 F4:2 G4:2', 'Eb4:4 .:2 F4:2 G4:4 .:4', 'G4:2 Bb4:2 C5:3 .:1 D5:2 Eb5:2 D5:2 C5:2', 'Bb4:6 .:2 G4:4 .:4'] },
      bass: { wave: 'tri', vel: 0.26, gate: 0.7, sus: 0.7, pat: ['C3:2 .:1 C3:1 G2:2 .:2 C3:2 Eb3:2 F3:2 G3:2', 'Ab2:2 .:1 Ab2:1 Eb3:2 .:2 Bb2:2 .:2 Bb2:2 D3:2'] },
    },
    drums: { vel: 0.75, pat: D_BASIC },
  },
  'loading-docks': {
    bpm: 140, bars: 8, loop: true,
    channels: {
      lead: { wave: 'pulse', duty: 0.5, vel: 0.08, gate: 0.85, sus: 0.6, pat: ['E4:3 .:1 E4:2 G4:2 A4:4 B4:4', 'C5:4 B4:2 A4:2 G4:4 .:4', 'E4:3 .:1 E4:2 G4:2 A4:2 B4:2 D5:4', 'B4:8 .:8'] },
      bass: { wave: 'pulse', duty: 0.25, vel: 0.1, gate: 0.6, sus: 0.6, pat: ['E2:1 E2:1 .:1 E2:1 G2:2 E2:2 .:2 E2:1 E2:1 D2:2 B1:2', 'C2:1 C2:1 .:1 C2:1 E2:2 C2:2 .:2 C2:1 C2:1 D2:2 B1:2'] },
    },
    drums: { vel: 0.85, pat: ['K.hkS.h.K.hkS.hk'] },
  },
  'tire-shop': {
    bpm: 150, bars: 4, loop: true,
    channels: {
      lead: { wave: 'pulse', duty: 0.25, vel: 0.1, gate: 0.8, sus: 0.5, pat: ['A4:2 C#5:2 E5:2 .:2 D5:2 C#5:2 B4:4', 'E4:2 G#4:2 B4:2 .:2 C#5:4 A4:4'] },
      bass: { wave: 'tri', vel: 0.26, gate: 0.8, sus: 0.7, pat: ['A2:2 A2:1 C#3:1 E3:2 A2:2 D3:2 D3:1 F#3:1 A3:2 D3:2', 'E2:2 E2:1 G#2:1 B2:2 E2:2 A2:2 .:2 E2:4'] },
    },
    drums: { vel: 0.8, pat: ['k.hsk.hsk.hsk.ss'] },
  },
  'food-court': {
    bpm: 132, bars: 8, loop: true,
    channels: {
      lead: { wave: 'pulse', duty: 0.125, vel: 0.1, gate: 0.75, sus: 0.5, pat: ['A4:1 C5:1 F5:2 E5:2 C5:2 D5:2 C5:2 A4:4', 'Bb4:2 D5:2 C5:2 A4:2 G4:4 .:4', 'A4:1 C5:1 F5:2 G5:2 A5:2 G5:2 F5:2 D5:4', 'E5:2 G5:2 F5:8 .:4'] },
      bass: { wave: 'tri', vel: 0.26, gate: 0.6, sus: 0.6, pat: ['F2:2 .:2 C3:2 .:2 F2:2 .:2 A2:2 C3:2', 'Bb2:2 .:2 F3:2 .:2 C3:2 .:2 E3:2 C3:2'] },
    },
    drums: { vel: 0.7, pat: ['k.h.s.hkk.h.s.h.'] },
  },
  'christmas-trees': {
    bpm: 136, bars: 8, loop: true,
    channels: {
      lead: { wave: 'tri', vel: 0.2, gate: 0.6, sus: 0.3, pat: ['D5:2 G5:2 G5:1 A5:1 G5:1 F#5:1 E5:4 E5:4', 'C5:2 E5:2 E5:1 F#5:1 E5:1 D5:1 B4:8', 'D5:2 G5:2 A5:2 B5:2 A5:2 G5:2 D5:4', 'E5:2 F#5:2 G5:8 .:4'] },
      bass: { wave: 'pulse', duty: 0.5, vel: 0.07, gate: 0.8, sus: 0.7, pat: ['G2:4 D3:4 G2:4 B2:4', 'C3:4 G2:4 D3:4 F#2:4'] },
    },
    drums: { vel: 0.6, pat: ['k.h.S.h.k.hhS.h.'] },
  },
  'rafters-rooftop': {
    bpm: 156, bars: 8, loop: true,
    channels: {
      lead: { wave: 'pulse', duty: 0.25, vel: 0.1, gate: 0.85, sus: 0.55, pat: ['D5:2 .:1 A4:1 D5:2 E5:2 F5:3 E5:1 D5:2 C5:2', 'Bb4:4 A4:2 G4:2 A4:6 .:2', 'D5:2 .:1 A4:1 D5:2 E5:2 F5:2 G5:2 A5:4', 'G5:2 F5:2 E5:2 C#5:2 D5:6 .:2'] },
      bass: { wave: 'tri', vel: 0.26, gate: 0.7, sus: 0.6, pat: ['D2:1 D3:1 D2:1 D3:1 D2:1 D3:1 C3:2 Bb1:1 Bb2:1 Bb1:1 Bb2:1 A1:2 A2:2'] },
    },
    drums: { vel: 0.85, pat: ['KhkhSkhkKhkhSkSS'] },
  },
};

export const STAGE_TRACKS = Object.freeze(['pharmacy-counter', 'loading-docks', 'tire-shop', 'food-court', 'christmas-trees', 'rafters-rooftop']);
/** Track id for a screen/stage: unknown stage ids fall back to the first stage loop. */
export function trackFor(id) {
  return Object.hasOwn(SONGS, id) ? id : STAGE_TRACKS[0];
}
