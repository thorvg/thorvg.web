/**
 * Load and control Lottie animations
 * @category Animation
 */

import { getModule } from '../interop/module';
import { WasmObject } from '../interop/WasmObject';
import { animationRegistry } from '../interop/registry';
import { Paint } from './Paint';
import { Picture } from './Picture';
import { checkResult, handleError, ThorVGResultCode } from '../common/errors';

/**
 * The playback information of an animation, returned by `Animation.info()`.
 *
 * @category Animation
 */
export interface AnimationInfo {
  /** The total number of frames in the animation. Frame numbering starts from 0. */
  totalFrames: number;
  /** The duration of the animation in seconds. */
  duration: number;
  /** The number of frames per second, calculated as `totalFrames / duration`. */
  fps: number;
}

/**
 * The playback segment of an animation, given in frames.
 *
 * @category Animation
 */
export interface AnimationSegment {
  /** Segment begin frame. */
  start: number;
  /** Segment end frame. It should not be lower than `start`. */
  end: number;
}

/**
 * Animation controller for Lottie animations
 * The Animation owns a Picture internally and manages frame updates
 * @category Animation
 *
 * @example
 * ```typescript
 * // Loading and playing a Lottie animation
 * const animation = new TVG.Animation();
 *
 * fetch('/animations/loader.json')
 *   .then(res => res.text())
 *   .then(lottieData => {
 *     animation.load(lottieData);
 *     const picture = animation.picture();
 *
 *     // Center and scale animation
 *     const size = picture.size();
 *     picture.translate(400 - size.width / 2, 300 - size.height / 2);
 *
 *     canvas.add(picture);
 *     animation.play();
 *   });
 *
 * // Later, when you are done
 * animation.dispose();
 * ```
 *
 * @example
 * ```typescript
 * // Controlling animation playback
 * const animation = new TVG.Animation();
 * animation.load(lottieData);
 *
 * const info = animation.getInfo();
 * console.log(`Duration: ${info.duration}s, FPS: ${info.fps}`);
 *
 * // Play with custom loop and speed
 * animation.loop(true).play();
 *
 * // Pause after 2 seconds
 * setTimeout(() => animation.pause(), 2000);
 *
 * // Jump to specific frame
 * animation.frame(30).render();
 * ```
 *
 * @example
 * ```typescript
 * // Animation segments and callbacks
 * const animation = new TVG.Animation();
 * animation.load(lottieData);
 *
 * // Play specific segment
 * animation.segment(0, 60);
 *
 * // Listen to frame updates
 * animation.play((frame) => {
 *   console.log(`Current frame: ${frame}`);
 * });
 * ```
 *
 * @see {@link LottieAnimation} for Lottie advanced features
 */
export class Animation extends WasmObject {
  #picture: Picture | null = null;
  #info: AnimationInfo | null = null;
  #isPlaying = false;
  #currentFrame = 0;
  #animationFrameId: number | null = null;
  #lastTime = 0;
  #onFrame?: (frame: number) => void;
  #loop = true;

  constructor();
  /** @internal */
  constructor(ptr?: number);
  constructor(ptr?: number) {
    super(ptr ?? getModule()._tvg_animation_new(), animationRegistry);

    if (!this.ptr) {
      handleError('Failed to create animation', 'Animation constructor');
    }
  }

  protected _cleanup(ptr: number): void {
    const Module = getModule();
    Paint.releaseData(Module._tvg_animation_get_picture(ptr));
    Module._tvg_animation_del(ptr);
  }

  /**
   * Get the Picture object that contains the animation content
   * The Picture is owned by the Animation and should not be manually disposed
   */
  public get picture(): Picture | null {
    if (!this.#picture && this.ptr) {
      const Module = getModule();
      const picturePtr = Module._tvg_animation_get_picture(this.ptr);

      if (picturePtr) {
        this.#picture = new Picture(picturePtr, true); // skip registry (Animation owns this picture)
        this.#picture._owner = this;
      }
    }
    return this.#picture;
  }

  /**
   * Load Lottie animation from raw data
   * @param data - Lottie JSON data as Uint8Array or string
   */
  public load(data: Uint8Array | string): this {
    const picture = this.picture;
    if (!picture) {
      handleError('Failed to get picture from animation', 'load');
      return this;
    }

    // Load data into the picture
    picture.load(data, {
      type: 'lot',
    });

    // Get animation info
    this.#updateInfo();

    return this;
  }

  /**
   * Get animation information (frames, duration, fps)
   */
  public info(): AnimationInfo | null {
    return this.#info;
  }

  /**
   * Get or set the current frame
   */
  public frame(): number;
  public frame(frameNumber: number): this;
  public frame(frameNumber?: number): number | this {
    const Module = getModule();

    if (frameNumber !== undefined) {
      // Setter
      this.#currentFrame = frameNumber;
      const result = Module._tvg_animation_set_frame(this.ptr, frameNumber);
      if (result !== ThorVGResultCode.Success && result !== ThorVGResultCode.InsufficientCondition) {
        checkResult(result, 'frame (set)');
      }
      return this;
    }

    // Getter
    return this.#currentFrame;
  }

