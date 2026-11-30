import { registerHooks } from 'node:module';
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const root = process.cwd();

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('@/')) {
      specifier = pathToFileURL(path.join(root, 'src', specifier.slice(2))).href;
    }
    try {
      return nextResolve(specifier, context);
    } catch (err) {
      if (
        specifier.startsWith('file://') ||
        specifier.startsWith('./') ||
        specifier.startsWith('../')
      ) {
        const base = specifier.startsWith('file://')
          ? fileURLToPath(specifier)
          : path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier);
        for (const ext of ['.ts', '.tsx', '.mts', '/index.ts']) {
          if (existsSync(base + ext)) {
            return nextResolve(pathToFileURL(base + ext).href, context);
          }
        }
      }
      throw err;
    }
  },
});
