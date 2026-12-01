/**
 * Optimizes Cloudinary image URLs for ultra-fast delivery (WebP/AVIF + auto quality + responsive width).
 * Leaves non-Cloudinary URLs untouched.
 */
export function getOptimizedImageUrl(url: string, width = 700): string {
  if (!url || !url.includes("res.cloudinary.com") || !url.includes("/upload/")) {
    return url;
  }
  // Avoid double-transforming if already transformed
  if (url.includes("/upload/f_auto,") || url.includes("/upload/c_fill,")) {
    return url;
  }
  return url.replace("/upload/", `/upload/f_auto,q_auto,w_${width},c_limit/`);
}

/**
 * Generates a tiny (~1 KB) blurred Low-Quality Image Placeholder (LQIP) from Cloudinary
 * so users on slow connections immediately see the real jacket colors & silhouette with a soft blur.
 */
export function getBlurPlaceholderUrl(url: string): string | null {
  if (!url || !url.includes("res.cloudinary.com") || !url.includes("/upload/")) {
    return null;
  }
  if (url.includes("/upload/f_auto,") || url.includes("/upload/c_fill,")) {
    return null;
  }
  return url.replace("/upload/", "/upload/w_40,e_blur:600,q_25,f_auto/");
}
