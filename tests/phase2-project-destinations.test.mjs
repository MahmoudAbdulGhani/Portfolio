import assert from 'node:assert/strict';
import { test } from 'node:test';
import { approvedDocument } from '../shared/approved-documents.js';
const ids = ['jobpilot-ai', 'lobby', 'gamezone-arena', 'construction-project-management-accounting-system', 'unihub', 'full-stack-user-management-system', 'medicare-hub', 'home-services'];
test('eight project entries have distinct case-study and outward destinations', () => {
  const index = approvedDocument('/projects');
  for (const id of ids) {
    const entry = index.match(new RegExp('<article[^>]*id="work-' + id + '"[^>]*>[\\s\\S]*?</article>'))?.[0];
    assert.ok(entry, id);
    assert.match(entry, new RegExp('href="/projects/' + id + '"'));
    assert.match(entry, /class="project-destinations /);
    assert.match(entry, /href="https:\/\/github\.com\//);
    const study = approvedDocument('/projects/' + id);
    assert.match(study, /class="project-destinations project-destinations--case"/);
    assert.match(study, /href="https:\/\/github\.com\//);
  }
  assert.match(index, /Open sign-in: UniHub/);
  assert.ok(index.includes("/projects/medicare-hub#engineering"));
  assert.ok(index.includes("/projects/construction-project-management-accounting-system#record"));
  assert.doesNotMatch(index, /clinic-management-system\.kesug\.com|onrender\.com/);
});
test('all approved pages use the same cursor stylesheet', () => {
  for (const path of ['/', '/projects', '/profile', '/contact', '/job-match', '/cv', ...ids.map(id => '/projects/' + id)]) {
    assert.equal(approvedDocument(path).split('/approved-assets/phase2/cursor.css').length - 1, 1, path);
  }
});
