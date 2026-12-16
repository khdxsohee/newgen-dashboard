# NewGen Dashboard

A pure-JS, dependency-free, modern dashboard with:
- Live-updating metrics & charts (Canvas, no external libs)
- **AssemblyScript module** (`asm.js` / `asm.ts`) for weighted MA, stats, CRC-32
- Navigation: Overview, Analytics, Transactions, Settings
- Export to JSON, toast notifications, responsive layout

## Run
Just open `index.html` in a browser (ES modules — use a local server like `npx serve`).

## Assembly module
`asm.js` contains assembly-style tight loops over typed arrays.
For real WebAssembly: compile `asm.ts` with `asc asm.ts -o asm.wasm` and load it.