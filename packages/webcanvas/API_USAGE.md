# ThorVG WebCanvas API

TypeScript/WebAssembly API for high-performance vector graphics rendering

## Table of Contents

- [Overview](#overview)
- [Initialization](#initialization)
- [Canvas](#canvas)
- [Shape](#shape)
- [Scene](#scene)
- [Picture](#picture)
- [Text](#text)
- [Animation](#animation)
- [LottieAnimation](#lottieanimation)
- [Gradients](#gradients)
- [Font](#font)
- [Paint (Base Class)](#paint-base-class)
- [Constants & Enums](#constants--enums)
- [Lifecycle and Memory Management](#lifecycle-and-memory-management)

---

## Overview

ThorVG WebCanvas provides an object-oriented API supporting WebGPU, WebGL, and Software rendering backends.

### Features

- **Vector Graphics**: Paths, shapes, lines, Bezier curves
- **Image/Vector Files**: SVG, PNG, JPG, WebP, Lottie
- **Text Rendering**: Custom fonts, alignment, layout, outlines
- **Animation**: Lottie animation playback and control
- **Gradients**: Linear, radial and conic gradients
- **Transforms**: Translation, rotation, scaling
- **Opacity and visibility control**

---

## Initialization

### ThorVG.init()

Loads the ThorVG WASM module and initializes the engine.

```ts
import ThorVG from '@thorvg/webcanvas';

// Initialization
const TVG = await ThorVG.init({
  locateFile: (path) => `/path/to/${path}`,
  renderer: 'wg'
});

// Ready to use!
const canvas = new TVG.Canvas('#canvas', { renderer: 'wg' });
const shape = new TVG.Shape();
```

**Parameters:**
- `options.locateFile?: (path: string) => string` - WASM file path resolver (optional)
- `options.renderer?: RendererType` - Rendering backend type (optional, default: 'gl')
- `options.threads?: number` - Worker thread count, only enabled in `@thorvg/webcanvas/thread`. (optional, default: 0)

**Returns:** `Promise<ThorVGNamespace>` - Namespace containing all classes and utilities

**Example:**
```typescript
// WebGL rendering (default)
const TVG = await ThorVG.init();

// WebGPU initialization
const TVG = await ThorVG.init({
  renderer: 'wg',
  locateFile: (path) => '../dist/' + path.split('/').pop()
});

// Software rendering
const TVG = await ThorVG.init({ renderer: 'sw' });

// Use classes via namespace
const canvas = new TVG.Canvas('#canvas');
const shape = new TVG.Shape();
const scene = new TVG.Scene();
```

---

### TVG.term()

Terminates the ThorVG engine and releases resources.

```typescript
TVG.term();
```

You must call `ThorVG.init()` again to use ThorVG after termination.

---

## Canvas

Rendering context. Renders vector graphics to an HTML Canvas element.

### Constructor

```typescript
const canvas = new TVG.Canvas(target, options);
```

**Parameters:**
- `target: string | HTMLCanvasElement | OffscreenCanvas` - Canvas target (CSS selector, HTML canvas element or OffscreenCanvas)
- `options.renderer?: RendererType` - Renderer type (default: `'gl'`)
- `options.width?: number` - Canvas width (default: 800)
- `options.height?: number` - Canvas height (default: 600)
- `options.engineOption?: EngineOption` - Rendering engine behavior option (default: `EngineOption.Default`)

**Example:**
```typescript
const canvas = new TVG.Canvas('#canvas', {
  renderer: 'wg',
  width: 1920,
  height: 1080
});
```

---

### canvas.add()

Adds a Paint object (Shape, Scene, Picture, Text) to the canvas.

```typescript
canvas.add(paint);
```

**Parameters:**
- `paint: Paint` - Paint object to add

**Returns:** `this` (supports method chaining)

**Example:**
```typescript
const shape = new TVG.Shape();
canvas.add(shape);
```

---

### canvas.remove()

Removes Paint object(s) from the canvas.

```typescript
// Remove specific object
canvas.remove(paint);

// Remove all objects
canvas.remove();
```

**Parameters:**
- `paint?: Paint` - Paint object to remove (omit to remove all)

**Returns:** `this`

---

### canvas.clear()

Removes all Paint objects from the canvas and clears the screen.

```typescript
canvas.clear();
```

**Returns:** `this`

---

### canvas.update()

Updates the canvas. Required before rendering when using animations.

```typescript
canvas.update();
```

**Returns:** `this`

**Note:** Must be called before `render()` when animation frames change.

---

### canvas.render()

Renders the canvas.

```typescript
canvas.render();
```

**Returns:** `this`

**Example (Animation Loop):**
```typescript
animation.play((frame) => {
  canvas.update().render();
});
```

---

### canvas.resize()

Resizes the canvas.

```typescript
canvas.resize(width, height);
```

**Parameters:**
- `width: number` - New width
- `height: number` - New height

**Returns:** `this`

---

### canvas.viewport()

Sets the rendering viewport.

```typescript
canvas.viewport(x, y, width, height);
```

**Parameters:**
- `x: number` - Viewport X coordinate
- `y: number` - Viewport Y coordinate
- `width: number` - Viewport width
- `height: number` - Viewport height

**Returns:** `this`

---

### canvas.destroy()

Destroys the canvas and frees WASM memory.

```typescript
canvas.destroy();
```

**Note:** Dispose your objects first. The module remains active, so you can create new canvases. See [Cleanup Order](#cleanup-order).

---

### canvas.renderer

Returns the currently used renderer.

```typescript
const renderer = canvas.renderer; // 'sw', 'gl', or 'wg'
```

**Returns:** `string`

---

## Shape

Creates and styles vector graphics paths and shapes.

### Constructor

```typescript
const shape = new TVG.Shape();
```

---

### Path Drawing

#### shape.moveTo()

Moves the starting point of the path.

```typescript
shape.moveTo(x, y);
```

**Parameters:**
- `x: number` - X coordinate
- `y: number` - Y coordinate

**Returns:** `this`

---

#### shape.lineTo()

Draws a straight line from the current position to the specified point.

```typescript
shape.lineTo(x, y);
```

**Parameters:**
- `x: number` - Target X coordinate
- `y: number` - Target Y coordinate

**Returns:** `this`

---

#### shape.cubicTo()

Draws a cubic Bezier curve.

```typescript
shape.cubicTo(cx1, cy1, cx2, cy2, x, y);
```

**Parameters:**
- `cx1: number` - First control point X
- `cy1: number` - First control point Y
- `cx2: number` - Second control point X
- `cy2: number` - Second control point Y
- `x: number` - End point X
- `y: number` - End point Y

**Returns:** `this`

---

#### shape.close()

Closes the current path (connects line to starting point).

```typescript
shape.close();
```

**Returns:** `this`

**Example (Triangle):**
```typescript
shape.moveTo(100, 100)
  .lineTo(200, 100)
  .lineTo(150, 200)
  .close()
  .fill(255, 0, 0);
```

---

### Adding Shapes

#### shape.appendRect()

Adds a rectangle.

```typescript
shape.appendRect(x, y, width, height, options?);
```

**Parameters:**
- `x: number` - Top-left X coordinate
- `y: number` - Top-left Y coordinate
- `width: number` - Width
- `height: number` - Height
- `options.rx?: number` - X-axis corner radius (default: 0)
- `options.ry?: number` - Y-axis corner radius (default: 0)
- `options.clockwise?: boolean` - Draw clockwise (default: true)

**Returns:** `this`

**Example:**
```typescript
// Rounded rectangle
shape.appendRect(10, 10, 100, 100, { rx: 10, ry: 10 })
  .fill(0, 128, 255);
```

---

#### shape.appendCircle()

Adds a circle or ellipse.

```typescript
shape.appendCircle(cx, cy, rx, ry?, clockwise?);
```

**Parameters:**
- `cx: number` - Center X coordinate
- `cy: number` - Center Y coordinate
- `rx: number` - X-axis radius
- `ry?: number` - Y-axis radius (default: rx, i.e., perfect circle)
- `clockwise?: boolean` - Draw clockwise (default: true)

**Returns:** `this`

**Example:**
```typescript
// Circle
shape.appendCircle(150, 150, 50).fill(255, 200, 0);

// Ellipse
shape.appendCircle(150, 150, 80, 40).fill(100, 200, 100);
```

---

#### shape.appendPath()

Appends a pre-built path from raw command and point arrays. This is the batch counterpart to `moveTo`/`lineTo`/`cubicTo`/`close`.

```typescript
shape.appendPath(commands, points);
```

**Parameters:**
- `commands: PathCommand[]` - Path commands (`PathCommand.MoveTo`, `LineTo`, `CubicTo`, `Close`)
- `points: [number, number][]` - Points as `[x, y]` tuples, consumed in order by the commands

Each command consumes points from `points`: `MoveTo`/`LineTo` use 1 point, `CubicTo` uses 3 (control1, control2, end), `Close` uses none. The total consumed must equal `points.length`.

**Returns:** `this`

**Example (Triangle in one call):**
```typescript
import { constants } from '@thorvg/webcanvas';
const { PathCommand } = constants;

shape.appendPath(
  [PathCommand.MoveTo, PathCommand.LineTo, PathCommand.LineTo, PathCommand.Close],
  [[100, 50], [150, 150], [50, 150]]
).fill(255, 0, 0);
```

---

#### shape.path()

Returns a copy of the shape's current path as command and point arrays. The result can be fed back into `appendPath`. Mirrors the native `Shape::path()` getter.

```typescript
const { commands, points } = shape.path();
```

**Returns:** `{ commands: PathCommand[]; points: [number, number][] }`

---

### Styling

#### shape.fill()

Sets fill color or gradient.

```typescript
// Fill with color
shape.fill(r, g, b, a?);

// Fill with gradient
shape.fill(gradient);
```

**Parameters:**
- `r: number` - Red (0-255)
- `g: number` - Green (0-255)
- `b: number` - Blue (0-255)
- `a?: number` - Alpha (0-255, default: 255)
- `gradient: LinearGradient | RadialGradient | ConicGradient` - Gradient object

**Returns:** `this`

**Example:**
```typescript
// Red fill
shape.fill(255, 0, 0);

// Semi-transparent blue
shape.fill(0, 0, 255, 128);

// Gradient
const gradient = new TVG.LinearGradient(0, 0, 100, 100);
gradient.addStop(0, [255, 0, 0, 255]);
gradient.addStop(1, [0, 0, 255, 255]);
shape.fill(gradient);
```

---

#### shape.stroke()

Sets stroke style.

```typescript
// Set stroke width only
shape.stroke(width);

// Set detailed options
shape.stroke(options);
```

**Parameters:**
- `width: number` - Stroke width
- `options.width?: number` - Stroke width
- `options.color?: [r, g, b, a?]` - Stroke color
- `options.gradient?: Fill` - Stroke gradient
- `options.cap?: 'butt' | 'round' | 'square'` - Line cap style
- `options.join?: 'miter' | 'round' | 'bevel'` - Line join style
- `options.miterLimit?: number` - Miter limit value

**Returns:** `this`

**Example:**
```typescript
// Simple stroke
shape.stroke(2);

// Detailed stroke
shape.stroke({
  width: 3,
  color: [0, 0, 0, 255],
  cap: 'round',
  join: 'round'
});
```

---

#### shape.order()

Sets the rendering order of the shape's stroke and fill. By default the fill is drawn first and the stroke on top; pass `true` to draw the stroke first so the fill covers the inner half of a thick stroke.

```typescript
shape.order(strokeFirst);
```

**Parameters:**
- `strokeFirst: boolean` - `true` renders the stroke before the fill; `false` (default) renders the stroke on top

**Returns:** `this`

**Example:**
```typescript
shape.appendCircle(150, 150, 50)
  .fill(255, 255, 255)
  .stroke({ width: 20, color: [0, 0, 0, 255] })
  .order(true); // stroke under the fill
```

---

## Scene

Groups multiple Paint objects for collective management.

### Constructor

```typescript
const scene = new TVG.Scene();
```

---

### scene.add()

Adds a Paint object to the Scene.

```typescript
scene.add(paint);
```

**Parameters:**
- `paint: Paint` - Paint object to add

**Returns:** `this`

**Example:**
```typescript
const scene = new TVG.Scene();
const shape1 = new TVG.Shape().appendRect(0, 0, 50, 50).fill(255, 0, 0);
const shape2 = new TVG.Shape().appendRect(60, 0, 50, 50).fill(0, 255, 0);

scene.add(shape1).add(shape2);
canvas.add(scene);
```

---

### scene.remove()

Removes Paint object(s) from the Scene.

```typescript
// Remove specific object
scene.remove(paint);

// Remove all objects
scene.remove();
```

**Parameters:**
- `paint?: Paint` - Paint object to remove (omit to remove all)

**Returns:** `this`

---

### scene.clear()

Removes all Paint objects from the Scene (same as `remove()`).

```typescript
scene.clear();
```

**Returns:** `this`

---

## Picture

Loads and renders images and vector files (SVG, PNG, JPG, WebP, Lottie).

### Constructor

```typescript
const picture = new TVG.Picture();
```

---

### picture.load()

Loads image data from memory.

```typescript
picture.load(data, options?);
```

**Parameters:**
- `data: Uint8Array | string` - Image data (SVG can be string)
- `options.type?: MimeType` - MIME type or format hint (e.g., `'svg'`, `'png'`, `'jpg'`, `'webp'`, `'raw'`, `'lot'`; default: `'svg'`)
- `options.width?: number` - Width for raw image format
- `options.height?: number` - Height for raw image format
- `options.stride?: number` - Pixel stride for raw image format (default: `width`)
- `options.colorSpace?: ColorSpace` - Color space for raw image format

**Returns:** `this`

**Example:**
```typescript
// Load SVG from string
const svgData = '<svg>...</svg>';
picture.load(svgData, { type: 'svg' });

// Load PNG from binary data
const response = await fetch('image.png');
const arrayBuffer = await response.arrayBuffer();
picture.load(new Uint8Array(arrayBuffer), { type: 'png' });

// Load from URL
const svgResponse = await fetch('/images/logo.svg');
const svgText = await svgResponse.text();
picture.load(svgText, { type: 'svg' });

canvas.add(picture);
```

---

### picture.size()

Gets or sets the Picture size.

```typescript
// Getter
const size = picture.size();

// Setter
picture.size(width, height);
```

**Parameters (Setter):**
- `width: number` - Target width
- `height: number` - Target height

**Returns (Getter):**
```typescript
{
  width: number;
  height: number;
}
```

**Returns (Setter):** `this`

**Example:**
```typescript
// Scale SVG to specific size
picture.load(svgData, { type: 'svg' })
  .size(400, 300);

// Check current size
const { width, height } = picture.size();
```

---

### picture.filter()

Sets the image filtering method used when the Picture is scaled or transformed.

```typescript
picture.filter(method);
```

**Parameters:**
- `method: FilterMethod` - `FilterMethod.Bilinear` (default) or `FilterMethod.Nearest`

**Returns:** `this`

**Example:**
```typescript
// Keep hard pixel edges when upscaling pixel art
picture.load(pngData, { type: 'png' })
  .filter(TVG.FilterMethod.Nearest)
  .size(256, 256);
```

---

### picture.resolver()

Sets a resolver for external assets (images, fonts) referenced by the Picture(Animation).

```typescript
picture.resolver(callback);
picture.resolver(null); // unset
```

**Parameters:**
- `callback: AssetResolver | null` - The resolver, or `null` to remove it.

```typescript
type AssetResolver = (paint: Paint, src: string) => boolean;
```

The callback receives the paint needing the asset.
Return `true` if you resolved it, or `false` otherwise.

**Returns:** `this`

**Important:**
- Set the resolver **before** `load()`.
- The callback is **synchronous**.

**Example (image):**
```typescript
const logo = new Uint8Array(await (await fetch('/logo.png')).arrayBuffer());

const animation = new TVG.LottieAnimation();
animation.picture.resolver((paint, src) => {
  if (paint instanceof TVG.Picture) {
    paint.load(logo, { type: 'png' });
    return true;
  }
  return false;
});
animation.load(lottieData);
canvas.add(animation.picture);
canvas.update().render();
```

**Example (font):**
```typescript
const bytes = new Uint8Array(await (await fetch('/MyFont.ttf')).arrayBuffer());
TVG.Font.load('MyFont', bytes);

animation.picture.resolver((paint, src) => {
  if (paint instanceof TVG.Text) {
    paint.font('MyFont');
    return true;
  }
  return false;
});
```

---

## Text

Renders text with custom fonts and styling.

### Constructor

```typescript
const text = new TVG.Text();
```

---

### text.font()

Sets the font to use.

```typescript
text.font(fontName);
```

**Parameters:**
- `fontName: string` - Font name (loaded via `Font.load()` or `"default"`)

**Returns:** `this`

---

### text.text()

Sets the text content (UTF-8 supported).

```typescript
text.text(content);
```

**Parameters:**
- `content: string` - Text to display

**Returns:** `this`

---

### text.fontSize()

Sets the font size.

```typescript
text.fontSize(size);
```

**Parameters:**
- `size: number` - Font size in pixels

**Returns:** `this`

---

### text.fill()

Sets text color or gradient.

```typescript
// Fill with color
text.fill(r, g, b);

// Fill with gradient
text.fill(gradient);
```

**Parameters:**
- `r: number` - Red (0-255)
- `g: number` - Green (0-255)
- `b: number` - Blue (0-255)
- `gradient: LinearGradient | RadialGradient | ConicGradient` - Gradient object

**Returns:** `this`

---

### text.align()

Sets text alignment.

```typescript
// Align with numbers (0.0 ~ 1.0)
text.align(horizontal, vertical);

// Align with names
text.align({ horizontal: 'center', vertical: 'middle' });
```

**Parameters:**
- `horizontal: number | 'left' | 'center' | 'right'` - Horizontal alignment (0.0 = left, 0.5 = center, 1.0 = right)
- `vertical: number | 'top' | 'middle' | 'bottom'` - Vertical alignment (0.0 = top, 0.5 = middle, 1.0 = bottom)

**Returns:** `this`

---

### text.layout()

Sets text layout constraints (for wrapping).

```typescript
text.layout(width, height?);
```

**Parameters:**
- `width: number` - Maximum width (0 = no constraint)
- `height?: number` - Maximum height (0 = no constraint, default: 0)

**Returns:** `this`

---

### text.wrap()

Sets text wrapping mode.

```typescript
text.wrap(mode);
```

**Parameters:**
- `mode: 'none' | 'character' | 'word' | 'smart' | 'ellipsis'` - Wrapping mode

**Returns:** `this`

---

### text.lines()

Returns the number of text lines produced by the current layout and wrap configuration.
Explicit line feed characters (`\n`) are counted as well.

```typescript
const count = text.lines();
```

**Returns:** `number` - The total number of lines (0 if no font is loaded)

**Example:**
```typescript
text.font('poppins')
  .text('one two three four five')
  .layout(120)
  .wrap(TVG.TextWrapMode.Word);

console.log(text.lines()); // number of lines after wrapping
```

---

### text.italic()

Sets italic style.

```typescript
text.italic(shear);
```

**Parameters:**
- `shear: number` - Shear factor (0.0 = no italic, typical: 0.1-0.3)

**Returns:** `this`

---

### text.outline()

Sets text outline (stroke).

```typescript
// Color outline
text.outline(width, r, g, b);

// Gradient outline
text.outline(width, gradient);
```

**Parameters:**
- `width: number` - Outline width
- `r: number` - Red (0-255)
- `g: number` - Green (0-255)
- `b: number` - Blue (0-255)
- `gradient: LinearGradient | RadialGradient` - Gradient object

**Returns:** `this`

---

### Text Usage Example

```typescript
// Load custom font
const fontData = await fetch('font.ttf').then(r => r.arrayBuffer());
TVG.Font.load('MyFont', new Uint8Array(fontData), { type: 'ttf' });

// Create and style text
const text = new TVG.Text();
text.font('MyFont')
  .text('Hello ThorVG!')
  .fontSize(48)
  .fill(255, 255, 255)
  .outline(2, 0, 0, 0)
  .align({ horizontal: 'center', vertical: 'middle' })
  .translate(400, 300);

canvas.add(text);
canvas.render();
```

---

## Animation

Loads and controls Lottie animations.

### Constructor

```typescript
const animation = new TVG.Animation();
```

---

### animation.load()

Loads Lottie animation data.

```typescript
animation.load(data, options?);
```

**Parameters:**
- `data: Uint8Array | string` - Lottie JSON data
- `options.resourcePath?: string` - Resource path
- `options.copy?: boolean` - Whether to copy data

**Returns:** `this`

**Example:**
```typescript
const response = await fetch('animation.json');
const lottieData = await response.text();
animation.load(lottieData);
```

---

### animation.picture

Returns the animation's Picture object (read-only).

```typescript
const picture = animation.picture;
canvas.add(picture);
```

**Returns:** `Picture | null`

**Note:** Picture is owned by Animation, do not manually dispose.

---

### animation.info()

Returns animation information.

```typescript
const info = animation.info();
```

**Returns:**
```typescript
{
  totalFrames: number;  // Total frame count
  duration: number;     // Duration in seconds
  fps: number;          // Frames per second
} | null
```

---

### animation.frame()

Gets or sets the current frame.

```typescript
// Getter
const currentFrame = animation.frame();

// Setter
animation.frame(frameNumber);
```

**Parameters (Setter):**
- `frameNumber: number` - Frame number

**Returns (Getter):** `number`

**Returns (Setter):** `this`

---

### animation.segment()

Sets the playback segment (for partial playback).

```typescript
animation.segment(begin, end);
```

**Parameters:**
- `begin: number` - Segment begin frame
- `end: number` - Segment end frame

**Returns:** `this`

---

### animation.play()

Plays the animation.

```typescript
animation.play(onFrame?);
```

**Parameters:**
- `onFrame?: (frame: number) => void` - Callback called on each frame

**Returns:** `this`

**Example:**
```typescript
animation.play((frame) => {
  canvas.update().render();
});
```

---

### animation.pause()

Pauses the animation.

```typescript
animation.pause();
```

**Returns:** `this`

---

### animation.stop()

Stops the animation and resets to frame 0.

```typescript
animation.stop();
```

**Returns:** `this`

---

### animation.isPlaying()

Checks if animation is currently playing.

```typescript
const playing = animation.isPlaying();
```

**Returns:** `boolean`

---

### animation.setLoop()

Sets animation looping.

```typescript
animation.setLoop(loop);
```

**Parameters:**
- `loop: boolean` - Whether to loop

**Returns:** `this`

---

### animation.getLoop()

Returns loop status.

```typescript
const loop = animation.getLoop();
```

**Returns:** `boolean`

---

### animation.seek()

Seeks to a specific time.

```typescript
animation.seek(time);
```

**Parameters:**
- `time: number` - Target time in seconds

**Returns:** `this`

---

### animation.getCurrentTime()

Returns current playback time.

```typescript
const time = animation.getCurrentTime();
```

**Returns:** `number` - Current time in seconds

---

### animation.dispose()

Destroys the animation and frees resources.

```typescript
animation.dispose();
```

**Note:** Call this before `canvas.destroy()`. See [Cleanup Order](#cleanup-order).

---

### Animation Usage Example

```typescript
const animation = new TVG.Animation();
const lottieData = await fetch('animation.json').then(r => r.text());

animation.load(lottieData);
canvas.add(animation.picture);

animation.setLoop(true);
animation.play((frame) => {
  canvas.update().render();
});

// Pause after 3 seconds
setTimeout(() => animation.pause(), 3000);
```

---

## LottieAnimation

Extends [Animation](#animation) with the Lottie-specific features.

### Constructor

```typescript
const animation = new TVG.LottieAnimation();
```

---

### animation.segment()

Sets the playback segment, by marker name or by frame range.

```typescript
// By marker name
animation.segment('walk-cycle');

// Reset to the full timeline
animation.segment(null);

// By frame range (inherited from Animation)
animation.segment(0, 60);
```

**Parameters:**
- `marker: string | null` - Marker name, or `null` to reset the segment
- `begin: number` - Segment begin frame
- `end: number` - Segment end frame

**Returns:** `this`

**Note:** Setting a marker discards any previously set segment. An unknown marker name throws.

---

### animation.markersCnt()

Returns the number of markers in the loaded animation.

```typescript
const count = animation.markersCnt();
```

**Returns:** `number` - 0 if the animation has no markers

---

### animation.marker()

Returns the name and frame range of a marker by index.

```typescript
const marker = animation.marker(0);
```

**Parameters:**
- `idx: number` - Zero-based marker index

**Returns:**
```typescript
{
  name: string;   // Marker name, as authored in the Lottie file
  begin: number;  // Starting frame
  end: number;    // Ending frame
} | null
```

**Example:**
```typescript
for (let i = 0; i < animation.markersCnt(); i++) {
  const { name, begin, end } = animation.marker(i)!;
  console.log(`${name}: ${begin} - ${end}`);
}
```

**Note:** An out-of-range index throws.

---

### animation.gen()

Generates a slot from Lottie slot data, for overriding animation properties.

```typescript
const id = animation.gen(slot);
```

**Parameters:**
- `slot: LottieSlotData | string` - The slot overrides. An object is serialized for
  you; a raw JSON string is handed through untouched.

**Returns:** `number` - A non-zero slot ID on success

**Example:**
```typescript
// The Lottie file must expose the property with a "sid", e.g.
//   "c": { "a": 0, "k": [1, 0, 0, 1], "sid": "ball_col" }
const id = animation.gen({
  ball_col: { p: { a: 0, k: [0, 1, 0, 1] } },
});
animation.apply(id);
canvas.update().render();
```

**Example:**
```typescript
// Slot data can also be provided as a string.
const id = animation.gen(await res.text());
```

**Type:**
```typescript
type LottieSlotData = Record<string, unknown>;
```

**Note:** Throws if the animation exposes no slots.

**Note:** Each entry must wrap its value in `p`. Without it the entry parses to an
empty property, so `gen()` still returns a valid ID but the override does nothing.

---

### animation.apply()

Applies a previously generated slot.

```typescript
animation.apply(id);
```

**Parameters:**
- `id: number` - Slot ID from `gen()`, or `0` to reset all applied slots

**Returns:** `this`

---

### animation.del()

Deletes a previously generated slot.

```typescript
animation.del(id);
```

**Parameters:**
- `id: number` - Slot ID from `gen()`

**Returns:** `this`

---

### animation.tweenTo()

Sets the target frame for dynamic tweening from the current animation frame.

```typescript
animation.tweenTo(to);
```

**Parameters:**
- `to: number` - Target frame number of the interpolation

**Returns:** `this`

**Note:** Dynamic tweening is discarded when `frame()` is called.

---

### animation.tween()

Advances the dynamic tween started by `tweenTo()` using the given progress value.

```typescript
animation.tween(progress);
```

**Parameters:**
- `progress: number` - Interpolation progress (range: `0.0` to `1.0`)

**Returns:** `this`

**Example:**
```typescript
animation.tweenTo(60);
animation.tween(0.5);
canvas.update().render();
```

**Note:** `tweenTo()` must be called before calling `tween()`.

---

### animation.quality()

Sets the quality level for Lottie effects such as blur and shadows.

```typescript
animation.quality(80);
```

**Parameters:**
- `value: number` - Quality from 0 (fastest) to 100 (best), default 50. Values outside the range are clamped.

**Returns:** `this`

---

### LottieAnimation.expressions()

Checks whether Lottie expressions are supported in this build.

```typescript
if (TVG.LottieAnimation.expressions()) {
  console.log('Lottie expressions are supported');
}
```

**Returns:** `boolean` - `true` if expression support is enabled, otherwise `false`

---

## Gradients

Creates linear, radial and conic gradients.

### LinearGradient

Creates a linear gradient.

#### Constructor

```typescript
const gradient = new TVG.LinearGradient(x1, y1, x2, y2);
```

**Parameters:**
- `x1: number` - Start point X
- `y1: number` - Start point Y
- `x2: number` - End point X
- `y2: number` - End point Y

---

### RadialGradient

Creates a radial gradient.

#### Constructor

```typescript
const gradient = new TVG.RadialGradient(cx, cy, r, fx?, fy?, fr?);
```

**Parameters:**
- `cx: number` - Center X
- `cy: number` - Center Y
- `r: number` - Radius
- `fx?: number` - Focus X (default: cx)
- `fy?: number` - Focus Y (default: cy)
- `fr?: number` - Focus radius (default: 0)

---

### ConicGradient

Creates a conic gradient. The colors sweep one full clockwise turn around the center, starting at `angle`.

#### Constructor

```typescript
const gradient = new TVG.ConicGradient(cx, cy, angle?);
```

**Parameters:**
- `cx: number` - Center X
- `cy: number` - Center Y
- `angle?: number` - Start angle in degrees, measured clockwise from the 3 o'clock direction (default: 0)

Stop offsets from 0 to 1 map clockwise over the full turn. `spread()` has no effect on a conic gradient.

**Example:**
```typescript
// Color wheel
const gradient = new TVG.ConicGradient(100, 100);
gradient.setStops(
  [0, [255, 0, 0, 255]],
  [1 / 3, [0, 255, 0, 255]],
  [2 / 3, [0, 0, 255, 255]],
  [1, [255, 0, 0, 255]]
);

const shape = new TVG.Shape();
shape.appendCircle(100, 100, 80, 80).fill(gradient);
```

---

### gradient.addStop()

Adds a color stop to the gradient.

```typescript
gradient.addStop(offset, color);
```

**Parameters:**
- `offset: number` - Stop position (0.0 ~ 1.0)
- `color: [r, g, b, a]` - RGBA color (each 0-255)

**Returns:** `this`

**Example:**
```typescript
const gradient = new TVG.LinearGradient(0, 0, 200, 0);
gradient.addStop(0, [255, 0, 0, 255]);    // Red
gradient.addStop(0.5, [255, 255, 0, 255]); // Yellow
gradient.addStop(1, [0, 255, 0, 255]);    // Green

shape.fill(gradient);
```

---

### gradient.spread()

Sets gradient spread method.

```typescript
gradient.spread(type);
```

**Parameters:**
- `type: 'pad' | 'reflect' | 'repeat'` - Spread method
  - `'pad'` - Extend boundary colors
  - `'reflect'` - Reflect repeat
  - `'repeat'` - Normal repeat

**Returns:** `this`

---

## Font

Loads and manages custom fonts. Fonts are globally available.

### Font.load()

Loads font from memory.

```typescript
TVG.Font.load(name, data, options?);
```

**Parameters:**
- `name: string` - Unique font name
- `data: Uint8Array` - Font data
- `options.type?: 'ttf' | 'otf'` - Font type (default: 'ttf')

**Returns:** `void`

**Example:**
```typescript
const fontData = await fetch('MyFont.ttf').then(r => r.arrayBuffer());
TVG.Font.load('MyFont', new Uint8Array(fontData), { type: 'ttf' });

// Use in Text
const text = new TVG.Text();
text.font('MyFont').text('Hello!');
```

---

### Font.unload()

Unloads a loaded font.

```typescript
TVG.Font.unload(name);
```

**Parameters:**
- `name: string` - Font name to unload

**Returns:** `void`

---

## Paint (Base Class)

Base class for all renderable objects (Shape, Scene, Picture, Text).

### Transform Methods

#### paint.translate()

Translates the object.

```typescript
paint.translate(x, y);
```

**Parameters:**
- `x: number` - X-axis translation
- `y: number` - Y-axis translation

**Returns:** `this`

---

#### paint.rotate()

Rotates the object.

```typescript
paint.rotate(angle);
```

**Parameters:**
- `angle: number` - Rotation angle in degrees

**Returns:** `this`

---

#### paint.scale()

Scales the object.

```typescript
paint.scale(factor);
```

**Parameters:**
- `factor: number` - The value of the scaling factor

**Returns:** `this`

---

### Property Methods

#### paint.data

Gets or sets user-defined data associated with the paint object.

```typescript
// Setter
paint.data = { label: 'star' };

// Getter
const data = paint.data;

// Clear
paint.data = null;
```

**Type:** `unknown` (defaults to `null`)

**Note:** Assign `null` or `undefined` to clear stored data. Data is not released automatically for paints inside a picture, or paints disposed before their scene is cleared, so clear it first.

---

#### paint.opacity()

Gets or sets opacity.

```typescript
// Getter
const opacity = paint.opacity();

// Setter
paint.opacity(value);
```

**Parameters (Setter):**
- `value: number` - Opacity (0.0 ~ 1.0)

**Returns (Getter):** `number`

**Returns (Setter):** `this`

---

#### paint.visible()

Gets or sets visibility.

```typescript
// Getter
const isVisible = paint.visible();

// Setter
paint.visible(value);
```

**Parameters (Setter):**
- `value: boolean` - Visibility

**Returns (Getter):** `boolean`

**Returns (Setter):** `this`

---

#### paint.bounds()

Returns the axis-aligned bounding box (AABB) of the object.

```typescript
const bounds = paint.bounds();
```

**Returns:**
```typescript
{
  x: number;
  y: number;
  width: number;
  height: number;
}
```

---

#### paint.duplicate()

Duplicates the Paint object.

```typescript
const clone = paint.duplicate();
```

**Returns:** `T extends Paint` - Cloned object

**Example:**
```typescript
const shape1 = new TVG.Shape().appendRect(0, 0, 50, 50).fill(255, 0, 0);
const shape2 = shape1.duplicate();
shape2.translate(60, 0).fill(0, 255, 0);
```

---

#### paint.intersects()

Checks whether a rectangular region intersects the filled area of the Paint. Useful for hit-testing.

The paint must have been updated by a Canvas beforehand — typically after the canvas has been
drawn and synchronized.

```typescript
const hit = paint.intersects(x, y, width, height, visibleOnly?);
```

**Parameters:**
- `x: number` - X coordinate of the region's top-left corner
- `y: number` - Y coordinate of the region's top-left corner
- `width: number` - Width of the region (must be > 0; use 1 to test a single point)
- `height: number` - Height of the region (must be > 0; use 1 to test a single point)
- `visibleOnly?: boolean` - If `true`, hidden paints are excluded from the test (default: `false`)

**Returns:** `boolean` - `true` if any part of the region intersects the filled area

**Example:**
```typescript
canvas.add(shape).update().render();

// Hit-test a click, ignoring hidden paints
canvasEl.addEventListener('click', (e) => {
  if (shape.intersects(e.offsetX, e.offsetY, 1, 1, true)) {
    console.log('Clicked a visible part of the shape');
  }
});
```

> **Note:** This test does not account for the results of blending or masking.

---

### Transform Chaining Example

```typescript
const shape = new TVG.Shape();
shape.appendRect(0, 0, 100, 100)
  .fill(255, 0, 0)
  .translate(200, 100)
  .rotate(45)
  .scale(1.5)
  .opacity(0.8);

canvas.add(shape);
```

---

## Constants & Enums

### BlendMethod

Blend modes (future support).

```typescript
enum BlendMethod {
  Normal = 0,
  Multiply = 1,
  Screen = 2,
  Overlay = 3,
  Darken = 4,
  Lighten = 5,
  ColorDodge = 6,
  ColorBurn = 7,
  HardLight = 8,
  SoftLight = 9,
  Difference = 10,
  Exclusion = 11,
}
```

---

### StrokeCap

Line cap styles.

```typescript
enum StrokeCap {
  Butt = 0,    // Flat
  Round = 1,   // Rounded
  Square = 2,  // Square
}
```

**Type:** `'butt' | 'round' | 'square'`

---

### StrokeJoin

Line join styles.

```typescript
enum StrokeJoin {
  Miter = 0,  // Sharp
  Round = 1,  // Rounded
  Bevel = 2,  // Beveled
}
```

**Type:** `'miter' | 'round' | 'bevel'`

---

### FillRule

Fill rules (future support).

```typescript
enum FillRule {
  Winding = 0,
  EvenOdd = 1,
}
```

---

### GradientSpread

Gradient spread methods.

```typescript
enum GradientSpread {
  Pad = 0,       // Extend boundary colors
  Reflect = 1,   // Reflect repeat
  Repeat = 2,    // Normal repeat
}
```

**Type:** `'pad' | 'reflect' | 'repeat'`

---

### TextWrapMode

Text wrapping modes.

```typescript
enum TextWrapMode {
  None = 0,       // No wrapping
  Character = 1,  // Character-based
  Word = 2,       // Word-based
  Smart = 3,      // Smart wrapping
  Ellipsis = 4,   // Ellipsis (...)
}
```

**Type:** `'none' | 'character' | 'word' | 'smart' | 'ellipsis'`

---

### EngineOption

Rendering engine behavior options. Currently only the `'sw'` renderer supports `SmartRender` and `Aliased`.

```typescript
enum EngineOption {
  None = 0,             // Disable all optional behaviors
  Default = 1 << 0,     // Default rendering mode
  SmartRender = 1 << 1, // Automatic partial (smart) rendering
  Aliased = 1 << 2,     // Disable anti-aliased rendering
}
```

---

### FilterMethod

Image filtering methods applied when a Picture is scaled or transformed.

```typescript
enum FilterMethod {
  Bilinear = 0,  // Smooth interpolation (default)
  Nearest = 1,   // Nearest-neighbor sampling
}
```

---

### RendererType

Renderer backend types.

```typescript
type RendererType = 'gl' | 'wg';
```

- `'gl'` - WebGL (hardware accelerated)
- `'wg'` - WebGPU (best performance)

---

## Lifecycle and Memory Management

### Lifecycle

```text
ThorVG.init()              Load the WASM module
  new TVG.Canvas()         Create the canvas
    new TVG.Shape(), ...   Create objects
    canvas.add(), render() Draw
    object.dispose()       Release the objects
  canvas.destroy()         Release the canvas
TVG.term()                 Unload the module
```

### Cleanup Order

Release the objects first and the canvas last:

```typescript
animation.dispose();
shape.dispose();
canvas.destroy();
```

**Note:** With WebGL and WebGPU, releasing a rendered object after `canvas.destroy()` throws an error.

| Object | Release with | Garbage collected |
|---|---|---|
| `Canvas` | `destroy()` | No |
| `Animation`, `LottieAnimation` | `dispose()` | Not while playing |
| `Video` | `dispose()` | Not once loaded |
| `Shape`, `Scene`, `Picture`, `Text` | `dispose()` | Yes, at an unspecified time |

Do not dispose `animation.picture` or `video.picture`. They are released with their owner.

---

## Complete Usage Example

```typescript
import ThorVG from '@thorvg/webcanvas';

async function main() {
  // 1. Initialize ThorVG
  const TVG = await ThorVG.init({
    locateFile: (path) => '../dist/' + path.split('/').pop(),
    renderer: 'wg'
  });

  // 2. Create Canvas
  const canvas = new TVG.Canvas('#canvas', {
    renderer: 'wg',
    width: 800,
    height: 600
  });

  // 3. Create Shape
  const rect = new TVG.Shape();
  rect.appendRect(50, 50, 200, 100, { rx: 10, ry: 10 })
    .fill(100, 150, 255)
    .stroke({ width: 3, color: [0, 0, 0, 255] })
    .translate(100, 100)
    .rotate(15);

  // 4. Gradient circle
  const circle = new TVG.Shape();
  const gradient = new TVG.LinearGradient(0, 0, 100, 100);
  gradient.addStop(0, [255, 0, 0, 255])
    .addStop(1, [255, 255, 0, 255]);

  circle.appendCircle(400, 300, 80)
    .fill(gradient);

  // 5. Group with Scene
  const scene = new TVG.Scene();
  scene.add(rect).add(circle)
    .opacity(0.9);

  // 6. Add text
  const fontData = await fetch('font.ttf').then(r => r.arrayBuffer());
  TVG.Font.load('CustomFont', new Uint8Array(fontData));

  const text = new TVG.Text();
  text.font('CustomFont')
    .text('ThorVG WebCanvas')
    .fontSize(48)
    .fill(255, 255, 255)
    .outline(2, 0, 0, 0)
    .align({ horizontal: 'center', vertical: 'top' })
    .translate(400, 50);

  // 7. Lottie animation
  const animation = new TVG.Animation();
  const lottieData = await fetch('animation.json').then(r => r.text());
  animation.load(lottieData);

  animation.picture.translate(600, 400).scale(0.5);

  // 8. Add to canvas and render
  canvas.add(scene).add(text).add(animation.picture);

  // 9. Play animation
  animation.setLoop(true);
  animation.play(() => {
    canvas.update().render();
  });

  // 10. Interaction
  document.querySelector('#pause-btn').addEventListener('click', () => {
    animation.pause();
  });
}

main();
```

---

## Additional Resources

- **GitHub**: [thorvg.web](https://github.com/lottiefiles/thorvg.web)
- **ThorVG Official**: [thorvg.org](https://thorvg.org)
- **Examples**: Check `examples/` directory

### Documentation

- **English**: [API Reference](./API_REFERENCE.md) | [Usage Guide](./USAGE.md)
- **한국어 (Korean)**: [API 레퍼런스](./API_REFERENCE.ko.md) | [사용 가이드](./USAGE.ko.md)

---

## License

MIT License
