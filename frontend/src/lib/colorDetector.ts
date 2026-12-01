import { JacketColor } from "./types";

interface NamedColor {
  nameAr: string;
  nameEn: string;
  hex: string;
  r: number;
  g: number;
  b: number;
}

const FASHION_PALETTE: NamedColor[] = [
  { nameAr: "أسود فحمي", nameEn: "Black", hex: "#111827", r: 17, g: 24, b: 39 },
  { nameAr: "رمادي فحمي", nameEn: "Charcoal Grey", hex: "#374151", r: 55, g: 65, b: 81 },
  { nameAr: "رمادي فاتح", nameEn: "Light Grey", hex: "#9ca3af", r: 156, g: 163, b: 175 },
  { nameAr: "أبيض ثلجي", nameEn: "Snow White", hex: "#f3f4f6", r: 243, g: 244, b: 246 },
  { nameAr: "كريمي بيج", nameEn: "Cream Beige", hex: "#e5dcc8", r: 229, g: 220, b: 200 },
  { nameAr: "جملي", nameEn: "Camel", hex: "#b88a58", r: 184, g: 138, b: 88 },
  { nameAr: "كاكي رملي", nameEn: "Khaki", hex: "#8b7355", r: 139, g: 115, b: 85 },
  { nameAr: "موكا دافئ", nameEn: "Mocha", hex: "#6f5341", r: 111, g: 83, b: 65 },
  { nameAr: "بني شوكولا", nameEn: "Brown", hex: "#4a2e1b", r: 74, g: 46, b: 27 },
  { nameAr: "كحلي ليلي", nameEn: "Navy Blue", hex: "#1e3a5f", r: 30, g: 58, b: 95 },
  { nameAr: "أزرق ملكي", nameEn: "Royal Blue", hex: "#2563eb", r: 37, g: 99, b: 235 },
  { nameAr: "أزرق جليدي", nameEn: "Ice Blue", hex: "#60a5fa", r: 96, g: 165, b: 250 },
  { nameAr: "زيتي شتوي", nameEn: "Olive Green", hex: "#3f4f3c", r: 63, g: 79, b: 60 },
  { nameAr: "أخضر غابات", nameEn: "Forest Green", hex: "#14532d", r: 20, g: 83, b: 45 },
  { nameAr: "فيروزي داكن", nameEn: "Teal", hex: "#115e59", r: 17, g: 94, b: 89 },
  { nameAr: "عنابي داكن", nameEn: "Burgundy", hex: "#6b1d2f", r: 107, g: 29, b: 47 },
  { nameAr: "أحمر قرمزي", nameEn: "Red", hex: "#b91c1c", r: 185, g: 28, b: 28 },
  { nameAr: "وردي داكن", nameEn: "Dusty Rose", hex: "#be7b8a", r: 190, g: 123, b: 138 },
  { nameAr: "بنفسجي داكن", nameEn: "Plum", hex: "#581c87", r: 88, g: 28, b: 135 },
  { nameAr: "برتقالي داكن", nameEn: "Rust Orange", hex: "#c2410c", r: 194, g: 65, b: 12 },
  { nameAr: "خردلي", nameEn: "Mustard", hex: "#ca8a04", r: 202, g: 138, b: 4 },
];

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function findClosestFashionColor(r: number, g: number, b: number): NamedColor {
  let best = FASHION_PALETTE[0];
  let bestDist = Infinity;
  for (const c of FASHION_PALETTE) {
    // Weighted perceptual RGB distance
    const dr = r - c.r;
    const dg = g - c.g;
    const db = b - c.b;
    const dist = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11;
    if (dist < bestDist) {
      bestDist = dist;
      best = c;
    }
  }
  return best;
}

/**
 * Analyzes an uploaded File on an offscreen HTML5 Canvas, focusing on the center
 * subject region (jacket area) while ignoring pure-white studio borders, and returns
 * an auto-detected JacketColor with Arabic/English names + hex + linked imageUrl.
 */
export function detectColorFromFile(file: File, uploadedImageUrl: string): Promise<JacketColor> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          const size = 96;
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext("2d");
          if (!ctx) throw new Error("No 2D context");

          ctx.drawImage(img, 0, 0, size, size);
          // Sample central 56% of the image where the jacket sits
          const start = Math.floor(size * 0.22);
          const span = Math.floor(size * 0.56);
          const data = ctx.getImageData(start, start, span, span).data;

          // Quantize into buckets to find dominant non-background color
          const buckets = new Map<string, { count: number; r: number; g: number; b: number }>();
          let totalNonBg = 0;

          for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            const a = data[i + 3];
            if (a < 180) continue;

            // Skip near-pure white background pixels unless whole image is white
            if (r > 242 && g > 242 && b > 242) continue;

            totalNonBg++;
            const qr = Math.floor(r / 24);
            const qg = Math.floor(g / 24);
            const qb = Math.floor(b / 24);
            const key = `${qr}-${qg}-${qb}`;
            const prev = buckets.get(key);
            if (prev) {
              prev.count++;
              prev.r += r;
              prev.g += g;
              prev.b += b;
            } else {
              buckets.set(key, { count: 1, r, g, b });
            }
          }

          if (totalNonBg < 20 || buckets.size === 0) {
            // It's a white/snow jacket!
            resolve({
              nameAr: "أبيض ثلجي",
              nameEn: "Snow White",
              hex: "#f3f4f6",
              imageUrl: uploadedImageUrl,
            });
            return;
          }

          // Pick the strongest dominant bucket
          let topBucket = { count: 0, r: 0, g: 0, b: 0 };
          for (const b of buckets.values()) {
            if (b.count > topBucket.count) topBucket = b;
          }

          const avgR = topBucket.r / topBucket.count;
          const avgG = topBucket.g / topBucket.count;
          const avgB = topBucket.b / topBucket.count;

          const matched = findClosestFashionColor(avgR, avgG, avgB);
          resolve({
            nameAr: matched.nameAr,
            nameEn: matched.nameEn,
            hex: rgbToHex(avgR, avgG, avgB),
            imageUrl: uploadedImageUrl,
          });
        } catch {
          resolve({
            nameAr: "أسود فحمي",
            nameEn: "Black",
            hex: "#111827",
            imageUrl: uploadedImageUrl,
          });
        }
      };
      img.onerror = () =>
        resolve({
          nameAr: "أسود فحمي",
          nameEn: "Black",
          hex: "#111827",
          imageUrl: uploadedImageUrl,
        });
      img.src = reader.result as string;
    };
    reader.onerror = () =>
      resolve({
        nameAr: "أسود فحمي",
        nameEn: "Black",
        hex: "#111827",
        imageUrl: uploadedImageUrl,
      });
    reader.readAsDataURL(file);
  });
}
