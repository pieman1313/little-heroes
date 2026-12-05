import { useEffect, useEffectEvent, useRef, useState, type PointerEvent } from 'react';
import {
  cropAndDownscale,
  initialCrop,
  loadImage,
  panCrop,
  zoomCrop,
  type CropRect,
} from '@kit/photo';
import { addPicture } from '@kit/pictures';
import { capturePointer } from '@kit/pointer';
import { strings } from '../strings';

const t = strings.pictures;

interface CropDialogProps {
  file: File;
  /** Photos still waiting after this one. */
  remaining: number;
  onDone: () => void;
  onFailed: () => void;
}

/** Crop a photo to a square: drag to position it, zoom with the slider, then save. */
export function CropDialog({ file, remaining, onDone, onFailed }: CropDialogProps) {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [crop, setCrop] = useState<CropRect | null>(null);
  const [zoom, setZoom] = useState(1);
  const [viewSize, setViewSize] = useState(0);
  const [saving, setSaving] = useState(false);
  const view = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const failed = useEffectEvent(onFailed);

  useEffect(() => {
    let cancelled = false;
    let loaded: HTMLImageElement | null = null;
    loadImage(file)
      .then((img) => {
        loaded = img;
        if (cancelled) return;
        setImage(img);
        setCrop(initialCrop(img.naturalWidth, img.naturalHeight));
      })
      .catch(() => {
        if (!cancelled) failed();
      });
    return () => {
      cancelled = true;
      if (loaded) URL.revokeObjectURL(loaded.src);
    };
  }, [file]);

  useEffect(() => {
    const element = view.current;
    if (!element) return;
    const observer = new ResizeObserver(() => setViewSize(element.clientWidth));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const width = image?.naturalWidth ?? 1;
  const height = image?.naturalHeight ?? 1;
  const scale = crop && viewSize ? viewSize / crop.size : 0;

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || drag.current) return;
    capturePointer(event.currentTarget, event.pointerId);
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const last = drag.current;
    if (!last || last.id !== event.pointerId || !crop || !scale) return;
    const dx = event.clientX - last.x;
    const dy = event.clientY - last.y;
    drag.current = { ...last, x: event.clientX, y: event.clientY };
    setCrop(panCrop(crop, -dx / scale, -dy / scale, width, height));
  };

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.id === event.pointerId) drag.current = null;
  };

  const save = async () => {
    if (!image || !crop || saving) return;
    setSaving(true);
    try {
      await addPicture(await cropAndDownscale(image, crop));
      onDone();
    } catch {
      onFailed();
    }
  };

  return (
    <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="crop-title">
      <div className="dialog__card">
        <h2 id="crop-title">{t.cropTitle}</h2>
        <p className="muted">{t.cropHelp}</p>
        <div
          ref={view}
          className="crop"
          data-testid="crop-view"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          {image && crop && scale > 0 && (
            <img
              className="crop__image"
              src={image.src}
              alt=""
              draggable={false}
              style={{
                width: width * scale,
                height: height * scale,
                transform: `translate(${-crop.x * scale}px, ${-crop.y * scale}px)`,
              }}
            />
          )}
        </div>
        <label className="field">
          <span className="field__label">{t.zoom}</span>
          <input
            type="range"
            min={1}
            max={3}
            step={0.01}
            value={zoom}
            disabled={!crop}
            onChange={(event) => {
              const next = Number(event.target.value);
              setZoom(next);
              if (crop) setCrop(zoomCrop(crop, next, width, height));
            }}
          />
        </label>
        {remaining > 0 && <p className="muted">{t.queued(remaining)}</p>}
        <div className="row row--end">
          <button type="button" className="button" onClick={onDone} disabled={saving}>
            {t.cancel}
          </button>
          <button
            type="button"
            className="button button--primary"
            onClick={() => void save()}
            disabled={!crop || saving}
          >
            {saving ? t.saving : t.save}
          </button>
        </div>
      </div>
    </div>
  );
}
