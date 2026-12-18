"use client";
import { useEffect, useRef, useState } from "react";

interface Props {
  file: File;
  onConfirm: (cropped: File) => void;
  onCancel: () => void;
  outputSize?: number;
}

const CROP_SIZE = 480;

export default function ImageCropModal({ file, onConfirm, onCancel, outputSize = 1000 }: Props) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [imgSrc, setImgSrc] = useState("");
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [scale, setScale] = useState(1);
  const [minScale, setMinScale] = useState(1);
  const [natural, setNatural] = useState({ w: 0, h: 0 });
  const dragging = useRef(false);
  const lastPos = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setImgSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function clampOffset(ox: number, oy: number, s: number, nw: number, nh: number) {
    const maxX = Math.max(0, (nw * s - CROP_SIZE) / 2);
    const maxY = Math.max(0, (nh * s - CROP_SIZE) / 2);
    return {
      x: Math.max(-maxX, Math.min(maxX, ox)),
      y: Math.max(-maxY, Math.min(maxY, oy)),
    };
  }

  function handleImgLoad() {
    const img = imgRef.current;
    if (!img) return;
    const nw = img.naturalWidth;
    const nh = img.naturalHeight;
    const min = Math.max(CROP_SIZE / nw, CROP_SIZE / nh);
    setNatural({ w: nw, h: nh });
    setMinScale(min);
    setScale(min);
    setOffset({ x: 0, y: 0 });
  }

  function onPointerDown(e: React.PointerEvent) {
    dragging.current = true;
    lastPos.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
  }

  function onPointerMove(e: React.PointerEvent) {
    if (!dragging.current) return;
    const dx = e.clientX - lastPos.current.x;
    const dy = e.clientY - lastPos.current.y;
    lastPos.current = { x: e.clientX, y: e.clientY };
    setOffset(prev => clampOffset(prev.x + dx, prev.y + dy, scale, natural.w, natural.h));
  }

  function onPointerUp() { dragging.current = false; }

  function onWheel(e: React.WheelEvent) {
    e.preventDefault();
    const factor = e.deltaY > 0 ? 0.95 : 1.05;
    const newScale = Math.max(minScale, Math.min(scale * factor, minScale * 5));
    setScale(newScale);
    setOffset(prev => clampOffset(prev.x, prev.y, newScale, natural.w, natural.h));
  }

  function onSliderChange(e: React.ChangeEvent<HTMLInputElement>) {
    const newScale = parseFloat(e.target.value);
    setScale(newScale);
    setOffset(prev => clampOffset(prev.x, prev.y, newScale, natural.w, natural.h));
  }

  function handleConfirm() {
    if (!natural.w || !imgRef.current) return;
    const canvas = document.createElement("canvas");
    canvas.width = outputSize;
    canvas.height = outputSize;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Convert crop window (CSS px) to natural image coordinates
    const cropNatSize = CROP_SIZE / scale;
    const cropX = natural.w / 2 - offset.x / scale - cropNatSize / 2;
    const cropY = natural.h / 2 - offset.y / scale - cropNatSize / 2;

    ctx.drawImage(imgRef.current, cropX, cropY, cropNatSize, cropNatSize, 0, 0, outputSize, outputSize);
    canvas.toBlob(blob => {
      if (!blob) return;
      const cropped = new File([blob], file.name.replace(/\.[^.]+$/, ".jpg"), { type: "image/jpeg" });
      onConfirm(cropped);
    }, "image/jpeg", 0.92);
  }

  return (
    <div
      style={{
        position: "fixed", inset: 0, zIndex: 10000,
        background: "rgba(0,0,0,0.90)",
        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 20,
      }}
    >
      <p style={{ color: "rgba(255,255,255,0.55)", fontFamily: "var(--font-ui)", fontSize: 11, letterSpacing: "2.5px", textTransform: "uppercase", margin: 0 }}>
        Move and Scale
      </p>

      {/* Square crop window */}
      <div
        style={{
          width: CROP_SIZE, height: CROP_SIZE,
          position: "relative", overflow: "hidden",
          cursor: "grab", outline: "2px solid rgba(255,255,255,0.2)",
          flexShrink: 0, userSelect: "none",
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
        onWheel={onWheel}
      >
        {imgSrc && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            ref={imgRef}
            src={imgSrc}
            alt=""
            onLoad={handleImgLoad}
            draggable={false}
            style={{
              position: "absolute",
              width: natural.w > 0 ? natural.w * scale : "auto",
              height: natural.h > 0 ? natural.h * scale : "auto",
              maxWidth: "none",
              maxHeight: "none",
              left: "50%", top: "50%",
              transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
              pointerEvents: "none", userSelect: "none",
            }}
          />
        )}
      </div>

      {/* Zoom slider */}
      {natural.w > 0 && (
        <input
          type="range"
          min={minScale}
          max={minScale * 4}
          step={0.001}
          value={scale}
          onChange={onSliderChange}
          style={{ width: CROP_SIZE, accentColor: "var(--color-accent)", cursor: "pointer" }}
        />
      )}

      {/* Actions */}
      <div style={{ display: "flex", gap: 12 }}>
        <button
          onClick={onCancel}
          style={{
            background: "none", border: "1px solid rgba(255,255,255,0.25)",
            color: "rgba(255,255,255,0.75)", fontFamily: "var(--font-ui)", fontSize: 13,
            letterSpacing: "1.5px", textTransform: "uppercase",
            padding: "11px 28px", cursor: "pointer", borderRadius: 0,
          }}
        >
          Cancel
        </button>
        <button
          onClick={handleConfirm}
          style={{
            background: "var(--color-accent)", border: "none",
            color: "#fff", fontFamily: "var(--font-ui)", fontSize: 13,
            letterSpacing: "1.5px", textTransform: "uppercase",
            padding: "11px 28px", cursor: "pointer", borderRadius: 0,
          }}
        >
          Crop &amp; Use
        </button>
      </div>
    </div>
  );
}
