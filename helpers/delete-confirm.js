/**
 * Remembers a delete confirm's "Don't ask again" for the rest of the browser session.
 *
 * The choice used to live only in the list component, so it was lost on every page load, every other list
 * and every list refresh, and the confirm came back. It is kept in sessionStorage: closing the browser
 * (or the tab) brings the confirm back, which is the safer default for a destructive action.
 *
 * Each confirm has its own key, so ticking "Don't ask again" on list rows does not also silence
 * the Site settings "Remove selected" confirm (and the other way round).
 */
export const createDeleteConfirm = (storageKey) => ({
    storageKey,

    storage() {
        try {
            return typeof sessionStorage !== 'undefined' ? sessionStorage : null;
        } catch (e) {
            return null; // storage blocked (privacy mode, sandboxed frame)
        }
    },

    /** True when the user ticked "Don't ask again" earlier in this session. */
    isSkipped() {
        const s = this.storage();
        return !!s && s.getItem(this.storageKey) === '1';
    },

    /** Call after a confirmed delete: remembers the choice when the box was ticked. */
    remember(skip) {
        const s = this.storage();
        if (s && skip) s.setItem(this.storageKey, '1');
    },

    forget() {
        const s = this.storage();
        if (s) s.removeItem(this.storageKey);
    },
});

/** List rows (tabular view). */
export const DeleteConfirm = createDeleteConfirm('hashtagcms.skipDeleteConfirm');

/** Site settings > Remove selected (modules, static modules, themes, categories, properties). */
export const SiteSettingsDeleteConfirm = createDeleteConfirm('hashtagcms.skipSiteSettingsDeleteConfirm');

export default DeleteConfirm;
