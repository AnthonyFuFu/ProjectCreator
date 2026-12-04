import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App.vue';
import { PROJECT_NAME } from './config';

describe('App', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders the project name as the title', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => undefined)));
    const wrapper = mount(App);
    expect(wrapper.get('h1').text()).toContain(PROJECT_NAME);
    wrapper.unmount();
  });

  it('shows "up" when the backend health check succeeds', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ status: 'UP' }), { status: 200 }))
    );
    const wrapper = mount(App);
    await flushPromises();
    expect(wrapper.get('[data-testid="backend-status"]').text()).toBe('up');
    wrapper.unmount();
  });

  it('shows "down" when the backend is unreachable', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    const wrapper = mount(App);
    await flushPromises();
    expect(wrapper.get('[data-testid="backend-status"]').text()).toBe('down');
    wrapper.unmount();
  });
});
