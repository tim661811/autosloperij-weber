import { test } from 'node:test';
import assert from 'node:assert/strict';
import { jsonLd } from '../src/lib/jsonLd.ts';

test('jsonLd: content kan het scriptblok niet voortijdig sluiten', () => {
  const gegevens = { name: 'Onderdelen </script><!-- en meer' };
  const uitvoer = jsonLd(gegevens);
  assert.ok(!uitvoer.includes('</'), `bevat nog een sluitende tag: ${uitvoer}`);
  assert.ok(!uitvoer.includes('<!--'), `bevat nog een HTML-commentaar: ${uitvoer}`);
  assert.deepEqual(JSON.parse(uitvoer), gegevens);
});
