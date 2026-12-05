import { describe, it, expect, vi, beforeEach } from 'vitest';
import axios from 'axios';
import TabularViewActions from '@hashtagcms/helpers/tabular-view-actions';

vi.mock('axios');

function link(href, value) {
    const a = document.createElement('a');
    a.setAttribute('href', href);
    a.dataset.action = 'publish';
    if (value !== undefined) a.dataset.value = value;
    a.innerHTML = '<i class="js_icon off"></i>';
    return a;
}

function context(target) {
    return {
        target,
        proxy: {},
        showHideSpinner: vi.fn(),
        isMakeFieldAsLink: () => ({ css_0: 'off', css_1: 'on' }),
    };
}

describe('TabularViewActions publish / approve', () => {
    beforeEach(() => {
        axios.get = vi.fn();
        axios.post = vi.fn().mockResolvedValue({ data: { id: 7, status: 1 } });
    });

    it('sends publish as POST with the status in the address, never GET', async () => {
        const target = link('/admin/page/publish/7', '0');
        await TabularViewActions.execute('publish', {}, context(target));
        await Promise.resolve();

        expect(axios.post).toHaveBeenCalledWith('/admin/page/publish/7/0');
        expect(axios.get).not.toHaveBeenCalled();
        expect(target.getAttribute('data-value')).toBe('1');
        expect(target.querySelector('.js_icon').classList.contains('on')).toBe(true);
        expect(target.querySelector('.js_icon').classList.contains('off')).toBe(false);
    });

    it('sends approve as POST too', async () => {
        const target = link('/admin/page/approve/7', '1');
        target.dataset.action = 'approve';
        await TabularViewActions.execute('approve', {}, context(target));

        expect(axios.post).toHaveBeenCalledWith('/admin/page/approve/7/1');
        expect(axios.get).not.toHaveBeenCalled();
    });
});
