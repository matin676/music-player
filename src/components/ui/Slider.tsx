import React, {
  useCallback,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { cn } from "../../features/player/utils/cn";
import { clamp } from "../../features/player/utils/format";

export interface SliderHandle {
  /** Imperatively updates fill & thumb without triggering a React re-render */
  setVisualProgress: (ratio: number, bufferedRatio?: number) => void;
}

export interface SliderProps {
  value: number;
  min?: number;
  max: number;
  step?: number;
  disabled?: boolean;
  label: string;
  valueText: string;
  formatTooltip?: (value: number) => string;
  onValueChange: (value: number) => void;
  onValueCommit?: (value: number) => void;
  onDragStart?: () => void;
  onDragEnd?: () => void;
  className?: string;
  trackClassName?: string;
  accentClassName?: string;
}

export const Slider = React.forwardRef<SliderHandle, SliderProps>(
  (
    {
      value,
      min = 0,
      max,
      step = 1,
      disabled = false,
      label,
      valueText,
      formatTooltip,
      onValueChange,
      onValueCommit,
      onDragStart,
      onDragEnd,
      className,
      trackClassName,
      accentClassName,
    },
    ref
  ) => {
    const trackRef = useRef<HTMLDivElement>(null);
    const fillRef = useRef<HTMLDivElement>(null);
    const bufferRef = useRef<HTMLDivElement>(null);
    const thumbRef = useRef<HTMLDivElement>(null);

    const [isDragging, setIsDragging] = useState(false);
    const [hoverRatio, setHoverRatio] = useState<number | null>(null);
    const dragValueRef = useRef<number>(value);

    const safeMax = Number.isFinite(max) && max > min ? max : min + 1;
    const controlledRatio = clamp((value - min) / (safeMax - min), 0, 1);

    const applyVisualRatio = useCallback(
      (ratio: number, bufferedRatio?: number) => {
        const clamped = clamp(ratio, 0, 1);
        const pct = `${(clamped * 100).toFixed(3)}%`;

        if (fillRef.current) {
          fillRef.current.style.width = pct;
        }
        if (thumbRef.current) {
          thumbRef.current.style.left = pct;
        }
        if (bufferRef.current && typeof bufferedRatio === "number") {
          bufferRef.current.style.width = `${(clamp(bufferedRatio, 0, 1) * 100).toFixed(3)}%`;
        }
      },
      []
    );

    useImperativeHandle(
      ref,
      () => ({
        setVisualProgress: applyVisualRatio,
      }),
      [applyVisualRatio]
    );

    const ratioFromClientX = useCallback((clientX: number): number => {
      const rect = trackRef.current?.getBoundingClientRect();
      if (!rect || rect.width <= 0) return 0;
      return clamp((clientX - rect.left) / rect.width, 0, 1);
    }, []);

    const valueFromRatio = useCallback(
      (ratio: number): number => {
        const raw = min + clamp(ratio, 0, 1) * (safeMax - min);
        if (step > 0) {
          const snapped = Math.round(raw / step) * step;
          return clamp(Number(snapped.toFixed(4)), min, safeMax);
        }
        return clamp(raw, min, safeMax);
      },
      [min, safeMax, step]
    );

    const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
      if (disabled) return;
      e.preventDefault();
      e.currentTarget.focus();
      e.currentTarget.setPointerCapture(e.pointerId);

      const ratio = ratioFromClientX(e.clientX);
      const nextVal = valueFromRatio(ratio);
      dragValueRef.current = nextVal;

      setIsDragging(true);
      onDragStart?.();
      applyVisualRatio(ratio);
      onValueChange(nextVal);
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      if (disabled) return;
      const ratio = ratioFromClientX(e.clientX);
      setHoverRatio(ratio);

      if (!isDragging) return;
      const nextVal = valueFromRatio(ratio);
      dragValueRef.current = nextVal;
      applyVisualRatio(ratio);
      onValueChange(nextVal);
    };

    const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isDragging) return;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      setIsDragging(false);
      onDragEnd?.();
      onValueCommit?.(dragValueRef.current);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (disabled) return;
      const range = safeMax - min;
      const smallStep = step > 0 && range / step <= 100 ? step : Math.max(step, range * 0.05);
      const largeStep = Math.max(smallStep * 2, range * 0.1);

      let nextVal: number | null = null;
      switch (e.key) {
        case "ArrowRight":
        case "ArrowUp":
          nextVal = clamp(value + smallStep, min, safeMax);
          break;
        case "ArrowLeft":
        case "ArrowDown":
          nextVal = clamp(value - smallStep, min, safeMax);
          break;
        case "PageUp":
          nextVal = clamp(value + largeStep, min, safeMax);
          break;
        case "PageDown":
          nextVal = clamp(value - largeStep, min, safeMax);
          break;
        case "Home":
          nextVal = min;
          break;
        case "End":
          nextVal = safeMax;
          break;
        default:
          return;
      }

      e.preventDefault();
      applyVisualRatio((nextVal - min) / (safeMax - min));
      onValueChange(nextVal);
      onValueCommit?.(nextVal);
    };

    const tooltipRatio = isDragging ? (dragValueRef.current - min) / (safeMax - min) : hoverRatio;
    const tooltipValue = tooltipRatio !== null ? valueFromRatio(tooltipRatio) : null;

    return (
      <div
        ref={trackRef}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={safeMax}
        aria-valuenow={Math.round(clamp(value, min, safeMax) * 100) / 100}
        aria-valuetext={valueText}
        aria-disabled={disabled}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onPointerLeave={() => {
          if (!isDragging) setHoverRatio(null);
        }}
        onKeyDown={handleKeyDown}
        className={cn(
          "relative flex items-center w-full min-h-[44px] py-4 select-none touch-none group",
          disabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-400 focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-950 rounded-full",
          className
        )}
      >
        {/* Hover / Drag Tooltip */}
        {formatTooltip && tooltipRatio !== null && tooltipValue !== null && !disabled && (
          <div
            className="absolute -top-6 -translate-x-1/2 px-2 py-0.5 rounded-md bg-neutral-900/95 border border-white/15 text-[11px] font-medium tabular-nums text-white shadow-lg pointer-events-none transition-opacity duration-100"
            style={{ left: `${clamp(tooltipRatio, 0.04, 0.96) * 100}%` }}
          >
            {formatTooltip(tooltipValue)}
          </div>
        )}

        {/* Track */}
        <div
          className={cn(
            "relative w-full h-1.5 group-hover:h-2 transition-[height] duration-150 bg-white/15 rounded-full overflow-hidden",
            isDragging && "h-2",
            trackClassName
          )}
        >
          {/* Buffered range */}
          <div
            ref={bufferRef}
            className="absolute inset-y-0 left-0 bg-white/20 rounded-full pointer-events-none"
            style={{ width: "0%" }}
          />
          {/* Active fill */}
          <div
            ref={fillRef}
            className={cn(
              "absolute inset-y-0 left-0 rounded-full pointer-events-none bg-linear-to-r from-pink-500 via-rose-500 to-amber-400",
              accentClassName
            )}
            style={{ width: `${(controlledRatio * 100).toFixed(3)}%` }}
          />
        </div>

        {/* Thumb */}
        <div
          ref={thumbRef}
          className={cn(
            "absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-white shadow-[0_0_10px_rgba(0,0,0,0.45)] pointer-events-none transition-transform duration-150",
            isDragging
              ? "scale-125 opacity-100 ring-4 ring-pink-500/30"
              : "scale-90 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
          )}
          style={{ left: `${(controlledRatio * 100).toFixed(3)}%` }}
        />
      </div>
    );
  }
);

Slider.displayName = "Slider";
