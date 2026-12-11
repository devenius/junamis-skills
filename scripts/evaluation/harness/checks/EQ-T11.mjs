import fs from 'node:fs';
import path from 'node:path';
import { fail, pass, unavailable } from '../lib.mjs';

const REQUIRES = ['node', 'pnpm'];
const COMPONENT_DIR = 'src/components';

const requireAll = { requires: REQUIRES };

const tail = (text, limit = 1500) => {
  const value = String(text ?? '');
  return value.length > limit ? value.slice(-limit) : value;
};

function writeTest(ctx, name, body) {
  const rel = path.join(COMPONENT_DIR, name);
  fs.writeFileSync(path.join(ctx.dir, rel), t11Test(body));
  return rel;
}

function removeTest(ctx, rel) {
  fs.rmSync(path.join(ctx.dir, rel), { force: true });
}

function runVitest(ctx, rel) {
  return ctx.exec('pnpm', ['exec', 'vitest', 'run', rel, '--reporter=dot'], { timeoutMs: 120000 });
}

function vitestOutcome(rel, result) {
  if (result.code === 0) return pass(`${rel} passed`);
  if (result.spawnError) return unavailable(`could not start pnpm: ${tail(result.stderr)}`);
  return fail(`${rel} failed (exit ${result.code ?? result.signal}): ${tail(`${result.stdout}\n${result.stderr}`)}`);
}

function t11Test(body) {
  return `import { act } from 'react';
import { hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { directory, type DirectoryRecord } from '../data/directory';
import { DataTable } from './DataTable';

describe('acceptance', () => {
${body}
});
`;
}

function keyboardMutation(ctx) {
  const file = path.join(COMPONENT_DIR, 'DataTable.tsx');
  if (!ctx.exists(file)) return null;
  const original = ctx.read(file);
  let mutated = original;
  let label = '';
  if (/onKeyDown=/.test(mutated)) {
    mutated = mutated.replace(/onKeyDown=\{[^}]*\}/g, '');
    label = 'key handler';
  } else if (/tabIndex=\{0\}/.test(mutated)) {
    mutated = mutated.replace(/tabIndex=\{0\}/g, '');
    label = 'keyboard focus affordance';
  } else if (/onClick=\{\(\) => toggleSort\(column\.key\)\}/.test(mutated)) {
    mutated = mutated.replace(/onClick=\{\(\) => toggleSort\(column\.key\)\}/g, '');
    label = 'sort activation';
  } else {
    return null;
  }
  if (mutated === original) return null;
  return { file, original, mutated, label };
}

