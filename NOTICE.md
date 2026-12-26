# Notices

## Trademarks and affiliation

OpenRive is an independent project. It is not affiliated with, sponsored by, or endorsed by Rive. "Rive",
"rive.app" and related names and logos are trademarks of their respective owner. References to Rive are made only
to describe interoperability with the `.riv` file format and Rive runtimes.

## Third-party components

- **`@rive-app/canvas-advanced`** — used by the editor to render animations. The package is distributed under the
  MIT license (Copyright © Rive); its wasm binary and JS module are copied to `apps/web/public/rive/` by
  `scripts/copy-wasm.ts`.
- **Example files** — `apps/web/public/examples/off_road_car.riv` and `death_knight.riv` come from the upstream
  runtime's MIT-licensed test assets (Copyright (c) 2020 Rive). The full license text is in
  `apps/web/public/examples/LICENSE-rive-runtime.txt`.
- **Core type definitions** — `packages/rive/src/core-defs.json` and `packages/rive/src/schema.ts` are generated
  from the upstream runtime's generated C++ headers (MIT, Copyright (c) 2020 Rive). The MIT license text is
  reproduced below.
- **Upstream source code** — parts of this project derive from MIT-licensed code (Copyright (c) 2026 Upstand). The MIT
  license text is reproduced below.
- **Inter font** — `apps/web/public/fonts/` is distributed under the SIL Open Font License 1.1; see
  `apps/web/public/fonts/OFL.txt`.

### MIT license text

```text
MIT License

Copyright (c) 2020 Rive
Copyright (c) 2026 Upstand

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
