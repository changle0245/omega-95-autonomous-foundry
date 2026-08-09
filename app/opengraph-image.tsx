import { ImageResponse } from "next/og";

export const alt = "OMEGA 9.5 Autonomous Software Foundry";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, color: "#f3f7f5", background: "radial-gradient(circle at 80% 10%, #15473e 0, #080b10 47%), #080b10", fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18, color: "#70f6cf", fontSize: 28, letterSpacing: 5 }}>Ω / AUTONOMOUS SOFTWARE FOUNDRY</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}><div style={{ fontSize: 100, fontWeight: 700, letterSpacing: -6 }}>OMEGA 9.5</div><div style={{ fontSize: 34, color: "#a9b3b0" }}>Build · Break · Recover · Verify</div></div>
      <div style={{ display: "flex", gap: 28, fontSize: 22, color: "#a9b3b0" }}><span>8 specialist agents</span><span>tamper-evident events</span><span>durable workflows</span><span>synthetic lab</span></div>
    </div>,
    size,
  );
}
