import React, { useCallback } from "react";
import { Volume1, Volume2, VolumeX } from "lucide-react";
import { Button } from "../../../components/ui/Button";
import { Slider } from "../../../components/ui/Slider";
import { usePlayerStore } from "../store/usePlayerStore";
import { cn } from "../utils/cn";

export interface VolumeControlProps {
  className?: string;
  showPercentage?: boolean;
}

export const VolumeControl = React.memo(function VolumeControl({
  className,
  showPercentage = true,
}: VolumeControlProps) {
  const volume = usePlayerStore((state) => state.volume);
  const isMuted = usePlayerStore((state) => state.isMuted);
  const setVolume = usePlayerStore((state) => state.setVolume);
  const toggleMute = usePlayerStore((state) => state.toggleMute);

  const effectiveVolume = isMuted ? 0 : volume;
  const percent = Math.round(effectiveVolume * 100);

  const VolumeIcon =
    effectiveVolume === 0 ? VolumeX : effectiveVolume < 0.5 ? Volume1 : Volume2;

  const handleVolumeChange = useCallback(
    (next: number) => {
      setVolume(next);
    },
    [setVolume]
  );

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <Button
        variant="icon"
        size="icon"
        onClick={toggleMute}
        aria-label={isMuted ? "Unmute audio" : "Mute audio"}
        aria-pressed={isMuted}
        title={isMuted ? "Unmute (M)" : "Mute (M)"}
      >
        <VolumeIcon className="w-4 h-4" />
      </Button>

      <div className="w-24 sm:w-28">
        <Slider
          value={effectiveVolume}
          min={0}
          max={1}
          step={0.02}
          label="Volume"
          valueText={`Volume ${percent} percent`}
          formatTooltip={(val) => `${Math.round(val * 100)}%`}
          onValueChange={handleVolumeChange}
          accentClassName="from-white/80 to-white"
        />
      </div>

      {showPercentage && (
        <span className="text-[11px] font-medium text-neutral-400 tabular-nums w-8 text-right hidden sm:inline">
          {percent}%
        </span>
      )}
    </div>
  );
});
