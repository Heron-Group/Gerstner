# Programme Designer

A visual tool for designing *programmes* in the sense of Karl Gerstner's *Designing Programmes* (1964). Instead of designing one solution, the designer sets the conditions from which many solutions can be made. Version 1 covers systems like Carro 64 (Gerstner, 1958): square pieces in a frame, carrying a designed colour series, arranged by rules.

- **Designer** decides *what*: pieces, series, field, labels and which moves are allowed. Each condition is **Fixed** or **Open**.
- **Innovator** decides *how*: which allowed moves to use, and in which order (a **recipe**). The same programme and recipe always give the same **outcome**.

Everything runs in the browser. There is no backend. Work autosaves to `localStorage`, and programmes import and export as `.json` files.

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
  templates.ts     Carro 64 and Blank
  engine.test.ts
src/ui/
  designer/        Conditions checklist, Inspector panels, Moves panel, canvas and coverage sheet
  innovator/       Recipe builder, outcome canvas, programme card
  components/      Frame, series strip and ring, OKLCH picker, move animations, path drawer
  tokens.css       design tokens (type, spacing, radii, colours)
```

## Notes

- The IEC lab's stack couldn't be checked, so this uses the brief's fallback: Vite, React, TypeScript and CSS modules.
- `element.shape` and `variable` stay in the data model, locked to `'square'` and `'colour'`, so more shapes and properties can be added later.
- Recipe counts ignore chance seeds, as the brief specifies. Counts below a billion are shown exactly, and larger ones as "about 10ⁿ".
- Zigzag centres and swap pairs are stored 0-based and shown 1-based in the UI.
