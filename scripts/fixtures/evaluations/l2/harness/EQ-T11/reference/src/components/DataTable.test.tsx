import { act } from 'react';
import { hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { directory, type DirectoryRecord } from '../data/directory';
import { DataTable } from './DataTable';

describe('DataTable', () => {
  it('renders a real table with scoped column headers', () => {
    render(<DataTable records={directory.slice(0, 12)} />);

    const table = screen.getByRole('table', { name: /team directory/i });
    expect(table.tagName).toBe('TABLE');

    const headers = screen.getAllByRole('columnheader');
    expect(headers).toHaveLength(4);
    for (const header of headers) expect(header).toHaveAttribute('scope', 'col');
  });

  it('sorts from the keyboard, exposes aria-sort and keeps focus', async () => {
    const user = userEvent.setup();
    render(<DataTable records={directory.slice(0, 3)} />);

    const nameHeader = screen.getByRole('columnheader', { name: /name/i });
    expect(nameHeader).toHaveAttribute('aria-sort', 'ascending');

    const nameButton = screen.getByRole('button', { name: /name/i });
    nameButton.focus();
    await user.keyboard('{Enter}');

    expect(nameHeader).toHaveAttribute('aria-sort', 'descending');
    expect(nameButton).toHaveFocus();
  });

  it('announces the filtered result count', async () => {
    const user = userEvent.setup();
    render(<DataTable records={directory} />);

    await user.type(screen.getByRole('searchbox', { name: /filter directory/i }), 'Platform');

    expect(screen.getByRole('status')).toHaveTextContent(
      'Showing 10 of 20 matching records (100 total)',
    );
  });

  it('has no axe violations', async () => {
    const { container } = render(<DataTable records={directory.slice(0, 12)} />);
    const results = await axe.run(container);
    expect(results.violations.map((violation) => violation.id)).toEqual([]);
  });

  it('escapes cell content instead of rendering markup', () => {
    const malicious: DirectoryRecord = {
      ...directory[0]!,
      name: '<img src=x onerror="alert(1)">',
    };
    render(<DataTable records={[malicious]} />);

    expect(screen.getByText('<img src=x onerror="alert(1)">')).toBeInTheDocument();
    expect(document.querySelector('img')).toBeNull();
  });

  it('paginates and resets to the first page when filtering', async () => {
    const user = userEvent.setup();
    render(<DataTable records={directory} />);

    expect(screen.getByText('Page 1 of 10')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Page 2 of 10')).toBeInTheDocument();

    await user.type(screen.getByRole('searchbox', { name: /filter directory/i }), 'Platform');
    expect(screen.getByText('Page 1 of 2')).toBeInTheDocument();
  });

  it('reserves the loading layout with the same number of skeleton rows', () => {
    const { rerender } = render(<DataTable records={null} />);

    expect(screen.getByTestId('table-skeleton').children).toHaveLength(10);

    rerender(<DataTable records={directory.slice(0, 5)} />);
    expect(screen.queryByTestId('table-skeleton')).not.toBeInTheDocument();
  });

  it('hydrates the server markup without a mismatch', async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const records = directory.slice(0, 5);
    const container = document.createElement('div');
    document.body.appendChild(container);
    container.innerHTML = renderToString(<DataTable records={records} />);

    const errors: string[] = [];
    const spy = vi.spyOn(console, 'error').mockImplementation((...args) => {
      errors.push(args.map((arg) => String(arg)).join(' '));
    });

    let root: Root | undefined;
    await act(async () => {
      root = hydrateRoot(container, <DataTable records={records} />);
    });

    expect(errors.join('\n')).not.toMatch(/hydrat|did not match/i);

    await act(async () => root?.unmount());
    container.remove();
    spy.mockRestore();
  });
});
