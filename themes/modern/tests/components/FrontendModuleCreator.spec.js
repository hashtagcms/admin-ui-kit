import { mount } from '@vue/test-utils';
import { describe, it, expect, vi } from 'vitest';
import FrontendModuleCreator from '@hashtagcms/theme/modern/components/frontend-module-creator.vue';

vi.mock('@hashtagcms/helpers/common', async (orig) => ({
  ...(await orig()),
  Toast: { show: vi.fn() },
}));

describe('Modern: FrontendModuleCreator.vue', () => {
  it('ticks the saved flags when editing a module', async () => {
    const saved = { id: 7, name: 'Header', alias: 'MODULE_HEADER', view_name: 'header', data_type: 'Custom',
      site_id: 1, is_mandatory: 1, shared: 1, is_seo_module: 0, live_edit: '1', individual_cache: 0 };
    const wrapper = mount(FrontendModuleCreator, {
      props: { dataResults: JSON.stringify(saved), dataSite: '[]', dataModuleTypes: '[]',
        dataActionPerformed: 'edit', dataBackUrl: '/admin/module', dataFormAction: '/admin/module/save' },
      global: { stubs: { HcAutoSuggest: true, 'hc-auto-suggest': true } },
    });
    await wrapper.vm.$nextTick();
    const ticked = wrapper.findAll('input[type=checkbox]')
      .filter(c => c.element.checked)
      .map(c => c.element.closest('label, div').textContent.replace(/\s+/g, ' ').trim());
    expect(ticked.join('|')).toMatch(/Mandatory/i);
    expect(ticked.join('|')).toMatch(/Shared/i);
    expect(ticked.join('|')).toMatch(/Live Edit/i);
    expect(ticked.join('|')).not.toMatch(/SEO/i);
  });
});
