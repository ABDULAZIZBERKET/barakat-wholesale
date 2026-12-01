"use client";

import React, { useState } from "react";
import { getBlurPlaceholderUrl, getOptimizedImageUrl } from "@/lib/imageOptimizer";

interface Props {
  src: string;
  alt: string;
  width?: number;
  priority?: boolean;
  className?: string;
}

/**
 * Progressive Blur-Up Image component (Zara / Instagram / Pinterest style):
 * - Immediately displays a ~1KB blurred color silhouette (LQIP) on slow connections.
 * - Loads an optimized WebP/AVIF image lazily & asynchronously.
 * - Smoothly crossfades to razor-sharp HD the moment it finishes loading.
 */
export default function ProgressiveImage({
  src,
  alt,
  width = 650,
  priority = false,
  className = "",
}: Props) {
  const [loaded, setLoaded] = useState(false);

  const optimizedSrc = getOptimizedImageUrl(src, width);
  const blurSrc = getBlurPlaceholderUrl(src);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#eeede8]">
      {/* Tiny 1KB Blurred Color Silhouette Placeholder */}
      {blurSrc && (
        <img
          src={blurSrc}
          alt=""
          aria-hidden="true"
          className={`absolute inset-0 w-full h-full object-cover scale-110 blur-xl transition-opacity duration-700 ${
            loaded ? "opacity-0" : "opacity-100"
          }`}
        />
      )}

      {/* Subtle Shimmer Overlay while loading */}
      {!loaded && (
        <div className="absolute inset-0 bg-gradient-to-tr from-black/5 via-white/20 to-black/5 animate-pulse pointer-events-none" />
      )}

      {/* Main Optimized HD Image */}
      <img
        src={optimizedSrc}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        onLoad={() => setLoaded(true)}
        className={`relative w-full h-full object-cover transition-all duration-700 ease-out ${
          loaded ? "opacity-100 blur-0" : "opacity-0 blur-md"
        } ${className}`}
      />
    </div>
  );
}
