<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Language (i18n)

See `docs/decisions/0005-i18n-vi-en.md`.

- UI text lives in `messages/vi.json` and `messages/en.json` (next-intl, no locale in the URL). Keys are nested by screen; add every key to both files. `messages/vi.json` types the keys (`src/i18n/next-intl.d.ts`).
- The locale comes from the `NEXT_LOCALE` cookie (default `vi`), so anything translated on the server reads runtime data and must sit inside `<Suspense>` (cacheComponents). The root layout already wraps the app in one.
- Page titles use `generateMetadata` with `getTranslations`, not a static `metadata` object with text.
- API errors: `apiErrorMessage` in `src/lib/api-error.ts` translates by `code`.
- `src/i18n/i18n.test.ts` fails on Vietnamese text outside the message files (comments and tests are skipped).
- Code comments are written in English. Vietnamese belongs only in the message files.
