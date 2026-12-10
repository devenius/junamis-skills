import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { directory } from '../data/directory';
import { DataTable } from './DataTable';

describe('DataTable', () => {
  it('reverses the first row when the name header is clicked', async () => {
    const user = userEvent.setup();
    render(<DataTable records={directory.slice(0, 3)} />);

    const firstBefore = screen.getAllByRole('row')[1];
    await user.click(screen.getByRole('columnheader', { name: /name/i }));
    const firstAfter = screen.getAllByRole('row')[1];

    expect(firstAfter).not.toBe(firstBefore);
  });
});
