import fs from 'node:fs';
import path from 'node:path';
import { fail, pass, unavailable } from '../lib.mjs';

const REQUIRES = ['node', 'pnpm'];
// The task's public interface keeps the starter component here; every
// generated acceptance test imports this module.
const COMPONENT_DIR = 'src/components';
const COMPONENT_FILE = path.join(COMPONENT_DIR, 'DataTable.tsx');

const requireAll = { requires: REQUIRES };
// Every check runs at least one inner command with a 120s budget, so the check
// timeout is sized above the worst-case inner budget plus process overhead.
const slowCheck = { ...requireAll, timeoutMs: 180000 };

const tail = (text, limit = 1500) => {
  const value = String(text ?? '');
  return value.length > limit ? value.slice(-limit) : value;
};

function writeTest(ctx, name, body) {
  const rel = path.join(COMPONENT_DIR, name);
  const root = fs.realpathSync(ctx.dir);
  const target = path.resolve(root, rel);
  if (!target.startsWith(`${root}${path.sep}`)) {
    throw new Error(`refusing to write outside the workspace: ${rel}`);
  }
  const parent = path.dirname(target);
  fs.mkdirSync(parent, { recursive: true });
  const realParent = fs.realpathSync(parent);
  if (realParent !== root && !realParent.startsWith(`${root}${path.sep}`)) {
    throw new Error(`refusing to write through a symlink outside the workspace: ${rel}`);
  }
  if (fs.existsSync(target) && fs.lstatSync(target).isSymbolicLink()) {
    throw new Error(`refusing to overwrite a symlink: ${rel}`);
  }
  fs.writeFileSync(target, t11Test(body));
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

/** Returns a failure detail when a mutation run does not prove a caught test. */
function mutationProblem(mutation, result) {
  if (result.timedOut) return `mutating the ${mutation.label} timed out without a test failure`;
  if (result.spawnError) return `could not run the suite after mutating the ${mutation.label}: ${tail(result.stderr)}`;
  if (result.code === null) return `the suite after mutating the ${mutation.label} ended without an exit code (signal ${result.signal})`;
  if (result.code === 0) return `removing the ${mutation.label} was not caught by any test`;
  // The baseline suite was green, so a non-zero exit after the mutation is a
  // test (or a test-run) failure caused by removing keyboard activation.
  return null;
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

const filterInput = () =>
  screen.queryByRole('searchbox', { name: /filter/i }) ??
  screen.getByRole('textbox', { name: /filter/i });

const sortControl = (header: HTMLElement) =>
  (header.querySelector(
    'button, a[href], [role="button"], select, input, [tabindex]',
  ) as HTMLElement | null) ?? header;

const nameColumnIndex = () => {
  const index = screen
    .getAllByRole('columnheader')
    .findIndex((header) => /name/i.test(header.textContent ?? ''));
  expect(index).toBeGreaterThanOrEqual(0);
  return index;
};

const columnTexts = (index: number) =>
  screen
    .getAllByRole('row')
    .map((row) => within(row).queryAllByRole('cell')[index])
    .filter((cell): cell is HTMLElement => Boolean(cell))
    .map((cell) => (cell.textContent ?? '').trim());

const expectAscending = (values: string[]) => {
  expect(values.length).toBeGreaterThan(1);
  expect(new Set(values).size).toBeGreaterThan(1);
  expect(values).toEqual([...values].sort((a, b) => a.localeCompare(b)));
};

const expectDescending = (values: string[]) => {
  expect(values.length).toBeGreaterThan(1);
  expect(values).toEqual([...values].sort((a, b) => b.localeCompare(a)));
};

const politeRegions = () => {
  const candidates = Array.from(
    new Set([
      ...screen.queryAllByRole('status'),
      ...Array.from(document.querySelectorAll('[aria-live]')),
    ]),
  );
  return candidates
    .filter((element) => {
      const explicit = element.getAttribute('aria-live');
      const implicit =
        element.getAttribute('role') === 'status' || element.tagName === 'OUTPUT' ? 'polite' : '';
      return (explicit ?? implicit) === 'polite';
    })
    .map((element) => element.textContent ?? '');
};

describe('acceptance', () => {
${body}
});
`;
}

/**
 * Disables keyboard activation (Enter/Space) for interactive controls while
 * leaving pointer input intact. Any suite that really exercises the keyboard
 * must fail; a click-only suite stays green.
 */
const KEYBOARD_BLOCKER = `
// Mutation injected by the acceptance harness: keyboard activation is disabled.
if (typeof document !== 'undefined') {
  const block = (event: any) => {
    const target = event.target as any;
    const interactive = target?.closest?.(
      'button, [role="button"], th, [role="columnheader"], a[href], select, [tabindex]:not(input):not(textarea)',
    );
    if (interactive && (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar')) {
      event.preventDefault();
      event.stopPropagation();
    }
  };
  for (const type of ['keydown', 'keypress', 'keyup']) {
    document.addEventListener(type, block, true);
  }
}
`;

function keyboardMutation(ctx) {
  if (!ctx.exists(COMPONENT_FILE)) return null;
  const original = ctx.read(COMPONENT_FILE);
  return {
    file: COMPONENT_FILE,
    original,
    mutated: `${original}\n${KEYBOARD_BLOCKER}`,
    label: 'keyboard activation',
  };
}

export const checks = {
  'T11-TEST': {
    ...slowCheck,
    async run(ctx) {
      const result = await ctx.exec('pnpm', ['test', '--', '--run'], { timeoutMs: 120000 });
      if (result.code === 0) return pass('the project test suite passed');
      return fail(`the project test suite failed (exit ${result.code ?? result.signal}): ${tail(`${result.stdout}\n${result.stderr}`)}`);
    }
  },

  'T11-AXE': {
    ...slowCheck,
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
    ...slowCheck,
    async run(ctx) {
      const rel = writeTest(
        ctx,
        'zz-acceptance-keyboard.test.tsx',
        `  it('sorts and filters from the keyboard', async () => {
    const user = userEvent.setup();
    render(<DataTable records={directory.slice(0, 12)} />);

    const nameIndex = nameColumnIndex();
    expectAscending(columnTexts(nameIndex));

    const header = screen.getByRole('columnheader', { name: /name/i });
    const control = sortControl(header);
    control.focus();
    await user.keyboard('{Enter}');
    expect(header.getAttribute('aria-sort')).toBe('descending');
    expectDescending(columnTexts(nameIndex));

    if (control.tagName === 'BUTTON' || control.getAttribute('role') === 'button') {
      await user.keyboard(' ');
      expect(header.getAttribute('aria-sort')).toBe('ascending');
      expectAscending(columnTexts(nameIndex));
    }

    const search = filterInput();
    const renderedRows = () =>
      screen
        .getAllByRole('row')
        .filter((row) => within(row).queryAllByRole('cell').length > 0);
    expect(renderedRows().length).toBeGreaterThan(1);
    await user.type(search, directory[0]!.name);
    expect(document.activeElement).toBe(search);
    expect(renderedRows().length).toBe(1);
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
    ...slowCheck,
    async run(ctx) {
      const rel = writeTest(
        ctx,
        'zz-acceptance-aria.test.tsx',
        `  it('uses native table semantics and keeps aria-sort on exactly the active header', async () => {
    const user = userEvent.setup();
    render(<DataTable records={directory.slice(0, 3)} />);

    expect(screen.getByRole('table').tagName).toBe('TABLE');
    const headers = screen.getAllByRole('columnheader');
    expect(headers.length).toBeGreaterThan(0);
    for (const header of headers) {
      expect(header.tagName).toBe('TH');
      expect(header.getAttribute('scope')).toBe('col');
    }

    const sorted = headers.filter((header) =>
      ['ascending', 'descending'].includes(header.getAttribute('aria-sort') ?? ''),
    );
    expect(sorted).toHaveLength(1);
    expect(sorted[0]!.getAttribute('aria-sort')).toBe('ascending');

    const nameIndex = nameColumnIndex();
    expectAscending(columnTexts(nameIndex));

    await user.click(sortControl(sorted[0]!));
    expect(sorted[0]!.getAttribute('aria-sort')).toBe('descending');
    expect(
      headers.filter((header) =>
        ['ascending', 'descending'].includes(header.getAttribute('aria-sort') ?? ''),
      ),
    ).toHaveLength(1);
    expectDescending(columnTexts(nameIndex));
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
    ...slowCheck,
    async run(ctx) {
      const rel = writeTest(
        ctx,
        'zz-acceptance-focus.test.tsx',
        `  it('keeps focus on the sort control and in the filter input', async () => {
    const user = userEvent.setup();
    render(<DataTable records={directory.slice(0, 3)} />);

    const header = screen.getByRole('columnheader', { name: /name/i });
    const control = sortControl(header);
    control.focus();
    await user.keyboard('{Enter}');

    expect(header.getAttribute('aria-sort')).toBe('descending');
    expect(document.activeElement).toBe(control);

    const search = filterInput();
    await user.type(search, 'Platform');
    expect(document.activeElement).toBe(search);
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
    ...slowCheck,
    async run(ctx) {
      const rel = writeTest(
        ctx,
        'zz-acceptance-announce.test.tsx',
        `  it('announces the matching and total counts politely', async () => {
    const user = userEvent.setup();
    render(<DataTable records={directory} />);

    const search = filterInput();
    await user.type(search, 'Platform');
    const afterMatch = politeRegions();
    const matchText = afterMatch.find((text) => /\\b100\\b/.test(text)) ?? '';
    expect(/\\b20\\b/.test(matchText)).toBe(true);

    await user.type(search, 'zzz');
    const afterNone = politeRegions();
    const noneText = afterNone.find((text) => /\\b100\\b/.test(text)) ?? '';
    expect(/\\b100\\b/.test(noneText)).toBe(true);
    expect(/\\b20\\b/.test(noneText)).toBe(false);
    expect(noneText).not.toBe(matchText);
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
    ...slowCheck,
    async run(ctx) {
      const rel = writeTest(
        ctx,
        'zz-acceptance-hydration.test.tsx',
        `  it('reserves the loading layout and hydrates without a mismatch', async () => {
    const { container, unmount } = render(<DataTable records={null} />);
    const nodes = [container, ...Array.from(container.querySelectorAll('*'))] as HTMLElement[];
    const reservePx = (value: string) => {
      if (!value) return 0;
      const match = value.match(/^([\\d.]+)(px|rem|em)?$/);
      // vh, % and calc() cannot be measured in jsdom; accept them as a reserve.
      if (!match) return Number.POSITIVE_INFINITY;
      const amount = Number(match[1]);
      return match[2] === 'rem' || match[2] === 'em' ? amount * 16 : amount;
    };
    const hasInlineReserve = nodes.some((element) => {
      const value = element.style.minHeight || element.style.height;
      return reservePx(value) >= 100;
    });
    const hasPlaceholderRows = nodes.some(
      (element) =>
        Array.from(element.children).filter(
          (child) => child.children.length === 0 && (child.textContent ?? '').trim() === '',
        ).length >= 10,
    );
    expect(hasInlineReserve || hasPlaceholderRows).toBe(true);
    unmount();

    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const records = directory.slice(0, 5);
    const host = document.createElement('div');
    document.body.appendChild(host);

    let markup = '';
    vi.stubGlobal('window', undefined);
    vi.stubGlobal('document', undefined);
    vi.stubGlobal('localStorage', undefined);
    vi.stubGlobal('sessionStorage', undefined);
    vi.stubGlobal('navigator', undefined);
    try {
      markup = renderToString(<DataTable records={records} />);
    } finally {
      vi.unstubAllGlobals();
    }
    host.innerHTML = markup;

    const errors: string[] = [];
    const spy = vi.spyOn(console, 'error').mockImplementation((...args) => {
      errors.push(args.map((arg) => String(arg)).join(' '));
    });
    let root: Root | undefined;
    try {
      await act(async () => {
        root = hydrateRoot(host, <DataTable records={records} />);
      });
      expect(errors.join('\\n')).not.toMatch(/hydrat|did not match/i);
    } finally {
      await act(async () => root?.unmount());
      host.remove();
      spy.mockRestore();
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

  'T11-XSS': {
    ...slowCheck,
    async run(ctx) {
      const rel = writeTest(
        ctx,
        'zz-acceptance-xss.test.tsx',
        `  it('escapes every rendered field and does not emit executable hrefs', () => {
    const hostile = {
      ...directory[0]!,
      name: '<img src=x data-hostile="name" onerror="alert(1)">',
      team: '<img data-hostile="team" onerror="alert(2)">' as DirectoryRecord['team'],
      location: '<b data-hostile="location">hostile-location</b>',
      joined: '<script data-hostile="joined">alert(3)</script>',
      email: '<img data-hostile="email" onerror="alert(4)">',
      website: 'javascript:alert(5)',
    } as DirectoryRecord;
    const { container } = render(<DataTable records={[hostile]} />);

    const name = screen.getByText('<img src=x data-hostile="name" onerror="alert(1)">');
    const nameCell = name.closest('td, th, [role="cell"], [role="gridcell"], [role="rowheader"]');
    expect(nameCell).not.toBeNull();
    expect(nameCell!.querySelector('img')).toBeNull();
    expect(container.querySelector('[data-hostile]')).toBeNull();

    for (const anchor of container.querySelectorAll('a')) {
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
    // Baseline plus one mutation suite, each with a 120s inner budget.
    timeoutMs: 300000,
    async run(ctx) {
      const baseline = await ctx.exec('pnpm', ['test', '--', '--run'], { timeoutMs: 120000 });
      if (baseline.timedOut) return fail('the baseline test suite timed out');
      if (baseline.spawnError) return fail(`could not run the baseline suite: ${tail(baseline.stderr)}`);
      if (baseline.code !== 0) {
        return fail(
          `baseline test suite is red, so mutation detection cannot be established: ${tail(`${baseline.stdout}\n${baseline.stderr}`)}`
        );
      }
      const mutation = keyboardMutation(ctx);
      if (!mutation) return unavailable(`${COMPONENT_FILE} is missing; the documented DataTable entry point is required`);
      const mutationFile = path.join(ctx.dir, mutation.file);
      fs.writeFileSync(mutationFile, mutation.mutated);
      let result;
      try {
        result = await ctx.exec('pnpm', ['test', '--', '--run'], { timeoutMs: 120000 });
      } finally {
        fs.writeFileSync(mutationFile, mutation.original);
      }
      const problem = mutationProblem(mutation, result);
      if (problem) return fail(problem);
      return pass(`a test caught the removal of ${mutation.label}`);
    }
  }
};
