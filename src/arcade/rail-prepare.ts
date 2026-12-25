// Keep each idle step small even when a line has many station variants.
export function* pieces<T>(count: number, create: (index: number) => T): Generator<void, T[]> {
  const result: T[] = []
  for (let i = 0; i < count; i++) {
    result.push(create(i))
    yield
  }
  return result
}
