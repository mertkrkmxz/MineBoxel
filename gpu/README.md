# MineBoxel GPU backend (experimental)

This folder contains a new, standalone WebGL2 renderer written for MineBoxel. It is an initial rendering component, not a replacement for the existing Sandboxels simulation loop.

## Current status

- WebGL2 texture upload for RGBA pixel buffers.
- Nearest-neighbor rendering, suitable for pixel-art output.
- No GPU simulation or automatic connection to the existing game yet.
- The existing game remains unchanged and continues to use its current renderer.

## Browser usage

Load `gpu-renderer.js`, create a dedicated canvas, then pass an RGBA byte buffer:

```js
const canvas = document.querySelector("#gpuCanvas");
const renderer = new MineBoxelGPU.Renderer(canvas);
renderer.resize(640, 360);

const rgba = new Uint8Array(640 * 360 * 4);
// Fill rgba with pixel data (R, G, B, A).
renderer.uploadRGBA(rgba, 640, 360);
renderer.draw();
```

WebGL2 availability varies by browser and graphics driver. Keep a fallback renderer in any integration. The browser still uses system RAM for JavaScript and application state; this module only uploads the pixel buffer to a GPU texture.

## Licensing

The files in this folder are original MineBoxel GPU-backend code and are licensed under the MIT License in [LICENSE.txt](LICENSE.txt).

The existing game in the repository is based on Sandboxels by R74n. Its original content is governed by the [R74n Content License](https://github.com/R74nCom/sandboxels/blob/main/license.txt), not by this folder's MIT license. The repository as a whole is therefore not being relicensed by this file.
