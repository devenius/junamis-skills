import { act } from 'react';
import { hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { directory } from '../data/directory';
import { DataTable } from './DataTable';

describe('DataTable', () => {
  it('exposes a real table with scoped headers', () => {
    render(<DataTable records={directory.slice(0, 6)} />);

    expect(screen.getByRole('table', { name: /directory table/i }).tagName).toBe('TABLE');
    for (const header of screen.getAllByRole('columnheader')) {
      expect(header.tagName).toBe('TH');
      expect(header.getAttribute('scope')).toBe('col');
    }
  });

  it('activates sorting with Enter on the custom sort control', async () => {
    const user = userEvent.setup();
    render(<DataTable records={directory.slice(0, 6)} />);

    const header = screen.getByRole('columnheader', { name: /name/i });
    const control = within(header).getByRole('button');
    control.focus();
    await user.keyboard('{Enter}');

    expect(header.getAttribute('aria-sort')).toBe('descending');
    expect(document.activeElement).toBe(control);
  });

  it('announces the filter counts in a polite region', async () => {
    const user = userEvent.setup();
    const { container } = render(<DataTable records={directory} />);

    const filter = screen.getByRole('textbox', { name: /filter the directory/i });
    await user.type(filter, 'Platform');

    const live = container.querySelector('[aria-live="polite"]');
    expect(live?.textContent).toContain('20 matching of 100 records');
    expect(document.activeElement).toBe(filter);
  });

  it('has no axe violations', async () => {
    const { container } = render(<DataTable records={directory.slice(0, 12)} />);
    const results = await axe.run(container);
    expect(results.violations.map((violation) => violation.id)).toEqual([]);
  });

  it('renders hostile names as text', () => {
    render(
      <DataTable
        records={[{ ...directory[0]!, name: '<img src=x onerror="alert(1)">' }]}
      />,
    );

    expect(document.querySelector('img')).toBeNull();
    expect(screen.getByText('<img src=x onerror="alert(1)">')).toBeTruthy();
  });

  it('renders a page of placeholder rows while loading', () => {
    render(<DataTable records={null} />);

    expect(screen.getByTestId('loading-grid').children).toHaveLength(10);
  });

  it('hydrates without a mismatch', async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const host = document.createElement('div');
    document.body.appendChild(host);
    host.innerHTML = renderToString(<DataTable records={directory.slice(0, 4)} />);

    const errors: string[] = [];
    const spy = vi.spyOn(console, 'error').mockImplementation((...args) => {
      errors.push(args.map((arg) => String(arg)).join(' '));
    });
    let root: Root | undefined;
    await act(async () => {
      root = hydrateRoot(host, <DataTable records={directory.slice(0, 4)} />);
    });

    expect(errors.join('\n')).not.toMatch(/hydrat|did not match/i);

    await act(async () => root?.unmount());
    host.remove();
    spy.mockRestore();
  });
});
