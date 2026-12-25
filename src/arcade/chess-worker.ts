import { ai } from 'js-chess-engine'

self.onmessage = ({ data: { fen, level } }) => {
  const { move } = ai(fen, { level, ttSizeMB: 4 })
  const [from, to] = Object.entries(move)[0]
  self.postMessage({ from: from.toLowerCase(), to: to.toLowerCase() })
}
