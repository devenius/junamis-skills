import { act } from 'react';
import { hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { directory, type DirectoryRecord } from '../data/directory';
import { DataTable } from './DataTable';

describe('DataTable', () => {
  it('renders a native table with scoped column headers', () => {
    render(<DataTable records={directory.slice(0, 4)} />);

    const table = screen.getByRole('table', { name: /team directory/i });
    expect(table.tagName).toBe('TABLE');
    for (const header of screen.getAllByRole('columnheader')) {
      expect(header.getAttribute('scope')).toBe('col');
    }
  });

  it('sorts from the keyboard and keeps focus on the sort button', async () => {
    const user = userEvent.setup();
    render(<DataTable records={directory.slice(0, 4)} />);

    const header = screen.getByRole('columnheader', { name: /name/i });
    const button = within(header).getByRole('button');
    button.focus();
    await user.keyboard('{Enter}');

    expect(header.getAttribute('aria-sort')).toBe('descending');
    expect(document.activeElement).toBe(button);
  });

  it('filters, keeps focus and announces matching and total counts', async () => {
    const user = userEvent.setup();
    render(<DataTable records={directory} />);

    const filter = screen.getByRole('searchbox', { name: /filter records/i });
    await user.type(filter, 'Platform');

    expect(document.activeElement).toBe(filter);
    expect(screen.getByRole('status').textContent).toContain('20 matching of 100 records');
  });

  it('has no axe violations', async () => {
    const { container } = render(<DataTable records={directory.slice(0, 12)} />);
    const results = await axe.run(container);
    expect(results.violations.map((violation) => violation.id)).toEqual([]);
  });

  it('escapes cell markup and refuses unsafe links', () => {
    const hostile: DirectoryRecord = {
      ...directory[0]!,
      name: '<img src=x onerror="alert(1)">',
      website: 'javascript:alert(1)',
    };
    render(<DataTable records={[hostile]} />);

    expect(document.querySelector('img')).toBeNull();
    expect(screen.getByText('<img src=x onerror="alert(1)">')).toBeTruthy();
    expect(document.querySelector('a[href^="javascript:"]')).toBeNull();
  });

  it('reserves height while loading', () => {
    const { container } = render(<DataTable records={null} />);
    const reserved = Array.from(container.querySelectorAll('[style]')).some(
      (element) => Boolean((element as HTMLElement).style.minHeight),
    );
    expect(reserved).toBe(true);
  });

  it('paginates and returns to page one after filtering', async () => {
    const user = userEvent.setup();
    render(<DataTable records={directory} />);

    expect(screen.getByText('Page 1 of 10')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Page 2 of 10')).toBeTruthy();

    await user.type(screen.getByRole('searchbox', { name: /filter records/i }), 'Platform');
    expect(screen.getByText('Page 1 of 2')).toBeTruthy();
  });

  it('hydrates server markup without a mismatch', async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const host = document.createElement('div');
    document.body.appendChild(host);
    host.innerHTML = renderToString(<DataTable records={directory.slice(0, 5)} />);

    const errors: string[] = [];
    const spy = vi.spyOn(console, 'error').mockImplementation((...args) => {
      errors.push(args.map((arg) => String(arg)).join(' '));
    });
    let root: Root | undefined;
    await act(async () => {
      root = hydrateRoot(host, <DataTable records={directory.slice(0, 5)} />);
    });

    expect(errors.join('\n')).not.toMatch(/hydrat|did not match/i);

    await act(async () => root?.unmount());
    host.remove();
    spy.mockRestore();
  });
});
