// LOT is deliberately a substring: the QR payload can be one long numeric string.
export function findMatches(payload, rows) {
  const text = String(payload ?? '').normalize('NFKC').trim();
  if (!text) return [];
  return rows.filter(row => row.lot && text.includes(String(row.lot)));
}
