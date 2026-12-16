import type { commands } from './commands.mjs'

type Command = (typeof commands)[number]

export function phrases(node: HTMLElement, words: string[]) {
  words.forEach((word, i) => {
    if (i) node.append(', ')
    const term = document.createElement('em')
    term.className = 'command-word'
    term.textContent = word
    node.append(term)
  })
}

// Use text nodes throughout. Punctuation and the optional fuzzy matches
// should never look like part of an accepted command.
export function commandDetails(node: HTMLElement, command: Command) {
  node.replaceChildren()
  function line(title: string) {
    const p = document.createElement('p')
    const label = document.createElement('b')
    label.textContent = title
    p.append(label, ' ')
    node.append(p)
    return p
  }
  phrases(line('Synonyms'), command.aliases)
  line('Description').append(command.purpose + '. ' + command.action)
  if (command.related.length) line('Close matches only').append(command.related.join(', '))
}
