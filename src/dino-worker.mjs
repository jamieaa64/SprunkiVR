import { renderDinosaur } from './dino-audio.mjs'

self.onmessage = ({ data: index }) => {
  const stems = renderDinosaur(index)
  self.postMessage(
    { index, stems },
    stems.map((s) => s.buffer),
  )
}
