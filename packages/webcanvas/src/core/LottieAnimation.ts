/**
 * Control advanced Lottie features on top of Animation
 * @category LottieAnimation
 */

import { getModule, createFunction, deleteFunction } from '../interop/module';
import { callbackRegistry } from '../interop/registry';
import { Animation } from './Animation';
import { LottieAudio, type AudioInfo } from './media/Audio';
import { checkResult, handleError, ThorVGResultCode } from '../common/errors';

/**
 * Lottie slot data, keyed by the `sid` the Lottie exposes.
 *
 * @category LottieAnimation
 * @see {@link LottieAnimation.gen}
 *
 * @example
 * ```typescript
 * const slot: LottieSlotData = {
 *   ball_col: { p: { a: 0, k: [0, 1, 0, 1] } },
 * };
 * ```
 */
export type LottieSlotData = Record<string, unknown>;

/**
 * A named frame range embedded in the Lottie file at design time.
 * @category LottieAnimation
 * @see {@link LottieAnimation.marker}
 */
export interface LottieMarker {
  /** The marker name, as authored in the Lottie file */
  name: string;
  /** Starting frame of the marker */
  begin: number;
  /** Ending frame of the marker */
  end: number;
}

/**
 * Animation controller with the Lottie extensions: markers, slots, etc.
 *
 * Extends {@link Animation}, so loading and playback work identically.
 *
 * @category LottieAnimation
 *
 * @example
 * ```typescript
 * // Play a named range (Marker)
 * const animation = new TVG.LottieAnimation();
 * animation.load(lottieData);
 * canvas.add(animation.picture);
 *
 * animation.segment('walk-cycle');
 * animation.play(() => canvas.update().render());
 *
 * // Later, when you are done
 * animation.dispose();
 * ```
 *
 * @example
 * ```typescript
 * // Override a property of the Lottie (Slot)
 * const animation = new TVG.LottieAnimation();
 * animation.load(lottieData);
 *
 * const id = animation.gen({
 *   ball_col: { p: { a: 0, k: [0, 1, 0, 1] } },
 * });
 * animation.apply(id);
 * canvas.update().render();
 * ```
 */
export class LottieAnimation extends Animation {
  #audio: LottieAudio | null = null;
  #resolverPtr: number | null = null;
  #audioData = new Map<number, Uint8Array>();
  #tweenTarget: number | null = null;

  constructor() {
    const Module = getModule();
    super(Module._tvg_lottie_animation_new());
  }

  /**
   * Load Lottie animation from raw data
   * @param data - Lottie JSON data as Uint8Array or string
   */
  public override load(data: Uint8Array | string): this {
    this.#tweenTarget = null;
    super.load(data);
    this.#attachAudio();
    return this;
  }

  /**
   * Get or set the current frame
   */
  public override frame(): number;
  public override frame(frameNumber: number): this;
  public override frame(frameNumber?: number): number | this {
    if (frameNumber === undefined) return super.frame();

    this.#tweenTarget = null;
    super.frame(frameNumber);
    this.#syncAudio(frameNumber);
    return this;
  }

  /**
   * Play the animation
   * @param onFrame - Optional callback called on each frame update
   */
  public override play(onFrame?: (frame: number) => void): this {
    return super.play((frame) => {
      this.#syncAudio(frame);
      onFrame?.(frame);
    });
  }

  /**
   * Pause the animation
   */
  public override pause(): this {
    super.pause();
    this.#audio?.hold();
    return this;
  }

  /**
   * Set the playback segment by marker name.
   *
   * Markers are designated at the design level, so the caller must know the
   * marker name in advance. Setting a marker discards any previously set segment.
   *
   * @param marker - The marker name, or `null` to reset to the full timeline
   *
   * @example
   * ```typescript
   * animation.segment('walk-cycle').play();
   * animation.segment(null); // back to the whole animation
   * ```
   */
  public override segment(marker: string | null): this;
  /**
   * Set the playback segment (for partial playback)
   * @param begin - Segment begin frame
   * @param end - Segment end frame
   */
  public override segment(begin: number, end: number): this;
  public override segment(arg: string | null | number, end?: number): this {
    if (typeof arg === 'number') {
      return super.segment(arg, end as number);
    }

    const Module = getModule();
    const markerPtr = arg === null ? 0 : Module.stringToNewUTF8(arg);

    try {
      const result = Module._tvg_lottie_animation_set_marker(this.ptr, markerPtr);
      checkResult(result, 'segment (marker)');
    } finally {
      if (markerPtr) Module._free(markerPtr);
    }

    return this;
  }

  /**
   * Get the number of markers in the loaded animation
   * @returns The marker count, or 0 if the animation has no markers
   */
  public markersCnt(): number {
    const Module = getModule();
    const cntPtr = Module._malloc(4);

    try {
      const result = Module._tvg_lottie_animation_get_markers_cnt(this.ptr, cntPtr);
      if (result !== ThorVGResultCode.Success) {
        checkResult(result, 'markersCnt');
        return 0;
      }
      return Module.HEAPU32[cntPtr >> 2]!;
    } finally {
      Module._free(cntPtr);
    }
  }

