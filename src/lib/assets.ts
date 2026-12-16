export function publicAssetPath(path: string, baseUrl: string) {
  const base = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  return `${base}${path.replace(/^\/+/, '')}`;
}

/**
 * srcset of the AVIF variants made by scripts/images.mjs:
 * `images/project-01.webp` becomes `images/opt/project-01-640.avif 640w, ...`.
 */
export function avifSrcSet(path: string, widths: number[], baseUrl: string) {
  const name = path
    .split('/')
    .pop()!
    .replace(/\.\w+$/, '');
  return widths
    .map(
      (w) =>
        `${publicAssetPath(`images/opt/${name}-${w}.avif`, baseUrl)} ${w}w`,
    )
    .join(', ');
}
