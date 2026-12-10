import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const distDirectory = fileURLToPath(new URL('../dist/', import.meta.url));

// Grows as pages land: Task 4 adds 404, Task 5 index, Task 6 services, Task 7 over-ons/contact.
const PAGINAS = [
  'index.html',
  'gebruikte-onderdelen/index.html',
  'auto-verkopen/index.html',
  'demontage/index.html',
  'over-ons/index.html',
  'contact/index.html',
  '404.html',
];

function leesPagina(relatiefPad) {
  return readFileSync(path.join(distDirectory, relatiefPad), 'utf8');
}

function leesJsonLd(html) {
  const jsonLdMatch = html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s);
  assert.ok(jsonLdMatch, 'JSON-LD script ontbreekt');
  return JSON.parse(jsonLdMatch[1]);
}

for (const pagina of PAGINAS) {
  test(`${pagina}: bestaat in dist`, () => {
    assert.ok(existsSync(path.join(distDirectory, pagina)), `${pagina} ontbreekt in dist/`);
  });

  test(`${pagina}: basisinvarianten`, () => {
    const html = leesPagina(pagina);

    assert.ok(html.includes('<html lang="nl"'), 'lang="nl" ontbreekt');
    assert.ok(html.includes('href="tel:+31402853261"'), 'klikbare telefoonlink ontbreekt');

    const titelMatch = html.match(/<title>(.*?)<\/title>/s);
    assert.ok(titelMatch, 'title ontbreekt');
    assert.ok(
      titelMatch[1].includes('Autosloperij J. Weber'),
      `titel mist de volledige merknaam met kwalificatie: ${titelMatch[1]}`
    );

    // Zero client-side JavaScript: every script tag must be the JSON-LD block.
    const scriptTags = html.match(/<script\b/g) ?? [];
    const jsonLdTags = html.match(/<script type="application\/ld\+json"/g) ?? [];
    assert.equal(scriptTags.length, jsonLdTags.length, 'pagina bevat client-side JavaScript');

    // Social share preview: one site-wide og:image + twitter card on every page.
    assert.ok(html.includes('<meta property="og:image"'), 'og:image ontbreekt');
    assert.ok(html.includes('name="twitter:card" content="summary_large_image"'), 'twitter card ontbreekt');

    const structuredData = leesJsonLd(html);
    assert.deepEqual(structuredData['@type'], ['AutoWrecker', 'AutoPartsStore']);
    assert.equal(structuredData.telephone, '+31402853261');
    assert.equal(structuredData.address.postalCode, '5667 KZ');
    // Google Business Profile linkage must be present (sameAs + hasMap).
    assert.ok(Array.isArray(structuredData.sameAs) && structuredData.sameAs.length > 0, 'sameAs (Google Business Profile) ontbreekt');
  });

  test(`${pagina}: meta description aanwezig (behalve 404)`, () => {
    const html = leesPagina(pagina);
    if (pagina === '404.html') {
      assert.ok(html.includes('<meta name="robots" content="noindex"'), '404 mist noindex');
    } else {
      assert.ok(html.includes('<meta name="description"'), 'meta description ontbreekt');
    }
  });
}

test('index.html: paginaspecifiek', () => {
  const html = leesPagina('index.html');
  assert.ok(html.includes('Gebruikte auto-onderdelen,<br>'), 'hero-titel ontbreekt of mist regelafbreking');
  assert.ok(html.includes('href="/gebruikte-onderdelen/"'), 'dienstkaart-link ontbreekt');
  assert.ok(html.includes('href="/auto-verkopen/"'), 'auto-verkopen-link ontbreekt');
  assert.ok(html.includes('href="/demontage/"'), 'demontage-link ontbreekt');
  assert.ok(html.includes('href="/over-ons/"'), 'over-ons-link ontbreekt');
  assert.ok(html.includes('class="contact-bar"'), 'contactbalk ontbreekt');
  assert.equal((html.match(/class="card card--link"/g) ?? []).length, 3, 'verwacht precies drie dienstkaarten');
});

const DIENST_PAGINAS = [
  { pad: 'gebruikte-onderdelen/index.html', stappen: 3, heeftChecklist: true },
  { pad: 'auto-verkopen/index.html', stappen: 4, heeftChecklist: true },
  { pad: 'demontage/index.html', stappen: 3, heeftChecklist: false },
];

