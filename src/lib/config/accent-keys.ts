/**
 * Keys of the accents the wiki can be painted in, and the one a wiki starts with.
 *
 * Kept apart from `src/lib/config/accents.ts` because that module reads the message
 * catalogue, which only exists inside the Vite pipeline: the Playwright specs run in
 * plain Node and need the keys without it.
 *
 * @author Claude
 */

/** Every accent key, in the order the settings page offers them. */
export const ACCENT_KEYS: readonly string[] = [ "bleu", "vert", "ambre", "violet", "rose", "cyan" ];

/** Accent of a wiki that never chose one, and the one `app.html` starts from. */
export const DEFAULT_ACCENT = "bleu";