  /**
   * Get the name and frame range of a marker by index
   * @param idx - Zero-based marker index
   * @returns The marker, or null if the index is out of range
   *
   * @example
   * ```typescript
   * for (let i = 0; i < animation.markersCnt(); i++) {
   *   const marker = animation.marker(i);
   *   console.log(`${marker.name}: ${marker.begin} - ${marker.end}`);
   * }
   * ```
   */
  public marker(idx: number): LottieMarker | null {
    const Module = getModule();
    const namePtr = Module._malloc(4);
    const beginPtr = Module._malloc(4);
    const endPtr = Module._malloc(4);

    try {
      const result = Module._tvg_lottie_animation_get_marker_info(
        this.ptr,
        idx,
        namePtr,
        beginPtr,
        endPtr,
      );
      if (result !== ThorVGResultCode.Success) {
        checkResult(result, 'marker');
        return null;
      }

      // belongs to the animation (don't free).
      const strPtr = Module.HEAPU32[namePtr >> 2]!;
      if (!strPtr) return null;

      return {
        name: Module.UTF8ToString(strPtr),
        begin: Module.HEAPF32[beginPtr >> 2]!,
        end: Module.HEAPF32[endPtr >> 2]!,
      };
    } finally {
      Module._free(namePtr);
      Module._free(beginPtr);
      Module._free(endPtr);
    }
  }

  /**
   * Generate a slot from Lottie slot data, for overriding animation properties
   *
   * @param slot - The slot data. Pass an object and it is serialized for you, or a
   *               raw JSON string to hand through untouched - useful when the data
   *               already arrives as text.
   * @returns A non-zero slot ID on success
   *
   * @remarks
   * The slot format requires each entry to wrap its value in `p`. An entry without
   * it parses to an empty property, so `gen()` still returns a valid ID but the
   * override does nothing.
   *
   * @example
   * ```typescript
   * const id = animation.gen({
   *   fill_color: { p: { a: 0, k: [1, 0, 0] } },
   * });
   * animation.apply(id);
   * ```
   *
   * @see {@link apply}
   * @see {@link del}
   */
  public gen(slot: LottieSlotData | string): number {
    const Module = getModule();
    const json = typeof slot === 'string' ? slot : JSON.stringify(slot);
    const slotPtr = Module.stringToNewUTF8(json);

    try {
      const id = Module._tvg_lottie_animation_gen_slot(this.ptr, slotPtr) >>> 0;
      if (id === 0) {
        handleError('Failed to generate slot', 'gen');
      }
      return id;
    } finally {
      Module._free(slotPtr);
    }
  }

  /**
   * Apply a previously generated slot to the animation
   * @param id - The slot ID from {@link gen}, or 0 to reset all applied slots
   */
  public apply(id: number): this {
    const Module = getModule();
    const result = Module._tvg_lottie_animation_apply_slot(this.ptr, id);
    checkResult(result, 'apply');
    return this;
  }

  /**
   * Delete a previously generated slot
   * @param id - The slot ID from {@link gen}
   */
  public del(id: number): this {
    const Module = getModule();
    const result = Module._tvg_lottie_animation_del_slot(this.ptr, id);
    checkResult(result, 'del');
    return this;
  }

  /**
   * Set the target frame for dynamic tweening.
   *
   * Starts a dynamic interpolation from the current animation frame toward `to`.
   * Use {@link tween} to update the interpolation progress.
   *
   * @param to - The target frame number of the interpolation
   *
   * @remarks
   * The dynamic tweening set by this method is discarded when {@link frame} is called.
   *
   * @example
   * ```typescript
   * animation.tweenTo(60);
   * // In an animation loop, advance progress from 0.0 to 1.0
   * animation.tween(progress);
   * canvas.update().render();
   * ```
   *
   * @see {@link tween}
   */
  public tweenTo(to: number): this {
    const Module = getModule();
    const result = Module._tvg_lottie_animation_tween_to(this.ptr, to);
    if (result !== ThorVGResultCode.Success) {
      checkResult(result, 'tweenTo');
      return this;
    }
    this.#tweenTarget = to;
    return this;
  }

