import test from 'node:test';
import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import { approvedDocument } from '../shared/approved-documents.js';
import { renderShareDocument } from '../shared/share-document.js';
import { art, staticCard, staticPaths } from '../shared/share-cards.js';

test('the connected approved design has deployable assets and no inline JS', async () => {
  for (const route of [...staticPaths, ...Object.keys(art).map(slug => '/projects/' + slug)]) {
    const template = approvedDocument(route);
    assert.ok(template, route);
    const doc = renderShareDocument(template, staticCard(route));
    assert.match(doc, /<html\b/);
    const references = Array.from(doc.matchAll(/\/(?:approved-assets)\/[^"'),<>\s?#&]+/g), (match) => match[0]);
    assert.ok(references.length > 2, route);
    await Promise.all([...new Set(references)].map(asset => access('public' + asset)));
    for (const script of doc.matchAll(/<script\b([^>]*)>(.*?)<\/script>/gs)) {
      assert.match(script[1], /\bsrc="/, route + ' inline JS');
      assert.equal(script[2].trim(), '');
    }
    assert.doesNotMatch(doc, /href="[^"]*\/collection\/index\.html\?studio=|\/tailored-preview\/cv\.mjs/);
  }
  assert.equal(approvedDocument('/projects/not-a-known-slug'), undefined);
  assert.equal(approvedDocument('/projects/../../.env'), undefined);
});

test('production service bindings are present without local comparison mocks', () => {
  assert.match(approvedDocument('/contact'), /\/approved-assets\/bridge\/contact-1.mjs/);
  assert.match(approvedDocument('/job-match'), /\/approved-assets\/bridge\/job-match.mjs/);
  assert.match(approvedDocument('/profile'), /caption[^>]+\.vtt/);
  assert.match(approvedDocument('/projects/jobpilot-ai'), /jobpilot-profile-after\.webp/);
});
