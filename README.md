# Programme Designer

A visual tool for designing *programmes* in the sense of Karl Gerstner's *Designing Programmes* (1964). Instead of designing one solution, the designer sets the conditions from which many solutions can be made. Version 1 covers systems like Carro 64 (Gerstner, 1958): square pieces in a frame, carrying a designed colour series, arranged by rules.

- **Designer** decides *what*: pieces, series, field, labels and which moves are allowed. Each condition is **Fixed** or **Open**.
- **Innovator** decides *how*: which allowed moves to use, and in which order (a **recipe**). The same programme and recipe always give the same **outcome**.
- **Evolve** breeds recipes inside the designer's conditions, Blind Watchmaker style: a parent in the centre of a 3×3 grid, eight children each with one gene changed, and you pick the next parent.

Everything runs in the browser. There is no backend. Work autosaves to `localStorage`, programmes import and export as `.json` files, and published versions and drafts are kept in a Library in the same browser.

The interface follows the IEC Lab (Heron-Group/Research): dark by default with a light theme, a 48px toolbar, a 260px left panel, a dotted pan/zoom canvas with a status bar, and a 300px inspector. Press `?` in the app for the keyboard shortcuts.

## Running it

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # engine unit tests (Vitest)
npm run build    # typecheck + production build
```

## Structure

```
src/engine/      Pure, framework-free TypeScript. The UI only calls this.
  types.ts         Programme, Condition, Recipe, Outcome
  series.ts        buildSeries: OKLCH interpolation along a route and spacing
  moves.ts         reverse, swap, shift, zigzag (a8), interleave (a9)
  placement.ts     rows, fold (b1), spiral, magic square (b11), custom paths
  combine.ts       repeat, mirror, rotate (pinwheel), negative
  chance.ts        mulberry32 and a count-preserving seeded shuffle
  render.ts        render(programme, recipe): the whole pipeline
  space.ts         spaceSize: arrangements and reachable recipes
  validate.ts      blocking errors and warnings
  recipe.ts        recipe variants, normalising, codes, plain-language descriptions
  programme.ts     import parsing, field-size changes
  templates.ts     Carro (the one template in the UI) and carro64(), kept for tests
  evolve/          genes (the open conditions, in the IEC Lab's EnumGene format), breeding, runs, tests
  engine.test.ts
src/index.css      theme tokens (copied from the IEC Lab) and Tailwind v4
src/ui/
  primitives.tsx   Tabs, IconButton, Toggle, SectionHeader, EmptyState, Badge (from the IEC Lab)
  fields.tsx       NumberField with scrub label, TextField, FieldRow, Segmented (from the IEC Lab)
  icons.tsx        16px line icons
  uiStore.ts       UI state (zustand): role, selection, views, overlays, theme
  store.ts         the programme and its undo history
  library.ts       published versions and drafts
  designer/        Conditions and Library lists, inspector (Design / Learn), canvas views, path drawing
  innovator/       Recipe and History, outcome canvas, programme card (Programme / Learn)
  evolve/          Run and History, the 3×3 grid, inspector (Programme / Learn / Genes)
  evolveStore.ts   the Evolve run, autosaved under its own localStorage key
  components/      Frame, pan/zoom canvas, series strip and ring, OKLCH popover, move animations
```

## Notes

- Stack: Vite, React, TypeScript, Tailwind CSS v4 and zustand, matching the IEC Lab.
- `element.shape` and `variable` stay in the data model, locked to `'square'` and `'colour'`, so more shapes and properties can be added later.
- Recipe counts ignore chance seeds. The status bar shows counts exactly up to a million, then as 10^x.
- Tightness compares the recipes the toolbox reaches with the recipes a fully open toolbox would reach (every move, parameter and option), on a log scale.
- Zigzag centres and swap pairs are stored 0-based and shown 1-based in the UI.
- Evolve genes are ordered enums. From the default recipe every gene sits at the start of its options, so a ±step child can only move it one way, and empty move slots all give the same first move; the first generation can therefore have fewer than eight distinct children.
