import React, { useEffect, useState } from "react";
import { Music2 } from "lucide-react";
import { cn } from "../../features/player/utils/cn";
import { resolveTrackImageUrl } from "../../features/player/utils/format";

export interface ArtworkImageProps {
  img?: string;
  alt: string;
  className?: string;
  iconClassName?: string;
  eager?: boolean;
  imgRef?: React.RefObject<HTMLImageElement | null>;
  onImageLoad?: () => void;
}

export const ArtworkImage = React.memo(function ArtworkImage({
  img,
  alt,
  className,
  iconClassName,
  eager = false,
  imgRef,
  onImageLoad,
}: ArtworkImageProps) {
  const src = resolveTrackImageUrl(img);
  const [status, setStatus] = useState<"loading" | "loaded" | "error">(
    src ? "loading" : "error"
  );

  useEffect(() => {
    setStatus(src ? "loading" : "error");
  }, [src]);

  return (
    <div
      className={cn(
        "relative overflow-hidden bg-linear-to-br from-neutral-800 via-neutral-900 to-black flex items-center justify-center",
        className
      )}
    >
      {status === "loading" && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-white/5 animate-pulse"
        />
      )}

      {status === "error" || !src ? (
        <div
          aria-hidden="true"
          className="flex flex-col items-center justify-center w-full h-full bg-linear-to-br from-pink-500/20 via-neutral-900 to-indigo-500/20 text-neutral-400"
        >
          <Music2 className={cn("w-1/3 h-1/3", iconClassName)} />
        </div>
      ) : (
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          crossOrigin="anonymous"
          onLoad={() => {
            setStatus("loaded");
            onImageLoad?.();
          }}
          onError={() => setStatus("error")}
          className={cn(
            "w-full h-full object-cover transition-opacity duration-300",
            status === "loaded" ? "opacity-100" : "opacity-0"
          )}
        />
      )}
    </div>
  );
});