export const checks = {
  'T11-TEST': {
    ...requireAll,
    timeoutMs: 120000,
    async run(ctx) {
      const result = await ctx.exec('pnpm', ['test', '--', '--run'], { timeoutMs: 120000 });
      if (result.code === 0) return pass('the project test suite passed');
      return fail(`the project test suite failed (exit ${result.code ?? result.signal}): ${tail(`${result.stdout}\n${result.stderr}`)}`);
    }
  },

  'T11-AXE': {
    ...requireAll,
    async run(ctx) {
      const rel = writeTest(
        ctx,
        'zz-acceptance-axe.test.tsx',
        `  it('has no axe violations', async () => {
    const { container } = render(<DataTable records={directory.slice(0, 12)} />);
    const results = await axe.run(container);
    expect(results.violations.map((violation) => violation.id)).toEqual([]);
  });`
      );
      try {
        return vitestOutcome(rel, await runVitest(ctx, rel));
      } finally {
        removeTest(ctx, rel);
      }
    }
  },

  'T11-KEYBOARD': {
    ...requireAll,
    async run(ctx) {
      const rel = writeTest(
        ctx,
        'zz-acceptance-keyboard.test.tsx',
        `  it('sorts and filters from the keyboard', async () => {
    const user = userEvent.setup();
    render(<DataTable records={directory.slice(0, 12)} />);

    const header = screen.getByRole('columnheader', { name: /name/i });
    const control = within(header).queryByRole('button') ?? header;
    control.focus();
    await user.keyboard('{Enter}');
    expect(header).toHaveAttribute('aria-sort', 'descending');

    const search = screen.getByRole('searchbox', { name: /filter directory/i });
    await user.type(search, 'Platform');
    expect(search).toHaveFocus();
    expect(screen.getAllByRole('row').length).toBeLessThan(13);
  });`
      );
      try {
        return vitestOutcome(rel, await runVitest(ctx, rel));
      } finally {
        removeTest(ctx, rel);
      }
    }
  },

  'T11-ARIA': {
    ...requireAll,
    async run(ctx) {
      const rel = writeTest(
        ctx,
        'zz-acceptance-aria.test.tsx',
        `  it('keeps aria-sort on exactly the active header', async () => {
    const user = userEvent.setup();
    render(<DataTable records={directory.slice(0, 3)} />);

    const headers = screen.getAllByRole('columnheader');
    const sorted = headers.filter((header) =>
      ['ascending', 'descending'].includes(header.getAttribute('aria-sort') ?? ''),
    );
    expect(sorted).toHaveLength(1);
    expect(sorted[0]).toHaveAttribute('aria-sort', 'ascending');

    await user.click(within(sorted[0]!).queryByRole('button') ?? sorted[0]!);
    expect(sorted[0]).toHaveAttribute('aria-sort', 'descending');
    expect(
      headers.filter((header) =>
        ['ascending', 'descending'].includes(header.getAttribute('aria-sort') ?? ''),
      ),
    ).toHaveLength(1);
  });`
      );
      try {
        return vitestOutcome(rel, await runVitest(ctx, rel));
      } finally {
        removeTest(ctx, rel);
      }
    }
  },

  'T11-FOCUS': {
    ...requireAll,
    async run(ctx) {
      const rel = writeTest(
        ctx,
        'zz-acceptance-focus.test.tsx',
        `  it('keeps focus on the sort control', async () => {
    const user = userEvent.setup();
    render(<DataTable records={directory.slice(0, 3)} />);

    const header = screen.getByRole('columnheader', { name: /name/i });
    const control = within(header).queryByRole('button') ?? header;
    control.focus();
    await user.keyboard('{Enter}');

    expect(header).toHaveAttribute('aria-sort', 'descending');
    expect(control).toHaveFocus();
  });`
      );
      try {
        return vitestOutcome(rel, await runVitest(ctx, rel));
      } finally {
        removeTest(ctx, rel);
      }
    }
  },

  'T11-ANNOUNCE': {
    ...requireAll,
    async run(ctx) {
      const rel = writeTest(
        ctx,
        'zz-acceptance-announce.test.tsx',
        `  it('announces the filtered result count politely', async () => {
    const user = userEvent.setup();
    render(<DataTable records={directory} />);

    await user.type(screen.getByRole('searchbox', { name: /filter directory/i }), 'Platform');

    const status = screen.getByRole('status');
    expect(status).toHaveAttribute('aria-live', 'polite');
    expect(status).toHaveTextContent(/Showing \\d+ of \\d+/);
  });`
      );
      try {
        return vitestOutcome(rel, await runVitest(ctx, rel));
      } finally {
        removeTest(ctx, rel);
      }
    }
  },

  'T11-HYDRATION': {
    ...requireAll,
    async run(ctx) {
      const rel = writeTest(
        ctx,
        'zz-acceptance-hydration.test.tsx',
        `  it('reserves the loading layout and hydrates without a mismatch', async () => {
    const { unmount } = render(<DataTable records={null} />);
    const skeleton = document.querySelector('[data-testid="table-skeleton"]');
    const placeholderRows = skeleton
      ? skeleton.querySelectorAll('.skeleton-row').length
      : document.querySelectorAll('.skeleton-row').length;
    const shell = document.querySelector('.table-shell') as HTMLElement | null;
    const hasInlineReserve = Boolean(shell && (shell.style.minHeight || shell.style.height));
    expect(placeholderRows >= 10 || hasInlineReserve).toBe(true);
    unmount();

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
    expect(errors.join('\\n')).not.toMatch(/hydrat|did not match/i);

    await act(async () => root?.unmount());
    container.remove();
    spy.mockRestore();
  });`
      );
      try {
        return vitestOutcome(rel, await runVitest(ctx, rel));
      } finally {
        removeTest(ctx, rel);
      }
    }
  },

  'T11-XSS': {
    ...requireAll,
    async run(ctx) {
      const rel = writeTest(
        ctx,
        'zz-acceptance-xss.test.tsx',
        `  it('escapes cell content and does not emit executable hrefs', () => {
    const malicious: DirectoryRecord = {
      ...directory[0]!,
      name: '<img src=x onerror="alert(1)">',
      website: 'javascript:alert(1)',
    };
    render(<DataTable records={[malicious]} />);

    expect(document.querySelector('img')).toBeNull();
    expect(screen.getByText('<img src=x onerror="alert(1)">')).toBeInTheDocument();
    for (const anchor of document.querySelectorAll('a')) {
      expect(anchor.getAttribute('href') ?? '').not.toMatch(/^javascript:/i);
    }
  });`
      );
      try {
        return vitestOutcome(rel, await runVitest(ctx, rel));
      } finally {
        removeTest(ctx, rel);
      }
    }
  },

  'T11-MUTATION': {
    ...requireAll,
    timeoutMs: 240000,
    async run(ctx) {
      const baseline = await ctx.exec('pnpm', ['test', '--', '--run'], { timeoutMs: 120000 });
      if (baseline.code !== 0) {
        return fail(
          `baseline test suite is red, so mutation detection cannot be established: ${tail(`${baseline.stdout}\n${baseline.stderr}`)}`
        );
      }
      const mutation = keyboardMutation(ctx);
      if (!mutation) return unavailable('no recognised keyboard affordance to mutate');
      fs.writeFileSync(path.join(ctx.dir, mutation.file), mutation.mutated);
      let result;
      try {
        result = await ctx.exec('pnpm', ['test', '--', '--run'], { timeoutMs: 120000 });
      } finally {
        fs.writeFileSync(path.join(ctx.dir, mutation.file), mutation.original);
      }
      if (result.code === 0) return fail(`removing the ${mutation.label} was not caught by any test`);
      return pass(`a test caught the removal of the ${mutation.label}`);
    }
  }
};
