export function nameFromFileName(fileName: string): string {
  const base = fileName.replace(/\.[^/.]+$/, '')
  return base
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function normalizeName(name: string): string {
  return name.replace(/\s+/g, '').toLowerCase()
}
