import { ai } from 'js-chess-engine'

self.onmessage = ({ data: fen }) => {
  const { move } = ai(fen, { level: 1, ttSizeMB: 4 })
  const [from, to] = Object.entries(move)[0]
  self.postMessage({ from: from.toLowerCase(), to: to.toLowerCase() })
}
