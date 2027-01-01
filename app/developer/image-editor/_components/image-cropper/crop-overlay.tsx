import { useContext } from "react"
import CanvasZoomContext from "../shared/canvas-zoom-context"
import { getCursorForHandle } from "./_lib/crop-math"
import { HANDLE_SIZE } from "./constants"
import type { AnchorMode, CropRect, CropShape, DragState } from "./types"

const HANDLE_HIT_SIZE = 36

export function CropOverlay({
  crop,
  anchorMode,
  cropShape = "rectangle",
  onDragStart,
}: {
  crop: CropRect
  anchorMode: AnchorMode
  cropShape?: CropShape
  onDragStart: (drag: DragState) => void
}) {
  const canvasZoom = useContext(CanvasZoomContext)
  const hitHalf = HANDLE_HIT_SIZE / 2
  const isCircle = cropShape === "circle"
  const handles: { type: DragState["type"]; style: React.CSSProperties }[] = [
    {
      type: "nw",
      style: { left: crop.x - hitHalf, top: crop.y - hitHalf },
    },
    {
      type: "ne",
      style: {
        left: crop.x + crop.width - hitHalf,
        top: crop.y - hitHalf,
      },
    },
    {
      type: "sw",
      style: {
        left: crop.x - hitHalf,
        top: crop.y + crop.height - hitHalf,
      },
    },
    {
      type: "se",
      style: {
        left: crop.x + crop.width - hitHalf,
        top: crop.y + crop.height - hitHalf,
      },
    },
    {
      type: "n",
      style: {
        left: crop.x + crop.width / 2 - hitHalf,
        top: crop.y - hitHalf,
      },
    },
    {
      type: "s",
      style: {
        left: crop.x + crop.width / 2 - hitHalf,
        top: crop.y + crop.height - hitHalf,
      },
    },
    {
      type: "e",
      style: {
        left: crop.x + crop.width - hitHalf,
        top: crop.y + crop.height / 2 - hitHalf,
      },
    },
    {
      type: "w",
      style: {
        left: crop.x - hitHalf,
        top: crop.y + crop.height / 2 - hitHalf,
      },
    },
  ]

  return (
    <div
      className="absolute inset-0"
      role="application"
      aria-label="Image crop area"
    >
      {isCircle ? (
        <div
          className="absolute inset-0 bg-black/70"
          style={{
            WebkitMaskImage:
              "radial-gradient(ellipse closest-side, transparent 99%, #000 100%)",
            maskImage:
              "radial-gradient(ellipse closest-side, transparent 99%, #000 100%)",
            WebkitMaskRepeat: "no-repeat",
            maskRepeat: "no-repeat",
            WebkitMaskPosition: `${crop.x}px ${crop.y}px`,
            maskPosition: `${crop.x}px ${crop.y}px`,
            WebkitMaskSize: `${crop.width}px ${crop.height}px`,
            maskSize: `${crop.width}px ${crop.height}px`,
          }}
        />
      ) : (
        <div
          className="absolute inset-0 bg-black/70"
          style={{
            clipPath: `polygon(
              evenodd,
              0% 0%, 100% 0%, 100% 100%, 0% 100%,
              0% 0%,
              ${crop.x}px ${crop.y}px,
              ${crop.x + crop.width}px ${crop.y}px,
              ${crop.x + crop.width}px ${crop.y + crop.height}px,
              ${crop.x}px ${crop.y + crop.height}px,
              ${crop.x}px ${crop.y}px
            )`,
          }}
        />
      )}
      <div
        className="absolute pointer-events-none border-2 border-white/70"
        style={{
          left: crop.x,
          top: crop.y,
          width: crop.width,
          height: crop.height,
          borderRadius: isCircle ? "50%" : undefined,
          boxShadow: "inset 0 0 0 1px rgba(255, 255, 255, 0.3)",
        }}
      />
      <button
        type="button"
        aria-label="Move crop area"
        className="no-bounce absolute touch-none border-2 border-white/70 bg-transparent"
        style={{
          left: crop.x,
          top: crop.y,
          width: crop.width,
          height: crop.height,
          borderRadius: isCircle ? "50%" : undefined,
          cursor: anchorMode === "edge" ? "move" : "default",
          pointerEvents: anchorMode === "edge" ? "auto" : "none",
        }}
        onPointerDown={(e) => {
          if (anchorMode !== "edge") return
          e.preventDefault()
          onDragStart({
            type: "move",
            startX: e.clientX,
            startY: e.clientY,
            startCrop: { ...crop },
            canvasZoom,
          })
        }}
      />
      {handles.map(({ type, style }) => (
        <button
          key={type}
          type="button"
          aria-label={`Resize ${type}`}
          className="no-bounce absolute flex size-9 items-center justify-center touch-none bg-transparent"
          style={{
            ...style,
            cursor: getCursorForHandle(type),
            zIndex: 10,
          }}
          onPointerDown={(e) => {
            e.preventDefault()
            e.stopPropagation()
            onDragStart({
              type,
              startX: e.clientX,
              startY: e.clientY,
              startCrop: { ...crop },
              canvasZoom,
            })
          }}
        >
          <span
            className="pointer-events-none block rounded-sm border border-dev-border bg-white"
            style={{ width: HANDLE_SIZE, height: HANDLE_SIZE }}
          />
        </button>
      ))}
    </div>
  )
}
