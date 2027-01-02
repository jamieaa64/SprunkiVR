import test from 'node:test'
import assert from 'node:assert/strict'
import { passengerJobs, separateJobs, tip } from '../src/arcade/rail-jobs.mjs'
import { spacing } from '../src/arcade/rail-walk.mjs'

test('two players share one passenger case and one host payout per leg', () => {
  const host = passengerJobs(), guest = passengerJobs()
  const train = { leg: 0 }
  let money = 0
  function act(id, key, aboard = true, nearby = true) {
    if (host.act(train, id, key, aboard, 0, false, slot => nearby && slot === 3)) money += tip
    guest.follow(train, host.frame(train))
    assert.deepEqual(guest.on(train), host.on(train))
  }
  act(2, 'stow3')
  act(2, 'carry3', false, false)
  assert.equal(host.frame(train), undefined)
  act(2, 'carry3', false)
  act(1, 'carry3', false)
  act(1, 'stow3')
  act(2, 'stow2')
  act(2, 'stow3', false)
  act(2, 'stow3', true, false)
  assert.equal(money, 0)
  assert.deepEqual(host.frame(train), [0, 0, -1, 3])
  act(2, 'stow3')
  act(2, 'stow3')
  host.on({ leg: 0 })
  act(1, 'carry3')
  act(1, 'stow3')
  assert.equal(money, 5)
  train.leg++
  act(1, 'carry3')
  act(1, 'stow3')
  assert.equal(money, 10)
})

test('a basket must come from the buffet and each diner pays the host just once', () => {
  const jobs = passengerJobs(), coach = { leg: 4 }
  let money = 0
  function act(id, action, car, buffet = true) {
    if (jobs.act(coach, id, action, true, car * spacing + (car === 3 ? 0 : 1.59), buffet, () => false)) money += tip
  }
  act(2, 'serve0', 4)
  act(2, 'basket', 3, false)
  act(2, 'basket', 4)
  assert.equal(jobs.frame(coach), undefined)
  act(2, 'basket', 3)
  act(1, 'basket', 3)
  act(1, 'serve0', 4)
  act(2, 'serve2', 4)
  act(2, 'serve0', 4, false)
  assert.equal(money, 0)
  act(2, 'serve0', 4)
  act(2, 'serve0', 4)
  act(2, 'serve1', 4)
  assert.equal(money, 10)
  act(2, 'putDown', 3)
  act(1, 'basket', 3)
  act(1, 'serve0', 4)
  act(1, 'serve2', 5)
  act(1, 'serve3', 5)
  assert.equal(money, 20)
  assert.deepEqual(jobs.frame(coach), [0, 15, 12, -1])
  coach.leg++
  assert.equal(jobs.frame(coach), undefined)
})

test('a separate Free Play train can work for the host without replaying shared jobs', () => {
  const shift = separateJobs()
  shift.split('distance', 0, 'express', [1, 1, -1, -1], 1)
  const act = (key, z, stage = 'running', leg = 0) => shift.act('distance', leg, 'express', stage, key, 0, z, 6)
  assert.equal(act('stamp0', 0), 0)
  assert.equal(act('stamp1', 0), 5)
  assert.equal(act('stamp1', 0), 0)
  assert.equal(act('stamp3', 0), 0)
  assert.equal(act('stamp3', spacing), 10)
  assert.equal(act('basket', 3 * spacing), 0)
  assert.equal(act('serve0', 4 * spacing + 1), 0)
  assert.equal(act('serve1', 4 * spacing + 1), 5)
  assert.equal(act('serve1', 4 * spacing + 1), 0)
  assert.equal(act('carry1', 0, 'waiting', 1), 0)
  assert.equal(act('stow1', spacing, 'boarding', 1), 0)
  assert.equal(act('stow1', 0, 'boarding', 1), 5)
  assert.equal(act('stamp5', spacing * 2), 0)
})
