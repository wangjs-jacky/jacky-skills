import { readFile, realpath } from 'node:fs/promises';
import { stdin } from 'node:process';
import { fileURLToPath } from 'node:url';

const templateMarkers = /<!-- image-ops:prompt -->\r?\n([\s\S]*?)\r?\n<!-- \/image-ops:prompt -->/g;
const fieldName = /^[a-z][a-zA-Z0-9]*$/;
const sections = ['defaults', 'role', 'preset', 'overrides'];

export function composePrompt(card, input) {
  const templates = [...card.matchAll(templateMarkers)];
  if (templates.length !== 1 || !templates[0][1].trim()) {
    throw new Error('Expected exactly one non-empty marked prompt template');
  }
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error('Expected an input object');
  }
  const unknownSection = Object.keys(input).find((name) => !sections.includes(name));
  if (unknownSection) throw new Error('Unknown parameter section: ' + unknownSection);

  const template = templates[0][1].trim();
  const placeholders = [...template.matchAll(/\{\{([^{}]+)\}\}/g)];
  const fields = new Set(placeholders.map((match) => match[1]));
  if ([...fields].some((name) => !fieldName.test(name))) {
    throw new Error('Invalid placeholder in effect template');
  }
  const parameters = Object.create(null);
  for (const section of sections) {
    if (!Object.hasOwn(input, section)) continue;
    const values = input[section];
    if (!values || typeof values !== 'object' || Array.isArray(values)) {
      throw new Error(section + ' must be an object');
    }
    for (const [name, value] of Object.entries(values)) {
      if (!fields.has(name)) throw new Error('Unused parameter: ' + name);
      if (typeof value !== 'string' || !value.trim()) {
        throw new Error('Expected a non-empty string for ' + name);
      }
      parameters[name] = value.trim();
    }
  }
  const missing = [...fields].filter((name) => !Object.hasOwn(parameters, name));
  if (missing.length) throw new Error('Missing parameters: ' + missing.join(', '));
  const prompt = template.replace(/\{\{([^{}]+)\}\}/g, (_, name) => parameters[name]);
  return { prompt, parameters: { ...parameters } };
}

if (process.argv[1] && await realpath(process.argv[1]).catch(() => null) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv.length !== 3) {
      throw new Error('Usage: node compose-prompt.mjs path/to/effect.md < inputs.json');
    }
    let input = '';
    for await (const chunk of stdin.setEncoding('utf8')) input += chunk;
    const card = await readFile(process.argv[2], 'utf8');
    process.stdout.write(JSON.stringify(composePrompt(card, JSON.parse(input)), null, 2) + '\n');
  } catch (error) {
    process.stderr.write(error.message + '\n');
    process.exitCode = 1;
  }
}
