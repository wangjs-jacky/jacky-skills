import assert from 'node:assert/strict';
import test from 'node:test';
import { composePrompt } from '../scripts/compose-prompt.mjs';

const card = [
  '# Effect',
  'The prose outside the prompt describes source and quality checks.',
  '<!-- image-ops:prompt -->',
  'Keep the ink lines and white background.',
  'Show {{character}} in {{scene}}.',
  'Detail: {{detail}}.',
  '<!-- /image-ops:prompt -->',
].join('\n');

test('a one-time override leaves the preset and fixed art direction intact', () => {
  const preset = { detail: 'minimal' };
  const result = composePrompt(card, {
    defaults: { character: 'generic character', detail: 'medium' },
    role: { character: 'maintenance worker' },
    preset,
    overrides: { detail: 'precise', scene: 'change a filter' },
  });
  assert.equal(result.prompt, 'Keep the ink lines and white background.\nShow maintenance worker in change a filter.\nDetail: precise.');
  assert.deepEqual(result.parameters, { character: 'maintenance worker', detail: 'precise', scene: 'change a filter' });
  assert.deepEqual(preset, { detail: 'minimal' });
});

test('missing or unused controls fail with their names', () => {
  assert.throws(() => composePrompt(card, { overrides: { scene: 'studio' } }), /Missing parameters: character, detail/);
  assert.throws(() => composePrompt(card, { overrides: { angle: 'front' } }), /Unused parameter: angle/);
});

test('an inserted value is data and is never reinterpreted as a placeholder', () => {
  const result = composePrompt(card, { overrides: { character: 'worker', scene: 'a sign reading {{detail}}', detail: 'minimal' } });
  assert.match(result.prompt, /a sign reading \{\{detail\}\}/);
  assert.match(result.prompt, /Detail: minimal/);
});
