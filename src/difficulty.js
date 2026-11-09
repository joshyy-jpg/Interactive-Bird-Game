// Time Trial difficulty levels. Plain data, so the rest of the game and the
// tests can read what each level changes.
//
//   ringScale:    how much bigger the rings are than on Hard
//   maxTier:      which obstacles appear (each one has a tier in obstacles.js)
//   swaySpeed:    how fast the crystals move, relative to Hard
//   missRecovery: whether a missed ring brings the bird back for another go

export const DIFFICULTIES = {
  easy: { name: "Easy", ringScale: 1.5, maxTier: 1, swaySpeed: 0.6, missRecovery: true },
  normal: { name: "Normal", ringScale: 1.25, maxTier: 2, swaySpeed: 0.8, missRecovery: true },
  hard: { name: "Hard", ringScale: 1, maxTier: 3, swaySpeed: 1, missRecovery: false },
};

export const DEFAULT_DIFFICULTY = "normal";
