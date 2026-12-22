// Joins SITE.url and a path with exactly one slash, keeping any base path in SITE.url.
export const abs = (base, path) => base.replace(/\/+$/, "") + "/" + path.replace(/^\/+/, "");
