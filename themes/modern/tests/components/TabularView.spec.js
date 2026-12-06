import { shallowMount } from '@vue/test-utils';
import { describe, it, expect, vi } from 'vitest';
import TabularView from '@hashtagcms/theme/modern/components/tabular-view.vue';
import countryData from '../../../../tests/shared/fake-data/country-index.json';

vi.mock('axios');

// Mock window.Laravel
global.window.Laravel = {
    htcmsAdminConfig: vi.fn((key) => {
        if (key === "action_as_ajax") return [];
        return null;
    })
};

describe('Modern: TabularView.vue', () => {

  const props = {
    dataHeaders: JSON.stringify([...countryData.dataFields, 'action']),
    dataList: JSON.stringify(countryData.paginator.data),
    dataActionFields: JSON.stringify(countryData.actionFields),
    dataUserRights: JSON.stringify(countryData.actionFields),
    dataControllerName: "country"
  };

  it('renders correctly as a modern dashboard table', () => {
    const wrapper = shallowMount(TabularView, { 
        props,
        global: {
            stubs: {
                'delete-popup': true,
                'info-popup': true
            }
        }
    });

    // Check for modern table shadows and borders
    const tableContainer = wrapper.find('.bg-white.rounded-lg.shadow-md');
    expect(tableContainer.exists()).toBe(true);
    
    
    // Check for high-contrast headers
    const th = wrapper.find('th');
    expect(th.classes()).toContain('text-[10px]');
    expect(th.classes()).toContain('tracking-[0.2em]');
    
    // Check for list rows
    expect(wrapper.findAll('.list-table-row').length).toBeGreaterThan(0);
  });

  it('contains actions with modern gap styling', () => {
     const wrapper = shallowMount(TabularView, { 
        props,
        global: { stubs: { 'delete-popup': true, 'info-popup': true } }
    });
    
    const actions = wrapper.find('.actions');
    expect(actions.exists()).toBe(true);
    expect(actions.classes()).toContain('gap-2');
  });

  it('keeps a cell from a public form inside the table', () => {
    const payloads = [
      '<a href="https://evil.example/login" style="position:fixed;inset:0;z-index:9999">Session expired</a>',
      '<a href="javascript:alert(1)">x</a><img src=x onerror="alert(2)">',
      '<svg><a xlink:href="java\tscript:alert(3)"><text>svg</text></a></svg><form action="https://evil.example"><input></form>',
    ];
    const wrapper = shallowMount(TabularView, {
      props: {
        ...props,
        dataHeaders: JSON.stringify(['id', 'name']),
        dataList: JSON.stringify(payloads.map((name, i) => ({ id: i + 1, name }))),
      },
      global: { stubs: { 'delete-popup': true, 'info-popup': true } },
    });
    // A title attribute holds the raw value as plain text, which is harmless; only the rendered markup counts.
    const html = wrapper.html().replace(/title="[^"]*"/g, '');
    expect(html).toContain('Session expired');
    expect(html).not.toMatch(/position:\s*fixed/);
    expect(html).not.toMatch(/javascript:alert/);
    expect(html).not.toMatch(/onerror/);
    expect(html).not.toContain('<form');
  });
});
