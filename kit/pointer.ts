/**
 * Keeps following one pointer even when it leaves the element. Capture can fail (the pointer
 * was already released, or the event was synthetic); following then still works while the
 * pointer stays on the element.
 */
export function capturePointer(element: Element, pointerId: number): void {
  try {
    element.setPointerCapture(pointerId);
  } catch {
    // Nothing to capture: carry on without it.
  }
}
