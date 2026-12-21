<script lang="ts">
    /**
     * Root layout: installs the dataset, then frames every page.
     *
     * @author Claude
     */
    import "../app.css";
    import { asset } from "$app/paths";
    import * as env from "$app/env/public";
    import type { LayoutData } from "./$types";
    import { onNavigate } from "$app/navigation";
    import * as m from "#lib/locales/messages.js";
    import Alert from "flowbite-svelte/Alert.svelte";
    import { wiki } from "#lib/state/wiki.svelte.ts";
    import { sound } from "#lib/state/sound.svelte.ts";
    import { search } from "#lib/state/search.svelte.ts";
    import { reading } from "#lib/state/reading.svelte.ts";
    import { FLOWBITE_THEME } from "#lib/config/forms.ts";
    import { onMount, untrack, type Snippet } from "svelte";
    import { platform } from "#lib/state/platform.svelte.ts";
    import PageMeta from "#lib/components/layout/PageMeta.svelte";
    import UndoToast from "#lib/components/layout/UndoToast.svelte";
    import ThemeProvider from "flowbite-svelte/ThemeProvider.svelte";
    import SiteHeader from "#lib/components/layout/SiteHeader.svelte";
    import SyncPrompt from "#lib/components/layout/SyncPrompt.svelte";
    import ThumbSearch from "#lib/components/layout/ThumbSearch.svelte";
    import { getLocale, getTextDirection } from "#lib/locales/runtime.js";
    import PageSkeleton from "#lib/components/layout/PageSkeleton.svelte";
    import SearchDialog from "#lib/components/layout/SearchDialog.svelte";
    import BreakingBanner from "#lib/components/live/BreakingBanner.svelte";
    import BackupReminder from "#lib/components/layout/BackupReminder.svelte";
    import ConnectionStatus from "#lib/components/layout/ConnectionStatus.svelte";

    interface Props {
        data: LayoutData;
        children: Snippet;
    }

    const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

    /** Room left under the page for the search bar a reading phone carries at its foot. */
    const THUMB_CLEARANCE = "max-lg:pb-[calc(4.25rem+env(safe-area-inset-bottom))]";

    /** Height the toasts stand at on a reading phone, above that search bar. */
    const TOAST_CLEARANCE = "max-lg:bottom-[calc(5.25rem+env(safe-area-inset-bottom))]";

    let { data, children }: Props = $props();
    let canTrack = $state( false );

    /**
     * Tells whether the analytics scripts may load for this visitor.
     *
     * The recorder has no privacy option and the tracker ignores Global Privacy
     * Control, so honouring Do Not Track or GPC means never loading them. Runs
     * in `onMount` since the prerender cannot read the browser's preference.
     * The cast covers GPC, missing from TypeScript's DOM library.
     *
     * @returns `true` when the visitor sends no opt-out signal that applies.
     * @author Claude
     */
    const isTrackingAllowed = (): boolean =>
    {
        const privacyNavigator = navigator as Navigator & { globalPrivacyControl?: boolean };
        const respectOptOut = env.PUBLIC_ANALYTICS_RESPECT_DNT;
        const dntRequested = [ "1", "yes" ].includes( privacyNavigator.doNotTrack ?? "" );
        const gpcRequested = privacyNavigator.globalPrivacyControl === true;
        const optedOut = dntRequested || gpcRequested;

        return !( respectOptOut && optedOut );
    };

    onMount( () =>
    {
        canTrack = isTrackingAllowed();
    } );

    /**
     * Address of the tab icon: the wiki's own logo once one is set, the bundled
     * default otherwise.
     *
     * Kept as a single `<link>` whose `href` changes, rather than toggling
     * between two `<link>` elements through an `{#if}`. The latter is what made
     * the default favicon stick in some browsers even after a logo was saved:
     * removing and inserting a fresh node raced the browser's own favicon
     * lookup, which some engines only redo when the existing `<link>` changes in
     * place. A single reactive node cannot lose that race.
     */
    const favicon = $derived( wiki.meta.logo || asset( "assets/favicons/favicon.svg" ) );

    /** Only the bundled default is actually an svg; an author's logo can be anything. */
    const faviconType = $derived( wiki.meta.logo ? undefined : "image/svg+xml" );

    /**
     * Crossfades the two pages during a client side navigation.
     *
     * The callback given to the browser is what it snapshots around, so the
     * promise SvelteKit waits on has to be resolved from inside it, and the
     * navigation has to be awaited before the second snapshot is taken.
     *
     * A browser without the api, or a reader who asked for less motion, simply
     * swaps the page: this is the sole place where that choice is made, which is
     * why nothing in `app.css` repeats it.
     *
     * Reaching the page already open is the other case left alone. Nothing moves
     * on screen, so crossfading a page with itself would only read as a jolt.
     *
     * @param navigation Navigation about to happen.
     * @returns A promise resolved once the outgoing page has been captured.
     * @author Claude
     */
    onNavigate( ( navigation ) =>
    {
        const destination = navigation.to?.url.pathname;
        const staysOnPage = destination === undefined || destination === navigation.from?.url.pathname;

        const animatable = typeof document.startViewTransition === "function"
          && !window.matchMedia( REDUCED_MOTION ).matches;

        if ( staysOnPage || !animatable )
        {
            return;
        }

        return new Promise<void>( ( resolve ) =>
        {
            document.startViewTransition( async () =>
            {
                resolve();
                await navigation.complete;
            } );
        } );
    } );

    // Effects never run while prerendering, so the dataset is installed here as
    // well: this is what puts the content into the static HTML.
    untrack( () => wiki.hydrate( data.dataset ) );

    // Keeps the store in sync when the loaded data changes, and does nothing
    // on mount since `hydrate` ignores an unchanged source.
    $effect.pre( () =>
    {
        wiki.hydrate( data.dataset );
    } );

    $effect( () =>
    {
        wiki.loadOverlay();
        platform.detect();
        reading.load();
        sound.load();
    } );

    /*
     * Paints the site in the accent chosen in the settings.
     *
     * The key is written on the root element rather than resolved into colours
     * here: `app.css` holds the six ramps, so this stays out of the way of the
     * dark theme, which retouches a stop of its own. Running in an effect is what
     * keeps the prerendered HTML free of overlay data; the first paint already
     * carries the stored accent, written by the script of `app.html`, so this only
     * ever changes the colour when the settings do.
     */
    $effect( () =>
    {
        document.documentElement.dataset.accent = wiki.meta.accent;
    } );

    /*
     * Declares the language the interface is actually read in.
     *
     * A prerendered page bakes the base locale into `<html lang>`, and the client
     * swaps to the stored or preferred one on hydration without touching it, so a
     * screen reader went on reading French copy with an English voice. The
     * locale never changes without a reload, which is why this runs once.
     */
    $effect( () =>
    {
        const locale = getLocale();

        document.documentElement.lang = locale;
        document.documentElement.dir = getTextDirection( locale );
    } );

    /**
     * Opens the search palette on Ctrl+K or Cmd+K.
     *
     * @param event Keyboard event on the window.
     * @author Claude
     */
    const onKeydown = ( event: KeyboardEvent ): void =>
    {
        if ( ( event.ctrlKey || event.metaKey ) && event.key.toLowerCase() === "k" )
        {
            event.preventDefault();
            search.open = true;
        }
    };
