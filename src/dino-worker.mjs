import { renderDinosaur } from './dino-audio.mjs'

self.onmessage = ({ data: index }) => {
  const stems = renderDinosaur(index % 20, index >= 20)
  self.postMessage(
    { index, stems },
    stems.map((s) => s.buffer),
  )
}
