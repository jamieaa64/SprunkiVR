// Give the caller a chance to yield between independent models.
export function* pieces<T>(count: number, create: (index: number) => T): Generator<void, T[]> {
  return yield* stages(count, function* (i) { return create(i) })
}

export function* stages<T>(count: number, create: (index: number) => Generator<void, T>): Generator<void, T[]> {
  const result: T[] = []
  for (let i = 0; i < count; i++) {
    result.push(yield* create(i))
    yield
  }
  return result
}