for (const dienst of DIENST_PAGINAS) {
  test(`${dienst.pad}: dienstpagina-opbouw`, () => {
    const html = leesPagina(dienst.pad);
    assert.ok(html.includes('class="page-header"'), 'page-header ontbreekt');
    assert.ok(html.includes(`class="steps steps--${dienst.stappen}"`), `verwacht steps--${dienst.stappen}`);
    assert.equal((html.match(/class="step"/g) ?? []).length, dienst.stappen, 'aantal stappen klopt niet');
    assert.equal(html.includes('class="checklist"'), dienst.heeftChecklist, 'checklist-aanwezigheid klopt niet');
    assert.ok(html.includes('class="cta-block__phone"'), 'CTA-telefoonnummer ontbreekt');
    assert.ok(html.includes('aria-current="page"'), 'nav mist aria-current op de actieve pagina');
  });
}

test('contact/index.html: paginaspecifiek', () => {
  const html = leesPagina('contact/index.html');
  assert.ok(html.includes('class="phone-hero'), 'phone-hero ontbreekt');
  assert.equal((html.match(/<th scope="row">/g) ?? []).length, 7, 'verwacht zeven dagen in de openingstijdentabel');
  assert.equal((html.match(/class="is-closed"/g) ?? []).length, 2, 'verwacht twee gesloten dagen');
  assert.ok(
    html.includes('href="https://maps.app.goo.gl/VbX5UFZto2CRhk399"'),
    'Google Maps-profiellink ontbreekt'
  );
  assert.ok(html.includes('5 minuten van de A67'), 'routehint ontbreekt');
});

