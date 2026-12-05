/**
 * Photo processing for My Pictures: crop to a square, downscale to at most 800 px and
 * re-encode as JPEG. The geometry is plain math (unit-tested); the canvas part runs in the
 * browser only.
 */

/** The largest side of a stored picture, in px. */
export const PICTURE_SIZE = 800;

/** A square region of the source image, in source pixels. */
export interface CropRect {
  x: number;
  y: number;
  size: number;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** The largest centered square: the starting crop. */
export function initialCrop(width: number, height: number): CropRect {
  const size = Math.min(width, height);
  return { x: (width - size) / 2, y: (height - size) / 2, size };
}

/** Keeps a crop inside the image. */
export function clampCrop(crop: CropRect, width: number, height: number): CropRect {
  const size = clamp(crop.size, 1, Math.min(width, height));
  return {
    x: clamp(crop.x, 0, width - size),
    y: clamp(crop.y, 0, height - size),
    size,
  };
}

/** Moves the crop by a distance in source pixels (dragging the photo moves it the other way). */
export function panCrop(
  crop: CropRect,
  dx: number,
  dy: number,
  width: number,
  height: number,
): CropRect {
  return clampCrop({ ...crop, x: crop.x + dx, y: crop.y + dy }, width, height);
}

/** Zooms around the crop's center; zoom 1 shows the largest square, 3 a third of it. */
export function zoomCrop(crop: CropRect, zoom: number, width: number, height: number): CropRect {
  const size = Math.min(width, height) / clamp(zoom, 1, 8);
  const cx = crop.x + crop.size / 2;
  const cy = crop.y + crop.size / 2;
  return clampCrop({ x: cx - size / 2, y: cy - size / 2, size }, width, height);
}

/** The stored picture's side: the crop's own size, but never more than `max`. Never upscales. */
export function outputSize(cropSize: number, max = PICTURE_SIZE): number {
  return Math.max(1, Math.round(Math.min(cropSize, max)));
}

/**
 * The canvas sizes to draw through, halving at most each time, ending at `target`.
 * Downscaling in halves keeps photos sharp in browsers whose single-step resize is rough.
 */
export function downscaleSteps(from: number, target: number): number[] {
  const steps: number[] = [];
  let size = from;
  while (size / 2 >= target) {
    size = Math.round(size / 2);
    if (size > target) steps.push(size);
  }
  steps.push(target);
  return steps;
}

/**
 * Decodes an image file (camera or gallery) into an element that canvases can draw, with its
 * EXIF rotation applied. Call `URL.revokeObjectURL(image.src)` once it's no longer needed.
 */
export async function loadImage(file: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  const image = new Image();
  image.src = url;
  try {
    await image.decode();
    return image;
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

/** Crops `crop` out of `image`, downscales it to at most `max` px and encodes it as JPEG. */
export async function cropAndDownscale(
  image: CanvasImageSource,
  crop: CropRect,
  max = PICTURE_SIZE,
  quality = 0.86,
): Promise<Blob> {
  const target = outputSize(crop.size, max);
  let canvas: HTMLCanvasElement | null = null;
  for (const size of downscaleSteps(Math.round(crop.size), target)) {
    const next = document.createElement('canvas');
    next.width = size;
    next.height = size;
    const context = next.getContext('2d');
    if (!context) throw new Error('Canvas is not available');
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    if (canvas) context.drawImage(canvas, 0, 0, size, size);
    else context.drawImage(image, crop.x, crop.y, crop.size, crop.size, 0, 0, size, size);
    canvas = next;
  }
  const finished = canvas;
  if (!finished) throw new Error('Nothing to draw');
  return new Promise((resolve, reject) => {
    finished.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Could not encode the picture'))),
      'image/jpeg',
      quality,
    );
  });
}
