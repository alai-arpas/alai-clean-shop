export type ResolvedDocLink =
  | { readonly kind: 'doc'; readonly path: string }
  | { readonly kind: 'source'; readonly path: string }
  | { readonly kind: 'external'; readonly url: string }
  | { readonly kind: 'anchor'; readonly hash: string }
  | { readonly kind: 'blocked' };

const ALLOWED_SOURCE_EXTS = ['.ts', '.html', '.css', '.json'];

export function resolveDocHref(
  currentDocPath: string,
  rawHref: string,
): ResolvedDocLink {
  const href = rawHref.trim();
  if (!href) {
    return { kind: 'blocked' };
  }

  if (href.startsWith('#')) {
    return { kind: 'anchor', hash: href };
  }

  const lower = href.toLowerCase();
  if (lower.startsWith('http://') || lower.startsWith('https://')) {
    return { kind: 'external', url: href };
  }

  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:')
  ) {
    return { kind: 'blocked' };
  }

  const [pathWithoutHash] = href.split('#');
  const [cleanHref] = pathWithoutHash.split('?');
  if (!cleanHref) {
    return { kind: 'blocked' };
  }

  const resolved = joinRelativePosix(dirNamePosix(currentDocPath), cleanHref);
  if (!resolved || resolved.startsWith('..')) {
    return { kind: 'blocked' };
  }

  if (resolved.startsWith('docs/') && resolved.endsWith('.md')) {
    return { kind: 'doc', path: resolved };
  }

  const isAllowedSourceRoot =
    resolved.startsWith('src/') || resolved.startsWith('frontend/src/');
  const hasAllowedExt = ALLOWED_SOURCE_EXTS.some((ext) => resolved.endsWith(ext));

  if (isAllowedSourceRoot && hasAllowedExt) {
    return { kind: 'source', path: resolved };
  }

  return { kind: 'blocked' };
}

function dirNamePosix(filePath: string): string {
  const idx = filePath.lastIndexOf('/');
  return idx === -1 ? '' : filePath.slice(0, idx);
}

function joinRelativePosix(baseDir: string, relativePath: string): string | null {
  const baseParts = baseDir ? baseDir.split('/').filter(Boolean) : [];
  const relParts = relativePath.split('/').filter((segment) => segment.length > 0 && segment !== '.');

  const stack = [...baseParts];
  for (const part of relParts) {
    if (part === '..') {
      if (stack.length === 0) {
        return null;
      }
      stack.pop();
    } else {
      stack.push(part);
    }
  }
  return stack.join('/');
}
