import { pad } from './pad';

export function absoluteUrl(sitePad: string, site: URL | undefined): string {
  if (!site) {
    throw new Error('Stel "site" in astro.config.mjs in; nodig voor absolute URLs in de JSON-LD.');
  }
  return new URL(pad(sitePad), site).href;
}

// The layout describes the business once on every page; page-level entities such as a
// Service point at it through this id instead of repeating name, address and hours.
export function bedrijfsId(site: URL | undefined): string {
  return `${absoluteUrl('/', site)}#bedrijf`;
}
