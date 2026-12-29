// A model is indivisible. Give input and tracking a turn between models,
// even when the browser reports a long idle window. Never wait on this
// queue for gameplay: callers can still build a needed model immediately.
export function idleWork() {
  let idle = 0, timer = 0
  function cancel() {
    if (idle) window.cancelIdleCallback(idle)
    clearTimeout(timer)
    idle = timer = 0
  }
  function schedule(steps: Iterator<void>) {
    cancel()
    function advance(deadline?: IdleDeadline) {
      idle = timer = 0
      if (!deadline || deadline.didTimeout || deadline.timeRemaining() > 2) {
        if (steps.next().done) return
      }
      queue()
    }
    function queue() {
      if (window.requestIdleCallback) idle = window.requestIdleCallback(advance, { timeout: 120 })
      else timer = window.setTimeout(advance, 32)
    }
    queue()
  }
  return { schedule, cancel }
}
