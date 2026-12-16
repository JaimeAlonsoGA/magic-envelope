/**
 * Anything of a letter that the network may keep a copy of: ten minutes at most, so deleting it is deleting it.
 * Enough for a whole group opening the same link. The privacy page says this.
 */
export const SHORT = { "cache-control": "public, max-age=600", "cdn-cache-control": "public, max-age=600" };
