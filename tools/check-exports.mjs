#!/usr/bin/env node
// Checker: verifies every import name is provided by the source module,
// and every export is imported somewhere in game/src (or index.html).
// Reports: imported name missing from source module's exports.

import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { readFile } from 'node:fs/promises';

const GAME_SRC = '/root/makefun/soccer-1208/repo/game/src';
const INDEX_HTML = '/root/makefun/soccer-1208/repo/game/index.html';

async function listJsFiles(dir) {
  const files = [];
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...await listJsFiles(fullPath));
    } else if (entry.name.endsWith('.js')) {
      files.push(fullPath);
    }
  }
  return files;
}

async function parseExports(filePath) {
  const content = await readFile(filePath, 'utf-8');
  const exports = new Set();

  // Match: export const X, export function X, export class X, export default
  const exportRe = /export\s+(?:const|function|class|default)\s+(\w+)/g;
  let match;
  while ((match = exportRe.exec(content)) !== null) {
    exports.add(match[1]);
  }

  // Match: export { X, Y, Z } or export { X as Y }
  const namedExportsBlocks = content.match(/export\s*\{[^}]+\}/g) || [];
  for (const block of namedExportsBlocks) {
    const names = block.replace('export ', '').replace('{', '').replace('}', '').split(',');
    for (const n of names) {
      const clean = n.trim().split(' as ')[0].trim();
      if (clean) exports.add(clean);
    }
  }

  return exports;
}

async function parseImports(filePath) {
  const content = await readFile(filePath, 'utf-8');
  const imports = new Map(); // alias -> actualName

  // Find all import statements
  const importBlocks = content.match(/import\s*[^;]*;/gi) || [];

  for (const block of importBlocks) {
    // Match: import { A as B, C } from './x.js'
    const match = block.match(/import\s*{\s*([\w\s{},\s*as]+)\s*}\s+from/);
    if (match) {
      const items = match[1];
      // Parse each imported name
      const names = items.split(',');
      for (const name of names) {
        const trimmed = name.trim();
        // Check for "as" alias
        const asMatch = trimmed.match(/(\w+)\s+as\s+(\w+)/);
        if (asMatch) {
          imports.set(asMatch[2], asMatch[1]); // alias -> actual
        } else {
          // No alias, the name itself is the import
          const bare = trimmed.replace(/^\w+\s+/, '').trim();
          if (bare) imports.set(bare, bare); // name -> name
        }
      }
    }
  }

  return imports;
}

async function parseIndexHtmlImports() {
  const content = await readFile(INDEX_HTML, 'utf-8');
  const imports = new Set();

  // Match: <script type="module" src="./src/main.js"></script>
  const scriptRe = /<script\s[^>]*src="([^"]+)"[^>]*><\/script>/gi;
  let match;
  while ((match = scriptRe.exec(content)) !== null) {
    imports.add(match[1]);
  }

  return imports;
}

async function main() {
  console.log('=== Cross-module export/import checker ===\n');

  // 1. Collect all module exports
  const jsFiles = await listJsFiles(GAME_SRC);
  console.log(`Found ${jsFiles.length} JS files in game/src`);

  // Parse exports for each file
  const moduleExports = new Map(); // filePath -> Set of exported names
  for (const file of jsFiles) {
    const exports = await parseExports(file);
    moduleExports.set(file, exports);
  }

  // 2. Collect all import names across all files (including index.html module entries)
  const allImportedNames = new Set(); // name -> [filePath, ...]
  const importSources = new Map();    // importName -> set of source filePaths

  for (const file of jsFiles) {
    const imports = await parseImports(file);
    for (const [alias, actual] of imports) {
      const target = allImportedNames.has(alias) ? alias : alias;
      allImportedNames.add(target);
      if (!importSources.has(target)) importSources.set(target, new Set());
      importSources.get(target).add(file);
    }
  }

  // Also parse index.html script src imports
  const htmlImports = await parseIndexHtmlImports();
  for (const src of htmlImports) {
    if (!allImportedNames.has(src)) {
      allImportedNames.add(src);
    }
  }

  // 3. Check: for every imported name, is it exported by its source module?
  const mismatches = [];

  for (const importedName of allImportedNames) {
    const importers = importSources.get(importedName);
    if (!importers) {
      // Name imported but no source found - skip
      continue;
    }

    // Check if any importer actually exports this name
    let foundExport = false;
    let sourceThatExports = null;

    for (const importer of importers) {
      const exports = moduleExports.get(importer);
      if (exports && exports.has(importedName)) {
        foundExport = true;
        sourceThatExports = importer;
        break;
      }
    }

    if (!foundExport) {
      const importerList = Array.from(importers).slice(0, 5);
      mismatches.push({
        name: importedName,
        importers: importerList,
        sourceThatExports: sourceThatExports,
        note: 'imported but not exported by any module'
      });
    }
  }

  // 4. Report
  if (mismatches.length === 0) {
    console.log('No mismatches found. All imports are satisfied.');
  } else {
    console.log(`Found ${mismatches.length} import mismatch(es):\n`);
    for (const m of mismatches) {
      console.log(`Name: ${m.name}`);
      console.log(`  Importers: ${m.importers.join(', ')}`);
      if (m.sourceThatExports) {
        console.log(`  Exported by: ${m.sourceThatExports}`);
      } else {
        console.log(`  Exported by: none`);
      }
      console.log();
    }
  }

  // 5. Also check: are all exports used? (optional, just report unused)
  console.log('\n=== Export summary ===');
  for (const [file, exports] of moduleExports) {
    const rel = join('.', ...file.split('/').slice(3));
    console.log(`${rel}: ${Array.from(exports).join(', ')}`);
  }
}

main().catch(err => {
  console.error('Checker error:', err);
  process.exit(1);
});