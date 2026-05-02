# Contributing

## Requirements

- Node.js 18+
- Inkscape (only needed for `smoke:export` and `validate:host`)

## Setup

```bash
npm install
npm run check       # TypeScript
npm run smoke       # basic flow
npm run smoke:create
```

## Before opening a PR

- All smoke tests should pass (`npm run smoke`, `smoke:create`, `smoke:layers`, `smoke:transform`, `smoke:style`)
- TypeScript check should be clean (`npm run check`)
- Keep changes focused; avoid mixing unrelated cleanups with feature work

## Scope

This project is intentionally narrow. Before adding something new, consider whether it fits:

**Fits:**
- New creation tools for common SVG primitives (if simple and deterministic)
- Improved querying/filtering on existing tools
- Better error messages or clearer docs
- Export formats supported by Inkscape's CLI

**Probably doesn't fit (yet):**
- Path editing or boolean operations
- Arbitrary Inkscape action passthrough
- Multi-document sessions
- Advanced layer management

When in doubt, open an issue first to discuss scope before implementing.

## Code style

- TypeScript, strict mode
- No framework dependencies beyond `@modelcontextprotocol/sdk`, `fast-xml-parser`, and `zod`
- Keep tool handlers thin — validate input, call domain/svg helpers, return structured output
- Prefer explicit failures over silent partial behavior

## Filing issues

Use GitHub Issues. Include:
- What you tried
- What happened
- What you expected
- Inkscape version (if export-related)
- OS and Node version