test('over-ons/index.html: paginaspecifiek', () => {
  const html = leesPagina('over-ons/index.html');
  assert.ok(html.includes('class="page-header"'), 'page-header ontbreekt');
  assert.equal((html.match(/class="foto foto--/g) ?? []).length, 2, 'verwacht twee echte foto’s');
  assert.ok(html.includes('href="/contact/"'), 'route-link naar contact ontbreekt');
});

test('sitemap: bevat alle zes paginas en niet de 404', () => {
  const sitemapIndex = leesPagina('sitemap-index.xml');
  const sitemapBestand = sitemapIndex.match(/<loc>.*?\/(sitemap-\d+\.xml)<\/loc>/);
  assert.ok(sitemapBestand, 'sitemap-index verwijst niet naar een sitemapbestand');
  const sitemap = leesPagina(sitemapBestand[1]);

  const verwachteUrls = [
    'https://autosloperijweber.nl/',
    'https://autosloperijweber.nl/gebruikte-onderdelen/',
    'https://autosloperijweber.nl/auto-verkopen/',
    'https://autosloperijweber.nl/demontage/',
    'https://autosloperijweber.nl/over-ons/',
    'https://autosloperijweber.nl/contact/',
  ];
  for (const verwachteUrl of verwachteUrls) {
    assert.ok(sitemap.includes(`<loc>${verwachteUrl}</loc>`), `sitemap mist ${verwachteUrl}`);
  }
  assert.ok(!sitemap.includes('/404'), 'sitemap mag de 404 niet bevatten');
});

test('robots.txt: aanwezig en verwijst naar de sitemap', () => {
  const robots = leesPagina('robots.txt');
  assert.ok(robots.includes('User-agent: *'), 'User-agent-regel ontbreekt');
  assert.ok(
    robots.includes('Sitemap: https://autosloperijweber.nl/sitemap-index.xml'),
    'absolute sitemap-verwijzing ontbreekt'
  );
});

test('canonical: index wijst naar zichzelf met base-prefix', () => {
  const html = leesPagina('index.html');
  assert.ok(
    html.includes('<link rel="canonical" href="https://autosloperijweber.nl/"'),
    'canonical op de homepage klopt niet'
  );
});

// Google cuts titles and descriptions off by pixel width, not by character count; 60 and 160
// characters are the usual proxies for staying inside that width on desktop.
const MAXIMALE_TITELLENGTE = 60;
const MAXIMALE_OMSCHRIJVINGSLENGTE = 160;

const BEDRIJFS_ID = 'https://autosloperijweber.nl/#bedrijf';

const CANONIEKE_URLS = {
  'index.html': 'https://autosloperijweber.nl/',
  'gebruikte-onderdelen/index.html': 'https://autosloperijweber.nl/gebruikte-onderdelen/',
  'auto-verkopen/index.html': 'https://autosloperijweber.nl/auto-verkopen/',
  'demontage/index.html': 'https://autosloperijweber.nl/demontage/',
  'over-ons/index.html': 'https://autosloperijweber.nl/over-ons/',
  'contact/index.html': 'https://autosloperijweber.nl/contact/',
};

const PAGINAS_MET_KRUIMELPAD = [
  'gebruikte-onderdelen/index.html',
  'auto-verkopen/index.html',
  'demontage/index.html',
  'over-ons/index.html',
];

function decodeerEntiteiten(tekst) {
  return tekst
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function leesAlleJsonLd(html) {
  const blokken = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)];
  return blokken.map((blok) => JSON.parse(blok[1]));
}

function zoekJsonLdType(html, type) {
  return leesAlleJsonLd(html).filter((blok) => blok['@type'] === type);
}

for (const pagina of PAGINAS) {
  test(`${pagina}: precies één h1`, () => {
    const html = leesPagina(pagina);
    assert.equal((html.match(/<h1\b/g) ?? []).length, 1);
  });

  test(`${pagina}: title past in het zoekresultaat`, () => {
    const titel = decodeerEntiteiten(leesPagina(pagina).match(/<title>(.*?)<\/title>/s)[1]);
    assert.ok(titel.length <= MAXIMALE_TITELLENGTE, `title is ${titel.length} tekens: ${titel}`);
  });
}

for (const [pagina, verwachteUrl] of Object.entries(CANONIEKE_URLS)) {
  test(`${pagina}: canonical wijst naar de eigen URL`, () => {
    const html = leesPagina(pagina);
    assert.ok(html.includes(`<link rel="canonical" href="${verwachteUrl}"`), `canonical is niet ${verwachteUrl}`);
  });

  test(`${pagina}: meta description past in het zoekresultaat`, () => {
    const omschrijving = decodeerEntiteiten(leesPagina(pagina).match(/<meta name="description" content="([^"]*)"/)[1]);
    assert.ok(
      omschrijving.length <= MAXIMALE_OMSCHRIJVINGSLENGTE,
      `description is ${omschrijving.length} tekens: ${omschrijving}`
    );
  });

  test(`${pagina}: het bedrijf heeft een vast @id in de JSON-LD`, () => {
    assert.equal(leesJsonLd(leesPagina(pagina))['@id'], BEDRIJFS_ID);
  });
}

test('index.html: de h1 noemt autosloperij en Geldrop', () => {
  const h1 = leesPagina('index.html').match(/<h1\b[^>]*>(.*?)<\/h1>/s)[1].replace(/<[^>]+>/g, ' ');
  assert.match(h1, /Autosloperij/);
  assert.match(h1, /Geldrop/);
});

for (const dienst of DIENST_PAGINAS) {
  test(`${dienst.pad}: Service in JSON-LD verwijst naar het bedrijf`, () => {
    const services = zoekJsonLdType(leesPagina(dienst.pad), 'Service');
    assert.equal(services.length, 1, 'verwacht precies één Service');
    const [service] = services;
    assert.ok(service.name?.trim(), 'Service mist een naam');
    assert.equal(service.provider?.['@id'], BEDRIJFS_ID);
    assert.equal(service.url, CANONIEKE_URLS[dienst.pad]);
  });
}

for (const pagina of PAGINAS_MET_KRUIMELPAD) {
  test(`${pagina}: BreadcrumbList komt overeen met het zichtbare kruimelpad`, () => {
    const html = leesPagina(pagina);
    const zichtbaarLabel = html
      .match(/<p class="breadcrumb">(.*?)<\/p>/s)[1]
      .split('</span>')
      .at(-1)
      .trim();
    const kruimelpaden = zoekJsonLdType(html, 'BreadcrumbList');
    assert.equal(kruimelpaden.length, 1, 'verwacht precies één BreadcrumbList');
    assert.deepEqual(
      kruimelpaden[0].itemListElement.map((element) => [element.position, element.name, element.item]),
      [
        [1, 'Home', 'https://autosloperijweber.nl/'],
        [2, decodeerEntiteiten(zichtbaarLabel), CANONIEKE_URLS[pagina]],
      ]
    );
  });
}
