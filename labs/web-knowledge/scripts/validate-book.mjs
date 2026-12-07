import { errorResult, inspectBook, isMain, parseArgs } from './records.mjs';

export function main(args = process.argv.slice(2)) {
  let options;
  try {
    options = parseArgs(args);
    if (options.help) {
      console.log('Usage: node validate-book.mjs <book-root> [--config <relative-manifest>] [--mode source|built] [--target dev|publish] [--json]\nChecks registered knowledge, build inputs and optional generated HTML statically. Does not execute book code, use network access or claim browser/visual acceptance.');
      return 0;
    }
    const result = inspectBook(options.root, options);
    if (options.json) console.log(JSON.stringify(result));
    else {
      console.log(`${result.ok ? 'PASS' : 'FAIL'}: ${result.mode} (${result.target}) static checks; ${result.counts.entries} registered entries. Browser behavior was not tested.`);
      for (const issue of result.issues) console.error(`${issue.code}: ${issue.message}`);
      for (const warning of result.warnings) console.warn(`Warning: ${warning}`);
    }
    return result.ok ? 0 : 1;
  } catch (error) {
    const result = errorResult(error);
    console.error(options?.json || args.includes('--json') ? JSON.stringify(result) : `${result.issues[0].code}: ${result.issues[0].message}`);
    return 1;
  }
}

if (isMain(import.meta.url)) process.exitCode = main();
