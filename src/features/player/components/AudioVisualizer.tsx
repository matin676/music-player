import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import { audioEngine } from "../services/audioEngine";

interface AudioVisualizerProps {
  isPlaying: boolean;
  className?: string;
}

const BAR_COUNT = 24;

export default function AudioVisualizer({
  isPlaying,
  className = "",
}: AudioVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const drawStatic = () => {
      const { width, height } = canvas;
      ctx.clearRect(0, 0, width, height);
      const barWidth = Math.max(2, (width - (BAR_COUNT - 1) * 3) / BAR_COUNT);

      for (let i = 0; i < BAR_COUNT; i += 1) {
        const barHeight = 4;
        const x = i * (barWidth + 3);
        const y = height - barHeight;
        ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, 2);
        ctx.fill();
      }
    };

    const syncCanvasResolution = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        canvas.width = Math.floor(rect.width * dpr);
        canvas.height = Math.floor(rect.height * dpr);
      }
      if (!isPlaying || prefersReducedMotion || document.hidden) {
        drawStatic();
      }
    };

    syncCanvasResolution();

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(syncCanvasResolution);
      resizeObserver.observe(canvas);
    }

    if (!isPlaying || prefersReducedMotion) {
      drawStatic();
      return () => {
        resizeObserver?.disconnect();
      };
    }

    let rafId: number | null = null;
    let freqData: Uint8Array<ArrayBuffer> | null = null;

    const renderFrame = () => {
      rafId = null;
      if (document.hidden || !isPlaying) return;

      const analyser = audioEngine.getAnalyserNode();
      const { width, height } = canvas;
      ctx.clearRect(0, 0, width, height);

      const barWidth = Math.max(2, (width - (BAR_COUNT - 1) * 3) / BAR_COUNT);

      if (analyser) {
        if (!freqData || freqData.length !== analyser.frequencyBinCount) {
          freqData = new Uint8Array(analyser.frequencyBinCount);
        }
        analyser.getByteFrequencyData(freqData);
      }

      const grad = ctx.createLinearGradient(0, 0, width, 0);
      grad.addColorStop(0, "rgba(236, 72, 153, 0.9)");
      grad.addColorStop(0.5, "rgba(244, 63, 94, 0.9)");
      grad.addColorStop(1, "rgba(251, 191, 36, 0.85)");
      ctx.fillStyle = grad;

      for (let i = 0; i < BAR_COUNT; i += 1) {
        const binIndex = freqData
          ? Math.min(freqData.length - 1, Math.floor((i / BAR_COUNT) * freqData.length))
          : 0;
        const rawVal = freqData ? freqData[binIndex] / 255 : 0.25;
        const barHeight = Math.max(4, rawVal * height);
        const x = i * (barWidth + 3);
        const y = height - barHeight;

        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, 2);
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    const handleVisibility = () => {
      if (document.hidden) {
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
      } else if (isPlaying && rafId === null) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    if (!document.hidden) {
      rafId = window.requestAnimationFrame(renderFrame);
    }

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      document.removeEventListener("visibilitychange", handleVisibility);
      resizeObserver?.disconnect();
    };
  }, [isPlaying, prefersReducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`w-full h-7 pointer-events-none ${className}`}
    />
  );
}
