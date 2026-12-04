import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { PROJECT_NAME } from './config';

describe('App', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders the project name as the title', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => undefined)));
    render(<App />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(PROJECT_NAME);
  });

  it('shows "up" when the backend health check succeeds', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ status: 'UP' }), { status: 200 }))
    );
    render(<App />);
    expect(await screen.findByText('up')).toBeInTheDocument();
  });

  it('shows "down" when the backend is unreachable', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    render(<App />);
    expect(await screen.findByText('down')).toBeInTheDocument();
  });
});
