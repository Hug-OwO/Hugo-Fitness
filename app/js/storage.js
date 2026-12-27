// Reads saved data. Anything unreadable is kept aside instead of being overwritten.
export function readSaved(storage, key, isValid) {
  const text = storage.getItem(key);
  if (!text) return null;
  try {
    const saved = JSON.parse(text);
    if (isValid(saved)) return saved;
  } catch { /* handled below */ }
  storage.setItem(`${key}.unreadable`, text);
  return null;
}