  /** @internal */
  protected _syncFrame(frameNumber: number): void {
    this.#currentFrame = frameNumber;
  }

  /**
   * Set the playback segment (for partial playback)
   * @param begin - Segment begin frame
   * @param end - Segment end frame
   */
  public segment(begin: number, end: number): this {
    const Module = getModule();
    const result = Module._tvg_animation_set_segment(this.ptr, begin, end);
    checkResult(result, 'segment');
    return this;
  }

  /**
   * Play the animation
   * @param onFrame - Optional callback called on each frame update
   */
  public play(onFrame?: (frame: number) => void): this {
    if (this.#isPlaying) {
      return this;
    }

    if (!this.#info) {
      handleError('No animation loaded', 'play');
      return this;
    }

    this.#isPlaying = true;
    this.#onFrame = onFrame;
    this.#lastTime = 0;

    this.#animate(performance.now());

    return this;
  }

  /**
   * Pause the animation
   */
  public pause(): this {
    this.#isPlaying = false;
    if (this.#animationFrameId !== null) {
      cancelAnimationFrame(this.#animationFrameId);
      this.#animationFrameId = null;
    }
    return this;
  }

  /**
   * Stop the animation and reset to frame 0
   */
  public stop(): this {
    this.pause();
    this.frame(0);
    return this;
  }

  /**
   * Check if animation is currently playing
   */
  public isPlaying(): boolean {
    return this.#isPlaying;
  }

  /**
   * Set whether animation should loop
   */
  public setLoop(loop: boolean): this {
    this.#loop = loop;
    return this;
  }

  /**
   * Get loop status
   */
  public getLoop(): boolean {
    return this.#loop;
  }

  /**
   * Seek to a specific time (in seconds)
   */
  public seek(time: number): this {
    if (!this.#info) {
      handleError('No animation loaded', 'seek');
      return this;
    }

    const frame = (time / this.#info.duration) * this.#info.totalFrames;
    this.frame(Math.max(0, Math.min(this.#info.totalFrames - 1, frame)));
    return this;
  }

  /**
   * Get current time (in seconds)
   */
  public getCurrentTime(): number {
    if (!this.#info) {
      return 0;
    }
    return (this.#currentFrame / this.#info.totalFrames) * this.#info.duration;
  }

  /**
   * Manually dispose of this animation and free its WASM memory
   * The picture is disposed as well, so remove it from the canvas or scene first.
   */
  public override dispose(): void {
    if (this.isDisposed) {
      return;
    }

    this.pause();
    this.#info = null;

    if (this.#picture) {
      if (!this.#picture.isDisposed) this.#picture.resolver(null);
      this.#picture.dispose();
      this.#picture = null;
    }

    super.dispose();
  }

  /**
   * Internal animation loop
   *
   * @remarks
   * User must call canvas.update() and canvas.render() in the frame callback
   */
  #animate = (time: number): void => {
    if (!this.#isPlaying || !this.#info) {
      return;
    }

    if (this.#lastTime === 0) {
      this.#lastTime = time;
    }

    const deltaTime = (time - this.#lastTime) / 1000; // Convert to seconds
    this.#lastTime = time;

    // Calculate frame increment based on FPS
    const frameIncrement = this.#info.fps * deltaTime;
    this.#currentFrame += frameIncrement;

    // Handle looping
    if (this.#currentFrame >= this.#info.totalFrames) {
      if (this.#loop) {
        this.#currentFrame = this.#currentFrame % this.#info.totalFrames;
      } else {
        this.#currentFrame = this.#info.totalFrames - 1;
        this.pause();
        return;
      }
    }

    // Update animation frame
    const Module = getModule();
    Module._tvg_animation_set_frame(this.ptr, this.#currentFrame);

    // Call frame callback (user should call canvas.update() and canvas.render() here)
    if (this.#onFrame) {
      this.#onFrame(this.#currentFrame);
    }

    // Continue animation
    this.#animationFrameId = requestAnimationFrame(this.#animate);
  };

  /**
   * Update animation info from WASM
   */
  #updateInfo(): void {
    const Module = getModule();

    const totalFramePtr = Module._malloc(4);
    const durationPtr = Module._malloc(4);

    try {
      Module._tvg_animation_get_total_frame(this.ptr, totalFramePtr);
      Module._tvg_animation_get_duration(this.ptr, durationPtr);

      const totalFrames = new Float32Array(Module.HEAPF32.buffer, totalFramePtr, 1)[0]!;
      const duration = new Float32Array(Module.HEAPF32.buffer, durationPtr, 1)[0]!;
      const fps = totalFrames / duration;

      this.#info = {
        totalFrames,
        duration,
        fps,
      };
    } finally {
      Module._free(totalFramePtr);
      Module._free(durationPtr);
    }
  }
}
