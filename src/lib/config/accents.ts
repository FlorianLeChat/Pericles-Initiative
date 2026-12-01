/**
 * Named accents the wiki can be painted in.
 *
 * The accent is the one colour of the palette the author chooses. It draws the
 * links of an article, the primary button of every page, the monogram of the
 * header and the focus ring, so it is stored with the identity of the wiki, in
 * `meta`, and travels through the export like the rest of it.
 *
 * Only the key lives here: the ramps themselves are declared in `src/app.css`,
 * one `[data-accent]` block per key, so a colour is written once and the dark
 * theme keeps its own retouch through the usual variant. `src/app.html` carries
 * `DEFAULT_ACCENT` on the root element, so a stop is never undefined, not even on
 * the first paint of the prerendered shell.
 *
 * The accent reaches everything the stylesheet draws, and nothing else. The chrome
 * of an installed site, the `theme_color` of the manifest and the favicon, stays
 * the blue it was authored in: both are static files, and no build step may write
 * into `static/`.
 *
 * The vocabulary is deliberately the one of `src/lib/config/palette.ts`, which
 * names the colour of a category. The two lists mean different things, a chip
 * against a whole site, and neither derives from the other, but a reader should
 * not have to learn «cyan» twice. «Pierre» is the one palette colour missing
 * here: an accent carries links and buttons, and a grey one leaves them looking
 * disabled.
 *
 * @author Claude
 */

import { ACCENT_KEYS } from "./accent-keys.ts";
import * as m from "#lib/locales/messages.js";

export { ACCENT_KEYS, DEFAULT_ACCENT } from "./accent-keys.ts";

export interface Accent {
    key: string;
    label: string;
}

const LABELS: Readonly<Record<string, () => string>> = {
    bleu: m.accents_blue,
    vert: m.accents_green,
    ambre: m.accents_amber,
    violet: m.accents_violet,
    rose: m.accents_pink,
    cyan: m.accents_cyan
};

export const ACCENTS: readonly Accent[] = ACCENT_KEYS.map( ( key ) => ( { key, label: LABELS[ key ]() } ) );
