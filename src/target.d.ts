declare const __GAME__: keyof typeof import('./targets.mjs').targets
declare const __ITCH__: boolean
declare const __LOCAL_DEV__: boolean
declare const __AUDIO_FILES__: Record<string, string>

// Vite generates this module for web builds. The offline ZIP type check can
// also run in a new checkout before the web build has generated any files.
declare module '*/game/game.js' {
  export const game: import('@purrnet/cheetah').Game
}