</script>

<svelte:head>
    <link rel="icon" href={favicon} type={faviconType} sizes="any" />
    <link rel="manifest" href={asset( "manifest.webmanifest" )} />

    {#if env.PUBLIC_ANALYTICS_ENABLED && canTrack}
        <script
            src={env.PUBLIC_ANALYTICS_ENDPOINT + "/script.js"}
            defer
            data-errors="true"
            data-release={env.PUBLIC_VERSION}
            data-website-id={env.PUBLIC_ANALYTICS_PROJECT_ID}
            data-performance="true"
            data-environment={env.PUBLIC_ANALYTICS_ENVIRONMENT}
            data-do-not-track={env.PUBLIC_ANALYTICS_RESPECT_DNT}
            data-exclude-hash="true"
            data-exclude-search="true"
        ></script>

        <script
            src={env.PUBLIC_ANALYTICS_ENDPOINT + "/recorder.js"}
            defer
            data-website-id={env.PUBLIC_ANALYTICS_PROJECT_ID}
        ></script>
    {/if}
</svelte:head>

<svelte:window onkeydown={onKeydown} />

<ThemeProvider theme={FLOWBITE_THEME}>
    <a
        href="#main-content"
        class="bg-accent-600 focus:ring-accent-500 sr-only rounded-full px-4 py-2 text-sm font-medium text-white
               focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-60 focus:ring-2 focus:ring-offset-2"
    >
        {m.layout_skip_link()}
    </a>

    <BreakingBanner />

    <SiteHeader onsearch={() => ( search.open = true )} />

    <main
        id="main-content"
        tabindex="-1"
        class="flex-1 focus:outline-none {reading.enabled ? THUMB_CLEARANCE : ""}"
    >
        {#if wiki.ready}
            {@render children()}
        {:else}
            <PageMeta title={m.meta_title_fallback()} />
            <PageSkeleton />
        {/if}
    </main>

    {#if reading.enabled}
        <ThumbSearch onsearch={() => ( search.open = true )} />
    {/if}

    <SearchDialog bind:open={search.open} />

    <div
        class="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-start gap-2 sm:inset-x-6
               {reading.enabled ? TOAST_CLEARANCE : ""}"
    >
        {#if wiki.storageError}
            <Alert color="red" class="pointer-events-auto w-full max-w-md max-sm:max-w-none" role="alert">
                {wiki.storageError}
            </Alert>
        {/if}

        <SyncPrompt />
        <BackupReminder />
        <ConnectionStatus />
        <UndoToast />
    </div>
</ThemeProvider>
