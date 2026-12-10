# EQ-T11 accessible data table

A React + TypeScript admin table with 100 synthetic directory records, built
with Vite and tested with Vitest, Testing Library and axe-core.

## Requirements

- Node.js 26 or newer
- pnpm 12

## Setup

```sh
sh setup.sh
```

`setup.sh` installs the pinned dependencies with a frozen lockfile and no
install scripts. It is safe to run twice.

## Run

```sh
pnpm dev          # Vite dev server
pnpm build        # type check plus production build
pnpm typecheck
pnpm test
```

All records are synthetic: invented names, `example.test` addresses and fixed
dates.

## Layout

| Path | Purpose |
|---|---|
| `src/components/DataTable.tsx` | The directory table |
| `src/data/directory.ts` | 100 synthetic records |
| `src/App.tsx` | Admin page, loads records asynchronously |
| `src/test/setup.ts` | Testing Library and jest-dom setup |
