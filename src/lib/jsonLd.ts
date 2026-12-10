// JSON.stringify leaves "<" alone, so a content string holding "</script>" or "<!--" would end
// the script element early. JSON's unicode escape for "<" is still valid JSON and parses back to "<".
export function jsonLd(gegevens: unknown): string {
  return JSON.stringify(gegevens).replace(/</g, '\\u003c');
}
