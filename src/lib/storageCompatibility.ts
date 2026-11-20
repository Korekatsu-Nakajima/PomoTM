export type ReadableStorage = Pick<Storage, "getItem">;

export function readFirstValidJson<T>(
  storage: ReadableStorage,
  keys: readonly string[],
  validate: (value: unknown) => T | null,
): T | null {
  for (const key of keys) {
    try {
      const parsed: unknown = JSON.parse(storage.getItem(key) ?? "null");
      const value = validate(parsed);
      if (value !== null) return value;
    } catch {
      continue;
    }
  }
  return null;
}
