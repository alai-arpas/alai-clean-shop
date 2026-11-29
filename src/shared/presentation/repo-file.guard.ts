import { existsSync, realpathSync } from 'fs';
import { extname, resolve, sep } from 'path';

export interface SafeFileResolution {
  readonly absolutePath: string;
  readonly relativePath: string;
  readonly extension: string;
}

const ALLOWED_DOC_EXTENSIONS = new Set(['.md']);
const ALLOWED_SOURCE_EXTENSIONS = new Set(['.ts', '.html', '.css', '.json', '.md']);

export function resolveConfinedRepoFile(
  workspaceRoot: string,
  requestedPath: string,
  mode: 'doc' | 'source',
): SafeFileResolution | null {
  if (!requestedPath || typeof requestedPath !== 'string') {
    return null;
  }
  if (requestedPath.includes('\0') || requestedPath.length > 300) {
    return null;
  }

  const normalizedInput = requestedPath
    .replace(/\\/g, '/')
    .replace(/^\/+/, '')
    .trim();

  if (!normalizedInput) {
    return null;
  }

  const canonicalRoot = realpathSync(resolve(workspaceRoot));
  const allowedDirs =
    mode === 'doc'
      ? [resolve(canonicalRoot, 'docs')]
      : [
          resolve(canonicalRoot, 'docs'),
          resolve(canonicalRoot, 'src'),
          resolve(canonicalRoot, 'frontend', 'src'),
        ];

  const candidate = resolve(canonicalRoot, normalizedInput);
  const insideAllowedDir = allowedDirs.some(
    (dir) => candidate.startsWith(dir + sep),
  );
  if (!insideAllowedDir) {
    return null;
  }

  const ext = extname(candidate).toLowerCase();
  const allowedExts = mode === 'doc' ? ALLOWED_DOC_EXTENSIONS : ALLOWED_SOURCE_EXTENSIONS;
  if (!allowedExts.has(ext)) {
    return null;
  }

  if (!existsSync(candidate)) {
    return null;
  }

  const canonicalTarget = realpathSync(candidate);
  const realInsideAllowedDir = allowedDirs.some(
    (dir) => existsSync(dir) && canonicalTarget.startsWith(realpathSync(dir) + sep),
  );
  if (!realInsideAllowedDir) {
    return null;
  }

  const relativePath = canonicalTarget
    .slice(canonicalRoot.length + 1)
    .replace(/\\/g, '/');

  return {
    absolutePath: canonicalTarget,
    relativePath,
    extension: ext,
  };
}
