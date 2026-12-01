import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "ملبوسات بركات | Barakat Wholesale Winter Jackets";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 84px",
          background: "linear-gradient(135deg, #0a0a0a 0%, #171717 55%, #0a0a0a 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        {/* Top editorial bar */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderBottom: "1px solid rgba(255,255,255,0.16)",
            paddingBottom: "28px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
            <div
              style={{
                width: "58px",
                height: "58px",
                borderRadius: "14px",
                background: "#ffffff",
                color: "#0a0a0a",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "34px",
                fontWeight: 900,
              }}
            >
              B
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "28px", fontWeight: 900, letterSpacing: "0.18em" }}>
                BARAKAT
              </span>
              <span style={{ fontSize: "14px", color: "rgba(255,255,255,0.65)", letterSpacing: "0.24em" }}>
                WHOLESALE OUTERWEAR
              </span>
            </div>
          </div>

          <div
            style={{
              padding: "10px 24px",
              borderRadius: "999px",
              border: "1px solid rgba(255,255,255,0.28)",
              fontSize: "16px",
              fontWeight: 700,
              letterSpacing: "0.15em",
            }}
          >
            WINTER 2026 COLLECTION
          </div>
        </div>

        {/* Center headline */}
        <div style={{ display: "flex", flexDirection: "column", gap: "18px", marginTop: "20px" }}>
          <div style={{ fontSize: "64px", fontWeight: 900, lineHeight: 1.1, letterSpacing: "-0.02em" }}>
            BARAKAT WHOLESALE
          </div>
          <div style={{ fontSize: "30px", color: "rgba(255,255,255,0.82)", fontWeight: 600 }}>
            Luxury Winter Jackets • 16-Piece Assorted Series
          </div>
          <div style={{ fontSize: "22px", color: "rgba(255,255,255,0.55)" }}>
            Kids • Youth • Teen Winter Collections | Direct Factory Prices & Worldwide Shipping
          </div>
        </div>

        {/* Bottom specs */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid rgba(255,255,255,0.16)",
            paddingTop: "26px",
            fontSize: "18px",
            color: "rgba(255,255,255,0.75)",
          }}
        >
          <span>16 PCS / SERIES</span>
          <span>•</span>
          <span>FULL NUMERIC SIZES (3-6 / 7-10 / 11-14)</span>
          <span>•</span>
          <span>DIRECT WHATSAPP ORDERS</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