  /**
   * Update the current tween toward the target frame.
   *
   * Advances the interpolation started by {@link tweenTo} using the given progress value.
   *
   * @param progress - The current progress of the interpolation (range: 0.0 to 1.0)
   *
   * @remarks
   * {@link tweenTo} must be called before calling this method.
   *
   * @see {@link tweenTo}
   */
  public tween(progress: number): this {
    const Module = getModule();
    const result = Module._tvg_lottie_animation_tween_go(this.ptr, progress);
    if (result !== ThorVGResultCode.Success) {
      checkResult(result, 'tween');
      return this;
    }
    if (this.#tweenTarget !== null && Math.abs(progress - 1) <= 5e-5) {
      this._syncFrame(this.#tweenTarget);
    }
    return this;
  }

  /**
   * Set the quality level for Lottie effects such as blur and shadows
   * @param value - Quality level from 0 (fastest) to 100 (best), default 50.
   *                Values outside the range are clamped.
   */
  public quality(value: number): this {
    const Module = getModule();
    const clamped = Math.round(Math.max(0, Math.min(100, value)));
    const result = Module._tvg_lottie_animation_set_quality(this.ptr, clamped);
    checkResult(result, 'quality');
    return this;
  }

  /**
   * Check whether Lottie expressions are supported in this build.
   *
   * @returns `true` if expression support is enabled, otherwise `false`
   *
   * @example
   * ```typescript
   * if (TVG.LottieAnimation.expressions()) {
   *   console.log('Lottie expressions are supported');
   * }
   * ```
   */
  public static expressions(): boolean {
    const Module = getModule();
    return Boolean(Module._tvg_lottie_animation_expressions_supported());
  }

  /**
   * Retrieves the master playback volume of the Lottie animation.
   * @returns The current master playback volume, otherwise 0 if the animation is not loaded.
   * @beta
   */
  public volume(): number;
  /**
   * Sets the master playback volume of the Lottie animation.
   *
   * The specified volume is applied to all media assets in the animation.
   * Each media asset preserves its own volume, and the effective playback
   * volume is calculated by multiplying the master volume by the media
   * asset's volume.
   *
   * A value of 1.0 preserves the original volume.
   * A value of 0.0 mutes all media.
   * Values greater than 1.0 amplify the playback volume.
   *
   * The recommended range is [0.0, 2.0].
   *
   * @param value - Master playback volume.
   *
   * @remarks
   * Audio playback requires the main thread. Inside a Web Worker, the
   * audio layers are muted.
   *
   * @beta
   */
  public volume(value: number): this;
  public volume(value?: number): number | this {
    const Module = getModule();
    if (value === undefined) return Module._tvg_lottie_animation_get_volume(this.ptr);
    const result = Module._tvg_lottie_animation_set_volume(this.ptr, value);
    checkResult(result, 'volume');
    return this;
  }

  public override dispose(): void {
    if (this.isDisposed) {
      return;
    }

    this.#audio?.dispose();
    this.#audio = null;
    this.#audioData.clear();

    if (this.#resolverPtr) {
      const Module = getModule();
      Module._tvg_lottie_animation_set_audio_resolver(this.ptr, 0, 0);
      deleteFunction(Module, this.#resolverPtr);
      callbackRegistry.unregister(this);
      this.#resolverPtr = null;
    }

    super.dispose();
  }

  #syncAudio(frame: number): void {
    const audio = this.#audio;
    if (!audio) return;

    const info = this.info();
    audio.tick(frame, info?.fps ?? 0, info?.totalFrames ?? 0);
  }

  #readAudio(ptr: number): AudioInfo | null {
    const Module = getModule();

    //Tvg_Audio_Info
    const srcPtr = Module.HEAPU32[ptr >> 2]!; // const char*, a path or the embedded bytes
    const mime = Module.HEAPU32[(ptr + 4) >> 2]!; // const char*
    const size = Module.HEAPU32[(ptr + 8) >> 2]!; // uint32_t
    const offset = Module.HEAPF32[(ptr + 12) >> 2]!; // float, seconds into the audio
    const volume = Module.HEAPF32[(ptr + 16) >> 2]!; // float, 0 to 100
    const active = Module.HEAPU8[ptr + 20] !== 0; // bool
    const embedded = Module.HEAPU8[ptr + 21] !== 0; // bool

    if (!srcPtr || (embedded && size === 0)) return null;

    const path = embedded ? null : Module.UTF8ToString(srcPtr);
    if (path !== null && !path) return null;

    let src: string | Uint8Array;
    if (path !== null) {
      src = path;
    } else {
      let data = this.#audioData.get(srcPtr);
      if (!data) {
        data = Module.HEAPU8.slice(srcPtr, srcPtr + size);
        this.#audioData.set(srcPtr, data);
      }
      src = data;
    }

    return {
      active,
      offset,
      volume: volume / 100,
      src,
      mimeType: embedded && mime ? Module.UTF8ToString(mime) : null,
    };
  }

  #attachAudio(): void {
    const Module = getModule();

    this.#audio?.dispose();
    this.#audio = new LottieAudio();
    this.#audioData.clear();

    if (!this.#resolverPtr) {
      const self = new WeakRef(this);

      const funcPtr = createFunction(Module, 'void', ['ptr', 'ptr'], (infoPtr) => {
        const anim = self.deref();
        if (!anim) return;

        const info = anim.#readAudio(infoPtr);
        if (!info) return;

        anim.#audio?.resolve(info, anim.frame());
      });

      this.#resolverPtr = funcPtr;
      callbackRegistry.register(this, funcPtr, this);
    }

    const result = Module._tvg_lottie_animation_set_audio_resolver(this.ptr, this.#resolverPtr, 0);
    if (result !== ThorVGResultCode.Success && result !== ThorVGResultCode.InsufficientCondition) {
      checkResult(result, 'audio resolver');
    }
  }
}
