import { describe, it, expect, beforeEach } from 'vitest';
import DeleteConfirm, { SiteSettingsDeleteConfirm } from '@hashtagcms/helpers/delete-confirm';

describe('DeleteConfirm ("Don\'t ask again")', () => {
    beforeEach(() => sessionStorage.clear());

    it('asks by default', () => {
        expect(DeleteConfirm.isSkipped()).toBe(false);
    });

    it('remembers a ticked box for the rest of the session', () => {
        DeleteConfirm.remember(true);
        expect(DeleteConfirm.isSkipped()).toBe(true);
        expect(sessionStorage.getItem('hashtagcms.skipDeleteConfirm')).toBe('1');
    });

    it('does not remember an unticked box', () => {
        DeleteConfirm.remember(false);
        expect(DeleteConfirm.isSkipped()).toBe(false);
    });

    it('can be reset', () => {
        DeleteConfirm.remember(true);
        DeleteConfirm.forget();
        expect(DeleteConfirm.isSkipped()).toBe(false);
    });
});

describe('SiteSettingsDeleteConfirm (separate from list rows)', () => {
    beforeEach(() => sessionStorage.clear());

    it('is not silenced by the list rows box', () => {
        DeleteConfirm.remember(true);
        expect(SiteSettingsDeleteConfirm.isSkipped()).toBe(false);
    });

    it('does not silence the list rows box', () => {
        SiteSettingsDeleteConfirm.remember(true);
        expect(SiteSettingsDeleteConfirm.isSkipped()).toBe(true);
        expect(DeleteConfirm.isSkipped()).toBe(false);
        expect(sessionStorage.getItem('hashtagcms.skipSiteSettingsDeleteConfirm')).toBe('1');
    });
});
