/** Cookie that records "this visitor arrived through a provider's own link". Value is the provider slug. */
export const LINK_LOCK_COOKIE = "fg_link";

/**
 * Slug to write on /p/[slug]. Null means leave the cookie alone.
 * Directory visits (?from=browse) do not lock. A later direct visit to a different
 * provider does not replace a lock that is already set: the first contractor link wins.
 */
export function linkLockToSet(existing: string | undefined, slug: string, fromBrowse: boolean): string | null {
  if (fromBrowse) return null;
  if (existing && existing !== slug) return null;
  return slug;
}
