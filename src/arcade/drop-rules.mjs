// Rows count up from the floor. 1–3 are loose singers, 4–6 are the
// corresponding gold-ringed singers who stay in place until matched.
export const width = 6, height = 10, plunge = 0.17
export const voice = n => (n - 1) % 3 + 1
export const left = board => board.cells.filter(n => n > 3).length
const dx = [1, 0, -1, 0], dy = [0, 1, 0, -1]

export function pair(b) {
  return [[b.x, b.y, b.a], [b.x + dx[b.turn], b.y + dy[b.turn], b.b]]
}

function fits(b, x, y, turn) {
  const free = (i, j) => i >= 0 && i < width && j >= 0 && j < height && !b.cells[i + width * j]
  return free(x, y) && free(x + dx[turn], y + dy[turn])
}

// A horizontal pair splits on impact. Show the final resting place of
// both halves, even when they will land at different heights.
export function landing(b) {
  return pair(b).map(([x, y, n], i) => {
    while (y && !b.cells[x + (y - 1) * width]) y--
    const upper = b.turn === (i ? 1 : 3)
    return [x, y + Number(upper), n]
  })
}

export function matches(cells) {
  const seen = new Set(), clear = []
  for (let i = 0; i < cells.length; i++) {
    if (!cells[i] || seen.has(i)) continue
    const group = [i]
    seen.add(i)
    for (const k of group) {
      for (const j of [k - width, k + width, k % width ? k - 1 : -1, (k + 1) % width ? k + 1 : -1]) {
        if (cells[j] && !seen.has(j) && voice(cells[k]) === voice(cells[j])) {
          group.push(j)
          seen.add(j)
        }
      }
    }
    if (group.length >= 4) clear.push(...group)
  }
  return clear
}

export function settle(cells) {
  for (let i = width; i < cells.length; i++) {
    if (!cells[i] || cells[i] > 3) continue
    let j = i
    while (j >= width && !cells[j - width]) j -= width
    if (j !== i) {
      cells[j] = cells[i]
      cells[i] = 0
    }
  }
}

// One shuffled bag per player. A common seed makes the race independent
// of how quickly either player uses their pairs.
function draw(b) {
  if (!b.bag.length) b.bag.push(1, 1, 2, 2, 3, 3)
  b.seed = (Math.imul(b.seed, 1664525) + 1013904223) >>> 0
  return b.bag.splice(Math.floor(b.seed / 4294967296 * b.bag.length), 1)[0]
}

function spawn(b) {
  b.x = 2
  b.y = height - 1
  b.turn = b.chain = b.time = 0
  b.a = b.nextA
  b.b = b.nextB
  b.nextA = draw(b)
  b.nextB = draw(b)
  b.state = fits(b, b.x, b.y, 0) ? 'fall' : 'lost'
}

export function board(seed, level = 1) {
  const cells = Array(width * height).fill(0)
  // The first stage has a gold duet in the centre. The opening
  // pair completes that group when dropped straight down.
  const rows = [
    ['512362', '234413', '500006'],
    ['452316', '613545', '340060', '500004'],
    ['541623', '362514', '421361', '610045', '050600'],
  ][level - 1]
  for (const [y, row] of rows.entries())
    for (let x = 0; x < width; x++) cells[x + width * y] = Number(row[x])
  const b = {
    speed: 1, rain: false, incoming: 0, drops: 0, cells, seed, level, bag: /** @type {number[]} */ ([]), x: 0, y: 0, turn: 0,
    a: 1, b: 1, nextA: 1, nextB: 1, score: 0, chain: 0, time: 0, state: 'fall',
  }
  if (level > 1) {
    b.nextA = draw(b)
    b.nextB = draw(b)
  }
  spawn(b)
  return b
}

function check(b) {
  if (matches(b.cells).length) {
    b.chain++
    b.time = 0
    b.state = 'burst'
  } else if (!left(b)) b.state = 'won'
  else if (b.incoming) {
    // Rain waits until the pair has landed. Never overwrite the current
    // piece, draw from the shared bag or move a gold singer.
    b.incoming--
    const x = (b.drops * 5 + b.incoming) % width
    let i = width * (height - 1) + x
    if (b.cells[i]) {
      b.state = 'lost'
      return
    }
    while (i >= width && !b.cells[i - width]) i -= width
    b.cells[i] = 1 + (b.drops + b.incoming) % 3
    check(b)
  } else spawn(b)
}

export function move(b, action) {
  if (b.state !== 'fall') return
  if (action === 'drop') {
    b.state = 'plunge'
    b.time = 0
  } else if (action === 'turn') {
    const turn = (b.turn + 1) % 4
    for (const [x, y] of [[0, 0], [0, -1], [1, 0], [-1, 0], [0, 1]]) {
      if (!fits(b, b.x + x, b.y + y, turn)) continue
      b.turn = turn
      b.x += x
      b.y += y
      break
    }
  } else if (action === 'left' || action === 'right') {
    const x = b.x + (action === 'left' ? -1 : 1)
    if (fits(b, x, b.y, b.turn)) b.x = x
  }
}

export function tick(b, dt, rival) {
  b.time += dt
  if (b.state === 'plunge' && b.time >= plunge) {
    b.drops++
    for (const [x, y, n] of landing(b)) b.cells[x + y * width] = n
    check(b)
  } else if (b.state === 'burst' && b.time >= 0.35) {
    const group = matches(b.cells)
    if (rival?.rain && (b.chain > 1 || group.length >= 8))
      rival.incoming = Math.min(3, rival.incoming + 1)
    for (const i of group) {
      b.score += (b.cells[i] > 3 ? 100 : 25) * b.chain * (b.speed + 1)
      b.cells[i] = 0
    }
    settle(b.cells)
    check(b)
  } else if (b.state === 'fall' && b.time >= [1.28, 0.92, 0.58][b.speed] - (b.level - 1) * 0.1) {
    b.time = 0
    if (fits(b, b.x, b.y - 1, b.turn)) b.y--
    else move(b, 'drop')
  }
}

export function snapshot({cells, x, y, turn, a, b, nextA, nextB, score, chain, state, speed, rain, incoming}) {
  return {cells, x, y, turn, a, b, nextA, nextB, score, chain, state, speed, rain, incoming}
}

// Record the first result only. The other player can keep playing for
// their own score, even when the race has already been decided.
export const finished = b => b.state === 'won' || b.state === 'lost'

export function winner(boards) {
  const [a, b] = boards
  if (a.state === b.state && finished(a)) return 2
  if (a.state === 'won' || b.state === 'lost') return 0
  if (b.state === 'won' || a.state === 'lost') return 1
  return -1
}
