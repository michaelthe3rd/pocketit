"use client"
import { useEffect, useState } from "react"
import { BrandName } from "@/components/brand/BrandName"

export function SplashScreen() {
  const [phase, setPhase] = useState<"idle" | "drop" | "insert" | "settle" | "open" | "done">("idle")

  useEffect(() => {
    const t0 = setTimeout(() => setPhase("drop"),    200)   // bill falls into frame
    const t1 = setTimeout(() => setPhase("insert"),  900)   // bill slides into pocket
    const t2 = setTimeout(() => setPhase("settle"),  1200)  // pocket reacts
    const t3 = setTimeout(() => setPhase("open"),    1650)  // reveal
    const t4 = setTimeout(() => setPhase("done"),    2300)
    return () => [t0, t1, t2, t3, t4].forEach(clearTimeout)
  }, [])

  if (phase === "done") return null

  const billGone = phase === "insert" || phase === "settle" || phase === "open"

  return (
    <>
      <style>{`
        @keyframes bill-fall {
          0%   { transform: translateY(-100px) rotate(2deg); opacity: 0; }
          40%  { opacity: 1; }
          100% { transform: translateY(0px) rotate(0deg); opacity: 1; }
        }
        @keyframes bill-slide-in {
          0%   { transform: translateY(0px) scaleY(1);    opacity: 1; }
          60%  { transform: translateY(34px) scaleY(0.6); opacity: 0.5; }
          100% { transform: translateY(52px) scaleY(0);   opacity: 0; }
        }
        @keyframes pocket-absorb {
          0%   { transform: scaleY(1) translateY(0); }
          30%  { transform: scaleY(1.04) translateY(-3px); }
          65%  { transform: scaleY(0.97) translateY(1px); }
          100% { transform: scaleY(1) translateY(0); }
        }
        @keyframes pocket-expand {
          0%   { transform: scale(1);   opacity: 1; }
          100% { transform: scale(5.5); opacity: 0; }
        }
        @keyframes screen-fade {
          0%   { opacity: 1; }
          100% { opacity: 0; }
        }
        @keyframes label-rise {
          0%   { opacity: 0; transform: translateY(6px); }
          100% { opacity: 1; transform: translateY(0); }
        }

        .bill-fall     { animation: bill-fall    0.65s cubic-bezier(0.22,1,0.36,1) forwards; }
        .bill-slide-in { animation: bill-slide-in 0.28s cubic-bezier(0.55,0,0.9,0.5) forwards; }
        .pocket-absorb { animation: pocket-absorb 0.42s cubic-bezier(0.34,1.56,0.64,1) forwards; }
        .pocket-expand { animation: pocket-expand 0.55s cubic-bezier(0.4,0,0.8,0) forwards; }
        .screen-fade   { animation: screen-fade   0.55s ease forwards; }
        .label-rise    { animation: label-rise    0.35s ease forwards; }
      `}</style>

      <div className={`fixed inset-0 z-[9999] bg-white flex items-center justify-center ${phase === "open" ? "screen-fade" : ""}`}>
        <div className="relative flex flex-col items-center" style={{ width: 110 }}>

          {/* ── Folded bill ── */}
          <div
            style={{ position: "absolute", top: -58, zIndex: 10, width: "100%", display: "flex", justifyContent: "center" }}
            className={
              phase === "drop"   ? "bill-fall" :
              billGone           ? "bill-slide-in" :
              "opacity-0"
            }
          >
            {/* Portrait-oriented folded bill — like cash you'd tuck into a pocket */}
            <svg width="44" height="64" viewBox="0 0 44 64" fill="none" xmlns="http://www.w3.org/2000/svg">
              {/* bill body */}
              <rect x="0.75" y="0.75" width="42.5" height="62.5" rx="4.25" fill="#f1f5e8" stroke="#c8d5a0" strokeWidth="1.5"/>
              {/* top decorative band */}
              <rect x="0.75" y="0.75" width="42.5" height="9" rx="4.25" fill="#dce8b8"/>
              <rect x="0.75" y="7" width="42.5" height="3" fill="#dce8b8"/>
              {/* bottom band */}
              <rect x="0.75" y="54.25" width="42.5" height="9" rx="4.25" fill="#dce8b8"/>
              <rect x="0.75" y="54.25" width="42.5" height="3" fill="#dce8b8"/>
              {/* center oval */}
              <ellipse cx="22" cy="32" rx="10" ry="12" fill="none" stroke="#c8d5a0" strokeWidth="1"/>
              {/* $ sign */}
              <text x="22" y="37" textAnchor="middle" fontSize="14" fontWeight="600"
                fill="#7a9a3a" fontFamily="Georgia, serif">$</text>
              {/* corner numbers */}
              <text x="5"  y="10" fontSize="6" fill="#a0b870" fontFamily="Georgia,serif" fontWeight="700">1</text>
              <text x="34" y="10" fontSize="6" fill="#a0b870" fontFamily="Georgia,serif" fontWeight="700">1</text>
              <text x="5"  y="61" fontSize="6" fill="#a0b870" fontFamily="Georgia,serif" fontWeight="700">1</text>
              <text x="34" y="61" fontSize="6" fill="#a0b870" fontFamily="Georgia,serif" fontWeight="700">1</text>
              {/* decorative lines */}
              <line x1="5"  y1="14" x2="39" y2="14" stroke="#c8d5a0" strokeWidth="0.75"/>
              <line x1="5"  y1="50" x2="39" y2="50" stroke="#c8d5a0" strokeWidth="0.75"/>
            </svg>
          </div>

          {/* ── Jeans pocket ── */}
          <div
            style={{ marginTop: 36 }}
            className={
              phase === "settle" ? "pocket-absorb" :
              phase === "open"   ? "pocket-expand"  : ""
            }
          >
            <svg width="110" height="104" viewBox="0 0 110 104" fill="none" xmlns="http://www.w3.org/2000/svg">

              {/* pocket fabric body */}
              <path d="M8 20 L8 88 Q8 98 18 98 L92 98 Q102 98 102 88 L102 20 Z"
                fill="#3d5a8a"/>

              {/* denim texture overlay */}
              <path d="M8 20 L8 88 Q8 98 18 98 L92 98 Q102 98 102 88 L102 20 Z"
                fill="url(#denim)" opacity="0.15"/>

              {/* pocket top opening — the curved edge */}
              <path d="M8 20 Q8 6 22 4 L88 4 Q102 6 102 20"
                fill="#4a6fa5" />

              {/* opening curve highlight */}
              <path d="M8 20 Q8 6 22 4 L88 4 Q102 6 102 20"
                fill="none" stroke="#5580bb" strokeWidth="1.5"/>

              {/* inner pocket shadow at opening */}
              <path d="M14 20 Q14 10 24 9 L86 9 Q96 10 96 20 L96 28 Q96 34 86 34 L24 34 Q14 34 14 28 Z"
                fill="#2d4a7a" opacity="0.6"/>

              {/* the dark slot where money goes */}
              <path d="M18 20 Q18 12 26 11 L84 11 Q92 12 92 20 L92 26 Q92 30 84 30 L26 30 Q18 30 18 26 Z"
                fill="#1a2d4a"
                style={{
                  transformOrigin: "55px 11px",
                  transform: billGone ? "scaleY(1.4)" : "scaleY(1)",
                  transition: "transform 0.15s ease-in",
                }}
              />

              {/* stitching around pocket edge */}
              <path d="M12 22 L12 86 Q12 94 20 94 L90 94 Q98 94 98 86 L98 22"
                fill="none" stroke="#5580bb" strokeWidth="1" strokeDasharray="4 3" opacity="0.7"/>

              {/* bottom stitching */}
              <path d="M20 94 L90 94 Q98 94 98 86 L98 80"
                fill="none" stroke="#5580bb" strokeWidth="1" strokeDasharray="4 3" opacity="0.7"/>

              {/* rivets at pocket corners */}
              <circle cx="14" cy="22" r="3.5" fill="#c8950a"/>
              <circle cx="14" cy="22" r="1.8" fill="#f0b020"/>
              <circle cx="96" cy="22" r="3.5" fill="#c8950a"/>
              <circle cx="96" cy="22" r="1.8" fill="#f0b020"/>

              {/* subtle fabric folds */}
              <line x1="35" y1="35" x2="32" y2="94" stroke="#2d4a7a" strokeWidth="1" opacity="0.4"/>
              <line x1="75" y1="35" x2="78" y2="94" stroke="#2d4a7a" strokeWidth="1" opacity="0.4"/>

              <defs>
                <pattern id="denim" width="4" height="4" patternUnits="userSpaceOnUse">
                  <path d="M0 2 L4 2" stroke="white" strokeWidth="0.5" opacity="0.3"/>
                  <path d="M2 0 L2 4" stroke="white" strokeWidth="0.5" opacity="0.3"/>
                </pattern>
              </defs>
            </svg>
          </div>

          {/* ── Wordmark ── */}
          <div
            className={phase === "settle" || phase === "open" ? "label-rise" : "opacity-0"}
            style={{
              marginTop: 14,
              fontSize: 17,
            }}
          >
            <BrandName />
          </div>

        </div>
      </div>
    </>
  )
}
