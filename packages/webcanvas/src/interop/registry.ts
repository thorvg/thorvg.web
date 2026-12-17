/**
 * FinalizationRegistry instances for automatic memory management
 */

import { getModule, hasModule, deleteFunction } from './module';
import { Paint } from '../core/Paint';
import type { VideoResource } from '../core/media/Video';

export interface RegistryToken {
  ptr: number;
  cleanup: (ptr: number) => void;
}

function createRegistry(): FinalizationRegistry<RegistryToken> {
  return new FinalizationRegistry<RegistryToken>((heldValue) => {
    if (heldValue.ptr && hasModule()) {
      heldValue.cleanup(heldValue.ptr);
    }
  });
}

// Used for function pointers
function createFunctionRegistry(): FinalizationRegistry<number> {
  return new FinalizationRegistry<number>((funcPtr) => {
    if (hasModule()) {
      deleteFunction(getModule(), funcPtr);
    }
  });
}

// off-thread resources for media objects
function createMediaRegistry(): FinalizationRegistry<VideoResource> {
  return new FinalizationRegistry<VideoResource>((res) => {
    res.worker?.terminate();
    res.audio?.close();
    if (res.ptr && hasModule()) {
      const Module = getModule();
      Paint.releaseData(Module._tvg_video_get_picture(res.ptr));
      Module._tvg_video_del(res.ptr);
    }
  });
}

/**
 * Registry for Shape objects
 */
export const shapeRegistry = createRegistry();

/**
 * Registry for Scene objects
 */
export const sceneRegistry = createRegistry();

/**
 * Registry for Picture objects
 */
export const pictureRegistry = createRegistry();

/**
 * Registry for Text objects
 */
export const textRegistry = createRegistry();

/**
 * Registry for gradient fills
 */
export const gradientRegistry = createRegistry();

/**
 * Registry for Accessor objects
 */
export const accessorRegistry = createRegistry();

/**
 * Registry for Animation objects
 */
export const animationRegistry = createRegistry();

/**
 * Registry for callback functions
 */
export const callbackRegistry = createFunctionRegistry();

/**
 * Registry for Video objects
 */
export const videoRegistry = createMediaRegistry();
