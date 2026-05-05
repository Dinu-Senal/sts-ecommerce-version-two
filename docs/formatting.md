# Formatting

## Language

TypeScript 5.x, strict mode. `noUncheckedIndexedAccess` enabled. No `any` without an `// eslint-disable-next-line` and a comment explaining why.

## Tools

- **Prettier**: default config except as noted below.
- **ESLint**: `next/core-web-vitals` + `@typescript-eslint/recommended`.
- Run on every commit via a pre-commit hook (`lint-staged`).

## Style Rules

- 2-space indent
- 100 character line length
- Single quotes for strings; double quotes for JSX attributes
- Trailing commas (`es5`)
- Semicolons required
- Arrow function parens always: `(x) => x`, not `x => x`

## Imports

Order, with a blank line between groups:

1. External packages (`react`, `next/...`, `stripe`, etc.)
2. Internal absolute (`@/lib/...`, `@/components/...`)
3. Relative (`./foo`, `../bar`)

Type-only imports use `import type { ... }`.

## Naming

- Files: `kebab-case.ts` / `kebab-case.tsx` (e.g., `product-card.tsx`)
- Components: `PascalCase`
- Functions and variables: `camelCase`
- Constants: `SCREAMING_SNAKE_CASE`
- Types and interfaces: `PascalCase`, no `I` prefix
- DB tables and columns: `snake_case` (e.g., `stock_quantity`)
- React hooks: `useFoo`

## Comments

Comments explain **why**, not what. If a function needs a comment to explain what it does, rename or split it.

The exception: comments noting non-obvious correctness invariants (e.g., "this transaction must run inside the webhook handler to avoid race conditions") are encouraged.
