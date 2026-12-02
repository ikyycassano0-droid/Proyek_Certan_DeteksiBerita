"use client";

import { useState, useRef, useEffect } from "react";
import { 
  Search, 
  RefreshCw, 
  ExternalLink,
  Newspaper,
  Sun,
  Moon,
  Trash2,
  HelpCircle,
  Cpu,
  ArrowRight,
  TrendingUp,
  AlertCircle,
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  Globe,
  RotateCw,
  RotateCcw,
  User,
  Image as ImageIcon
} from "lucide-react";

interface RealArticle {
  title: string;
  source: string;
  url: string;
  imageUrl?: string;
}

interface TrustedSource {
  name: string;
  badge?: string;
  url: string;
  description?: string;
}

interface PredictionResult {
  is_hoax: boolean;
  label: string;
  confidence: number;
  explanation: string;
  trusted_sources?: TrustedSource[];
  trusted_portals?: TrustedSource[];
  real_articles?: RealArticle[];
}

interface PipelineStepData {
  step: string;
  phase: string;
  title: string;
  description: string;
  flowTag: string;
  backLabel: string;
  backNote: string;
  visualType: "regex" | "tokens" | "inference" | "media";
}

const PIPELINE_STEPS: PipelineStepData[] = [
  {
    step: "01",
    phase: "PREPROCESSING",
    title: "Pembersihan Teks",
    description:
      "Algoritma regex membuang derau URL, mention, dan atribut promosi copas secara otomatis.",
    flowTag: "Raw Text → Clean String",
    backLabel: "SIMULASI PIPELINE 01",
    backNote:
      "Normalisasi huruf kecil, pembersihan tautan spam, simbol berlebih, dan spasi ganda.",
    visualType: "regex",
  },
  {
    step: "02",
    phase: "TOKENISASI",
    title: "Tokenizer IndoBERT",
    description:
      "Teks dipetakan menjadi representasi tensor numerik 128 token standar WordPiece.",
    flowTag: "String → Tensor [1, 128]",
    backLabel: "SIMULASI PIPELINE 02",
    backNote:
      "Pemecahan sub-kata berbasis kosakata 30.522 token Indonesia + Attention Mask.",
    visualType: "tokens",
  },
  {
    step: "03",
    phase: "INFERENSI",
    title: "12-Layer Transformer",
    description:
      "Mekanisme self-attention membaca konteks dua arah guna menghitung probabilitas biner.",
    flowTag: "124M Params • Softmax",
    backLabel: "SIMULASI PIPELINE 03",
    backNote:
      "12 Encoder Layer × 12 Attention Heads mendeteksi pola provokasi vs gaya jurnalistik.",
    visualType: "inference",
  },
  {
    step: "04",
    phase: "VERIFIKASI",
    title: "Tautan Media Dewan Pers",
    description:
      "Sistem mengekstrak entitas kata kunci untuk dihubungkan langsung ke portal media resmi.",
    flowTag: "CNN • Kompas • Tempo",
    backLabel: "SIMULASI PIPELINE 04",
    backNote:
      "Ekstraksi entitas utama otomatis untuk verifikasi silang arsip berita terakreditasi.",
    visualType: "media",
  },
];

function InteractivePipelineCard({
  item,
  isDark,
  isFlipped,
  position,
  onToggleFlip,
  onPositionChange,
}: {
  item: PipelineStepData;
  isDark: boolean;
  isFlipped: boolean;
  position: { x: number; y: number };
  onToggleFlip: () => void;
  onPositionChange: (pos: { x: number; y: number }) => void;
}) {
  const [isDragging, setIsDragging] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [glare, setGlare] = useState({ x: 50, y: 50 });

  const dragRef = useRef<{
    pointerX: number;
    pointerY: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      startX: position.x,
      startY: position.y,
      moved: false,
    };
    setIsDragging(true);
    setTilt({ rx: 0, ry: 0 });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current) {
      const dx = e.clientX - dragRef.current.pointerX;
      const dy = e.clientY - dragRef.current.pointerY;

      if (Math.hypot(dx, dy) > 6) {
        dragRef.current.moved = true;
      }

      if (dragRef.current.moved) {
        onPositionChange({
          x: dragRef.current.startX + dx,
          y: dragRef.current.startY + dy,
        });
      }
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const px = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1);
    const py = Math.min(Math.max((e.clientY - rect.top) / rect.height, 0), 1);

    setTilt({
      rx: (0.5 - py) * 14,
      ry: (px - 0.5) * 14,
    });
    setGlare({
      x: px * 100,
      y: py * 100,
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const wasMoved = dragRef.current?.moved ?? false;
    dragRef.current = null;
    setIsDragging(false);

    if (!wasMoved) {
      onToggleFlip();
    }
  };

  const handlePointerCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragRef.current = null;
    setIsDragging(false);
  };

  const hasMovedFromOrigin = position.x !== 0 || position.y !== 0;

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`${item.title} - klik untuk membalik kartu, tahan dan geser untuk memindahkan`}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onToggleFlip();
        }
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onPointerEnter={() => setIsHovered(true)}
      onPointerLeave={() => {
        setIsHovered(false);
        if (!isDragging) setTilt({ rx: 0, ry: 0 });
      }}
      style={{
        perspective: "1100px",
        transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
        transition: isDragging
          ? "none"
          : "transform 0.5s cubic-bezier(0.22, 1, 0.36, 1)",
        touchAction: "none",
      }}
      className={`relative h-[285px] select-none outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 rounded-xl ${
        isDragging
          ? "z-40 cursor-grabbing"
          : isHovered || hasMovedFromOrigin
          ? "z-30 cursor-grab"
          : "z-10 cursor-grab"
      }`}
    >
      <div
        style={{
          transformStyle: "preserve-3d",
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(${
            isDragging ? 1.04 : isHovered ? 1.015 : 1
          })`,
          transition: isDragging
            ? "transform 0.12s ease-out"
            : "transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)",
        }}
        className="w-full h-full relative"
      >
        <div
          style={{
            transformStyle: "preserve-3d",
            transform: `rotateY(${isFlipped ? 180 : 0}deg)`,
            transition: "transform 0.65s cubic-bezier(0.22, 1, 0.36, 1)",
          }}
          className="w-full h-full relative"
        >
          {/* SISI DEPAN KARTU */}
          <div
            style={{
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
              transform: "rotateY(0deg)",
            }}
            className={`absolute inset-0 rounded-xl border p-5 flex flex-col justify-between overflow-hidden transition-colors ${
              isDark
                ? `bg-zinc-900/90 ${
                    isDragging || isHovered
                      ? "border-zinc-500 shadow-[0_18px_40px_rgba(0,0,0,0.65)]"
                      : "border-zinc-800"
                  }`
                : `bg-white ${
                    isDragging || isHovered
                      ? "border-zinc-400 shadow-xl"
                      : "border-zinc-200 shadow-sm"
                  }`
            }`}
          >
            <div
              className="pointer-events-none absolute inset-0 transition-opacity duration-300"
              style={{
                opacity: isHovered && !isDragging ? 1 : 0,
                background: isDark
                  ? `radial-gradient(circle at ${glare.x}% ${glare.y}%, rgba(255,255,255,0.08), transparent 60%)`
                  : `radial-gradient(circle at ${glare.x}% ${glare.y}%, rgba(0,0,0,0.045), transparent 60%)`,
              }}
            />

            <div
              className={`absolute top-0 left-5 right-5 h-[1px] bg-gradient-to-r from-transparent ${
                isDark ? "via-zinc-500/60" : "via-zinc-400/70"
              } to-transparent`}
            />

            <div className="relative z-10 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-[10px] font-mono font-bold tracking-wider px-2 py-0.5 rounded border ${
                    isDark
                      ? "bg-zinc-950/80 border-zinc-800 text-zinc-400"
                      : "bg-zinc-100 border-zinc-200 text-zinc-600"
                  }`}
                >
                  {item.step} / {item.phase}
                </span>
              </div>

              <h4 className="text-sm font-bold tracking-tight pt-1">
                {item.title}
              </h4>

              <p
                className={`text-xs leading-relaxed ${
                  isDark ? "text-zinc-400" : "text-zinc-600"
                }`}
              >
                {item.description}
              </p>
            </div>

            <div
              className={`relative z-10 pt-3 border-t border-dashed flex items-center justify-between text-[10px] font-mono ${
                isDark
                  ? "border-zinc-800 text-zinc-500"
                  : "border-zinc-200 text-zinc-500"
              }`}
            >
              <span className="truncate pr-2">{item.flowTag}</span>
              <span
                className={`shrink-0 flex items-center gap-1 font-semibold ${
                  isDark ? "text-zinc-300" : "text-zinc-800"
                }`}
              >
                Balik
                <RotateCw className="w-2.5 h-2.5" />
              </span>
            </div>
          </div>

          {/* SISI BELAKANG KARTU */}
          <div
            style={{
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
              transform: "rotateY(180deg)",
            }}
            className={`absolute inset-0 rounded-xl border p-5 flex flex-col justify-between overflow-hidden ${
              isDark
                ? "bg-zinc-950 border-zinc-600 shadow-[0_18px_40px_rgba(0,0,0,0.75)]"
                : "bg-zinc-50 border-zinc-400 shadow-lg"
            }`}
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span
                  className={`text-[9px] font-mono font-bold uppercase tracking-widest px-2 py-0.5 rounded border ${
                    isDark
                      ? "bg-zinc-900 border-zinc-700 text-zinc-300"
                      : "bg-white border-zinc-300 text-zinc-700"
                  }`}
                >
                  {item.backLabel}
                </span>
                <RotateCw className="w-3.5 h-3.5 opacity-60" />
              </div>

              <div
                className={`rounded-lg border p-2.5 font-mono text-[10px] space-y-1.5 ${
                  isDark
                    ? "bg-zinc-900/80 border-zinc-800 text-zinc-300"
                    : "bg-white border-zinc-200 text-zinc-700"
                }`}
              >
                {item.visualType === "regex" && (
                  <>
                    <div className="opacity-55 line-through truncate">
                      &quot;CEK!! https://bit.ly/x @info&quot;
                    </div>
                    <div className="flex items-center gap-1 font-semibold">
                      <span className="opacity-60">→</span>
                      <span className="truncate">&quot;cek info&quot;</span>
                    </div>
                  </>
                )}

                {item.visualType === "tokens" && (
                  <>
                    <div className="flex flex-wrap gap-1">
                      <span
                        className={`px-1.5 py-0.5 rounded border ${
                          isDark ? "border-zinc-700" : "border-zinc-300"
                        }`}
                      >
                        [CLS]:2
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded border ${
                          isDark ? "border-zinc-700" : "border-zinc-300"
                        }`}
                      >
                        cek:3109
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded border ${
                          isDark ? "border-zinc-700" : "border-zinc-300"
                        }`}
                      >
                        [SEP]:3
                      </span>
                    </div>
                    <div className="text-[9px] opacity-60">
                      Mask: [1, 1, 1, 0, ... 128]
                    </div>
                  </>
                )}

                {item.visualType === "inference" && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[9px]">
                      <span>FAKTA (0)</span>
                      <span>89.4%</span>
                    </div>
                    <div
                      className={`w-full h-1.5 rounded-full overflow-hidden ${
                        isDark ? "bg-zinc-800" : "bg-zinc-200"
                      }`}
                    >
                      <div
                        className={`h-full rounded-full ${
                          isDark ? "bg-zinc-100" : "bg-zinc-900"
                        }`}
                        style={{ width: "89%" }}
                      />
                    </div>
                    <div className="flex justify-between text-[9px] opacity-60">
                      <span>HOAKS (1)</span>
                      <span>10.6%</span>
                    </div>
                  </div>
                )}

                {item.visualType === "media" && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span>• CNN Indonesia</span>
                      <span className="opacity-60">TERVERIFIKASI</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>• Kompas.com</span>
                      <span className="opacity-60">TERVERIFIKASI</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>• Tempo.co</span>
                      <span className="opacity-60">TERVERIFIKASI</span>
                    </div>
                  </div>
                )}
              </div>

              <p
                className={`text-[11px] leading-relaxed ${
                  isDark ? "text-zinc-400" : "text-zinc-600"
                }`}
              >
                {item.backNote}
              </p>
            </div>

            <div
              className={`pt-2.5 border-t border-dashed flex items-center justify-between text-[10px] font-mono ${
                isDark
                  ? "border-zinc-800 text-zinc-500"
                  : "border-zinc-200 text-zinc-500"
              }`}
            >
              <span>Tahap {item.step}</span>
              <span
                className={`font-semibold ${
                  isDark ? "text-zinc-300" : "text-zinc-800"
                }`}
              >
                ← Kembali
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ========================================================= */
/* ANIMASI RUSA DI HUTAN JALAN SANTAI & IKUTI KURSOR         */
/* ========================================================= */
function ForestDeerScene({ isDark }: { isDark: boolean }) {
  const containerRef = useRef<HTMLDivElement>(null);

  const [deerState, setDeerState] = useState({
    x: 24,
    facing: 1,
    legAngle: 0,
    bobY: 0,
    headTilt: 0,
    isWalking: true,
  });

  const [cursorInfo, setCursorInfo] = useState({
    active: false,
    x: 50,
    y: 50,
  });

  const animRef = useRef({
    x: 24,
    facing: 1,
    autoDir: 1,
    phase: 0,
    cursorActive: false,
    targetX: 70,
  });

  useEffect(() => {
    let rafId: number;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const s = animRef.current;
      let walking = false;

      if (s.cursorActive) {
        const diff = s.targetX - s.x;
        if (Math.abs(diff) > 1.2) {
          walking = true;
          const speed = Math.min(18, Math.max(7, Math.abs(diff) * 0.65));
          const step = Math.sign(diff) * speed * dt;
          s.x = Math.min(93, Math.max(7, s.x + step));
          s.facing = diff >= 0 ? 1 : -1;
          s.phase += dt * (speed * 0.55);
        } else {
          walking = false;
          s.phase += dt * 1.4;
        }
      } else {
        walking = true;
        const cruiseSpeed = 4.6;
        s.x += s.autoDir * cruiseSpeed * dt;
        if (s.x >= 90) {
          s.x = 90;
          s.autoDir = -1;
        } else if (s.x <= 10) {
          s.x = 10;
          s.autoDir = 1;
        }
        s.facing = s.autoDir;
        s.phase += dt * 4.2;
      }

      const legAngle = walking ? Math.sin(s.phase) * 19 : 0;
      const bobY = walking ? Math.abs(Math.sin(s.phase)) * 1.8 : 0;
      const headTilt = walking
        ? Math.sin(s.phase * 2) * 2.2
        : Math.sin(s.phase) * 3.5;

      setDeerState({
        x: s.x,
        facing: s.facing,
        legAngle,
        bobY,
        headTilt,
        isWalking: walking,
      });

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const updatePointerTarget = (clientX: number, clientY: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const px = Math.min(
      Math.max(((clientX - rect.left) / rect.width) * 100, 6),
      94
    );
    const py = Math.min(
      Math.max(((clientY - rect.top) / rect.height) * 100, 12),
      88
    );
    animRef.current.cursorActive = true;
    animRef.current.targetX = px;
    setCursorInfo({ active: true, x: px, y: py });
  };

  const parallaxOffset = cursorInfo.active ? (cursorInfo.x - 50) * 0.18 : 0;

  const farTrees = [60, 160, 270, 390, 510, 630, 740, 860, 970, 1090, 1170];
  const nearTrees = [105, 225, 345, 470, 600, 710, 835, 950, 1065, 1150];

  return (
    <div
      ref={containerRef}
      onPointerEnter={(e) => updatePointerTarget(e.clientX, e.clientY)}
      onPointerMove={(e) => updatePointerTarget(e.clientX, e.clientY)}
      onPointerDown={(e) => updatePointerTarget(e.clientX, e.clientY)}
      onPointerLeave={() => {
        animRef.current.cursorActive = false;
        setCursorInfo((prev) => ({ ...prev, active: false }));
      }}
      className={`relative w-full h-32 sm:h-36 overflow-hidden border-b select-none cursor-crosshair ${
        isDark
          ? "bg-gradient-to-b from-zinc-950 via-zinc-900/90 to-zinc-950 border-zinc-800/80"
          : "bg-gradient-to-b from-zinc-100 via-zinc-50 to-zinc-200/70 border-zinc-200"
      }`}
    >
      <svg
        viewBox="0 0 1200 140"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-0 w-full h-full pointer-events-none"
      >
        <circle
          cx={1040 - parallaxOffset * 0.4}
          cy={32}
          r={16}
          className={isDark ? "fill-zinc-200/20" : "fill-zinc-400/25"}
        />
        <circle
          cx={1040 - parallaxOffset * 0.4}
          cy={32}
          r={10}
          className={isDark ? "fill-zinc-100/65" : "fill-zinc-500/40"}
        />

        <path
          d={`M-40 140 Q 220 82 480 112 T 960 95 T 1260 118 L 1260 140 Z`}
          transform={`translate(${-parallaxOffset * 0.25}, 0)`}
          className={isDark ? "fill-zinc-900" : "fill-zinc-200/80"}
        />

        <g
          transform={`translate(${-parallaxOffset * 0.45}, 0)`}
          className={isDark ? "fill-zinc-800/75" : "fill-zinc-300/80"}
        >
          {farTrees.map((tx, i) => {
            const h = 44 + (i % 3) * 14;
            return (
              <g key={`far-${tx}`} transform={`translate(${tx}, ${126 - h})`}>
                <polygon points={`0,0 -15,${h * 0.65} 15,${h * 0.65}`} />
                <polygon
                  points={`0,${h * 0.25} -19,${h} 19,${h}`}
                />
              </g>
            );
          })}
        </g>

        <path
          d={`M-40 140 Q 300 105 640 120 T 1260 112 L 1260 140 Z`}
          transform={`translate(${-parallaxOffset * 0.6}, 0)`}
          className={isDark ? "fill-zinc-900/95" : "fill-zinc-200"}
        />

        <g
          transform={`translate(${-parallaxOffset * 0.85}, 0)`}
          className={isDark ? "fill-zinc-800" : "fill-zinc-400/55"}
        >
          {nearTrees.map((tx, i) => {
            const h = 54 + (i % 2) * 16;
            return (
              <g key={`near-${tx}`} transform={`translate(${tx}, ${130 - h})`}>
                <rect x="-2" y={h - 6} width="4" height="12" />
                <polygon points={`0,0 -14,${h * 0.5} 14,${h * 0.5}`} />
                <polygon
                  points={`0,${h * 0.25} -20,${h * 0.88} 20,${h * 0.88}`}
                />
              </g>
            );
          })}
        </g>

        <rect
          x="0"
          y="124"
          width="1200"
          height="18"
          className={isDark ? "fill-zinc-950" : "fill-zinc-300/90"}
        />

        <g className={isDark ? "fill-zinc-200/45" : "fill-zinc-600/25"}>
          <circle cx="190" cy="76" r="1.4" />
          <circle cx="420" cy="54" r="1.2" />
          <circle cx="675" cy="70" r="1.5" />
          <circle cx="885" cy="60" r="1.2" />
          <circle cx="1095" cy="82" r="1.4" />
        </g>
      </svg>

      {cursorInfo.active && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 transition-opacity duration-200"
          style={{
            left: `${cursorInfo.x}%`,
            top: `${cursorInfo.y}%`,
          }}
        >
          <div
            className={`w-8 h-8 rounded-full blur-md ${
              isDark ? "bg-zinc-100/25" : "bg-zinc-800/15"
            }`}
          />
          <div
            className={`w-2 h-2 rounded-full absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 ${
              isDark ? "bg-zinc-100/80" : "bg-zinc-800/70"
            }`}
          />
        </div>
      )}

      <div
        className="pointer-events-none absolute bottom-[12px] -translate-x-1/2"
        style={{
          left: `${deerState.x}%`,
        }}
      >
        <svg
          viewBox="0 0 80 70"
          className="w-16 h-14 overflow-visible"
          style={{
            transform: `scaleX(${deerState.facing}) translateY(${-deerState.bobY}px)`,
          }}
        >
          <ellipse
            cx="36"
            cy="64"
            rx="16"
            ry="2.5"
            className={isDark ? "fill-black/60" : "fill-zinc-900/15"}
          />

          <g
            className={isDark ? "fill-zinc-200 stroke-zinc-200" : "fill-zinc-800 stroke-zinc-800"}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <g transform={`rotate(${deerState.legAngle * 0.9}, 24, 41)`}>
              <path d="M24 41 L21 53 L20 63" strokeWidth="2.4" fill="none" opacity="0.72" />
            </g>

            <g transform={`rotate(${-deerState.legAngle * 0.9}, 48, 41)`}>
              <path d="M48 41 L49 53 L50 63" strokeWidth="2.3" fill="none" opacity="0.72" />
            </g>

            <path d="M20 33 Q15 30 16 35 Z" strokeWidth="1" />

            <path
              d="M20 35 C20 30, 29 30, 38 31 C45 31.5, 51 31, 52 36 C52 41, 46 43, 35 42.5 C25 42.5, 20 40, 20 35 Z"
              strokeWidth="1"
            />

            <g transform={`rotate(${-deerState.legAngle}, 26, 41)`}>
              <path d="M26 41 L24 53 L24 63" strokeWidth="2.6" fill="none" />
            </g>

            <g transform={`rotate(${deerState.legAngle}, 46, 41)`}>
              <path d="M46 41 L46 53 L47 63" strokeWidth="2.5" fill="none" />
            </g>

            <g transform={`rotate(${deerState.headTilt}, 49, 34)`}>
              <path d="M46 35 L54 20 L59 22 L51 37 Z" strokeWidth="1" />
              <path
                d="M53 20 C54 17, 59 17, 63 19 L68 21.5 C68.5 22.5, 67 24, 63 23.5 L57 23 Z"
                strokeWidth="1"
              />
              <path d="M55 18 L52 13 L57 16 Z" strokeWidth="0.8" />
              <path
                d="M57 17 C57 12, 54 8, 52 5 M56 12 L60 9 M57 15 C60 11, 63 8, 64 5 M61 11 L65 11"
                strokeWidth="1.5"
                fill="none"
              />
            </g>
          </g>
        </svg>
      </div>
    </div>
  );
}

// Fungsi pembantu penentu foto sampul berita jurnalistik
function getArticleCover(art: RealArticle, index: number): string {
  if (art.imageUrl && art.imageUrl.trim().length > 0) {
    return art.imageUrl;
  }
  // Sampul editorial jurnalistik presisi tinggi & elegan (Unsplash curated)
  const defaultCovers = [
    "https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=700&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=700&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1495020689067-958852a7765e?w=700&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1526470608268-f674ce90ebd4?w=700&auto=format&fit=crop&q=80",
  ];
  return defaultCovers[index % defaultCovers.length];
}

export default function Home() {
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const [isDark, setIsDark] = useState(true);

  const [flippedCards, setFlippedCards] = useState<boolean[]>([
    false,
    false,
    false,
    false,
  ]);
  const [cardPositions, setCardPositions] = useState<{ x: number; y: number }[]>([
    { x: 0, y: 0 },
    { x: 0, y: 0 },
    { x: 0, y: 0 },
    { x: 0, y: 0 },
  ]);

  const hasMovedCards = cardPositions.some((pos) => pos.x !== 0 || pos.y !== 0);
  const allCardsFlipped = flippedCards.every(Boolean);

  const handleToggleCardFlip = (index: number) => {
    setFlippedCards((prev) =>
      prev.map((val, idx) => (idx === index ? !val : val))
    );
  };

  const handleCardPositionChange = (
    index: number,
    pos: { x: number; y: number }
  ) => {
    setCardPositions((prev) =>
      prev.map((val, idx) => (idx === index ? pos : val))
    );
  };

  const handleFlipAllCards = () => {
    const target = !allCardsFlipped;
    setFlippedCards([target, target, target, target]);
  };

  const handleResetCardPositions = () => {
    setCardPositions([
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: 0 },
    ]);
  };

  const trendingNews = [
    {
      title: "Jalan Kenegarawanan Gibran",
      tag: "OPINI RESMI",
      snippet: "Peneliti hukum dan analis politik mencermati langkah kenegarawanan yang ditunjukkan dalam dinamika politik nasional pasca-pemilu."
    },
    {
      title: "Bareskrim Ungkap 58 WNI Korban TPPO di Rusia",
      tag: "HUKUM",
      snippet: "Bareskrim Polri mengungkap total ada 58 warga negara Indonesia menjadi korban tindak pidana perdagangan orang dengan modus perekrutan tentara bayaran."
    },
    {
      title: "Bansos Tunai Rp 5 Juta via Tautan Telegram",
      tag: "BANSOS",
      snippet: "Kementerian Sosial membagikan bantuan tunai Rp 5.000.000 untuk pemilik KTP aktif hari ini, segera daftar lewat tautan telegram sebelum kuota habis!"
    },
    {
      title: "Bank Indonesia Pertahankan Suku Bunga Acuan BI-Rate",
      tag: "MONETER",
      snippet: "Bank Indonesia memutuskan untuk mempertahankan suku bunga acuan BI-Rate pada level enam persen guna menjaga stabilitas nilai tukar rupiah dan mengendalikan inflasi."
    }
  ];

  const handleVerify = async () => {
    const combinedLength = (title.trim() + " " + text.trim()).trim().length;

    if (combinedLength < 5) {
      setError("Masukkan minimal Judul Berita atau Isi Berita yang ingin diverifikasi.");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    const payload = JSON.stringify({
      title: title.trim(),
      text: text.trim() ? text.trim() : title.trim(),
    });

    try {
      // Gunakan endpoint internal Next.js (/api/predict) yang selalu aktif di Vercel maupun lokal
      let response = await fetch("/api/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
      });

      // Fallback otomatis ke localhost:8000 jika sedang diuji di laptop tanpa route internal
      if (!response.ok && typeof window !== "undefined" && window.location.hostname === "localhost") {
        response = await fetch("http://localhost:8000/api/predict", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
        });
      }

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.detail || "Gagal memproses data pada server AI.");
      }

      const data = await response.json();
      setResult(data);
    } catch (err: any) {
      setError(err.message || "Gagal terhubung ke server AI verifikasi berita.");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setTitle("");
    setText("");
    setResult(null);
    setError(null);
  };

  const portalLinks = result?.trusted_sources || result?.trusted_portals || [];

  return (
    <div className={`min-h-screen transition-colors duration-300 font-sans antialiased selection:bg-zinc-800 selection:text-white ${
      isDark ? "bg-zinc-950 text-zinc-100" : "bg-[#fcfcfc] text-zinc-900"
    }`}>

      {/* HEADER ELEGAN & MINIMALIS */}
      <nav className={`w-full border-b sticky top-0 z-50 backdrop-blur-md transition-colors duration-300 ${
        isDark ? "bg-zinc-950/85 border-zinc-800/80" : "bg-white/85 border-zinc-200/90 shadow-[0_1px_3px_rgba(0,0,0,0.03)]"
      }`}>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-18 flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className={`w-9 h-9 rounded-md border flex items-center justify-center font-serif font-black text-sm tracking-tight transition-all ${
              isDark 
                ? "bg-zinc-900 border-zinc-700 text-zinc-100 shadow-inner" 
                : "bg-zinc-950 border-zinc-950 text-white"
            }`}>
              CF
            </div>
            <div className="flex flex-col">
              <span className="font-serif font-bold text-base tracking-tight leading-none">
                CekFakta Berita
              </span>
              <span className={`text-[10px] uppercase font-mono tracking-wider mt-1 flex items-center gap-1.5 ${
                isDark ? "text-zinc-500" : "text-zinc-500"
              }`}>
                <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-pulse" />
                IndoBERT Neural Engine
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className={`hidden sm:flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-mono border ${
              isDark ? "bg-zinc-900/60 border-zinc-800 text-zinc-400" : "bg-zinc-100 border-zinc-200 text-zinc-600"
            }`}>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>Model Siap</span>
            </div>

            <button
              onClick={() => setIsDark(!isDark)}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-mono font-medium border transition-all cursor-pointer ${
                isDark 
                  ? "bg-zinc-900 border-zinc-800 text-zinc-300 hover:bg-zinc-800 hover:border-zinc-700" 
                  : "bg-white border-zinc-300 text-zinc-800 hover:bg-zinc-100 shadow-sm"
              }`}
            >
              {isDark ? (
                <>
                  <Sun className="w-3.5 h-3.5" />
                  <span>Terang</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5" />
                  <span>Malam</span>
                </>
              )}
            </button>
          </div>
        </div>
      </nav>

      {/* HERO SECTION */}
      <header className="max-w-3xl mx-auto px-4 pt-14 pb-8 text-center space-y-4">
        <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-mono uppercase tracking-widest border ${
          isDark ? "bg-zinc-900 border-zinc-800 text-zinc-400" : "bg-zinc-100 border-zinc-300 text-zinc-700"
        }`}>
          <span>Platform Riset Verifikasi Informasi</span>
        </div>

        <h1 className="text-3xl sm:text-4xl md:text-5xl font-black font-serif tracking-tight leading-[1.15]">
          Verifikasi Otomatis Keabsahan Berita
        </h1>

        <p className={`text-sm sm:text-base leading-relaxed max-w-xl mx-auto ${
          isDark ? "text-zinc-400" : "text-zinc-600"
        }`}>
          Analisis linguistik berbasis model transfer learning IndoBERT, disinkronisasikan langsung dengan basis rujukan media terverifikasi Dewan Pers:
          <span className="font-semibold text-current underline decoration-zinc-400 underline-offset-4 ml-1">
            CNN Indonesia, Kompas, dan Tempo
          </span>.
        </p>
      </header>

      {/* SECTION 1: SERING DITANYAKAN */}
      <section className="max-w-4xl mx-auto px-4 mb-6 w-full">
        <div className="flex items-center gap-2 mb-3">
          <TrendingUp className={`w-4 h-4 ${isDark ? "text-zinc-400" : "text-zinc-600"}`} />
          <h2 className="text-xs font-mono uppercase tracking-widest font-semibold">
            Kasus yang Sering Diverifikasi:
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {trendingNews.map((item, idx) => (
            <button
              key={idx}
              onClick={() => {
                setTitle(item.title);
                setText(item.snippet);
                setResult(null);
                setError(null);
              }}
              className={`p-3.5 rounded-lg border text-left transition-all group flex items-start justify-between cursor-pointer ${
                isDark 
                  ? "bg-zinc-900/40 border-zinc-800 hover:border-zinc-500 hover:bg-zinc-900" 
                  : "bg-white border-zinc-200 hover:border-zinc-400 hover:bg-zinc-50 shadow-sm"
              }`}
            >
              <div className="space-y-1.5 pr-3">
                <span className={`text-[9px] font-mono uppercase px-1.5 py-0.5 rounded border ${
                  isDark ? "bg-zinc-800 border-zinc-700 text-zinc-400" : "bg-zinc-100 border-zinc-200 text-zinc-600"
                }`}>
                  {item.tag}
                </span>
                <p className="text-xs font-medium line-clamp-1 leading-snug group-hover:underline">
                  {item.title}
                </p>
              </div>
              <ArrowRight className={`w-3.5 h-3.5 shrink-0 mt-1.5 opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 transition ${
                isDark ? "text-zinc-400" : "text-zinc-600"
              }`} />
            </button>
          ))}
        </div>
      </section>

      {/* SECTION 2: AREA INPUT & ANALISIS */}
      <section className="max-w-4xl mx-auto px-4 mb-16 w-full">
        <div className={`rounded-2xl border p-5 sm:p-7 md:p-8 transition-all ${
          isDark ? "bg-zinc-900/60 border-zinc-800 shadow-2xl" : "bg-white border-zinc-200 shadow-[0_4px_20px_rgba(0,0,0,0.05)]"
        }`}>
          <div className="space-y-4 mb-5">
            <div>
              <div className="flex justify-between items-center text-xs font-mono mb-1.5">
                <span className={isDark ? "text-zinc-400" : "text-zinc-600"}>
                  1. JUDUL BERITA (BISA DIISI JUDUL SAJA):
                </span>
                <span className={`text-[11px] ${isDark ? "text-zinc-500" : "text-zinc-400"}`}>
                  {title.length} Karakter
                </span>
              </div>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Jalan Kenegarawanan Gibran / Bareskrim Ungkap TPPO Rusia..."
                className={`w-full rounded-xl p-3.5 text-sm border focus:outline-none focus:ring-1 ${
                  isDark 
                    ? "bg-zinc-950 border-zinc-800 text-zinc-100 placeholder:text-zinc-600 focus:ring-zinc-400 focus:border-zinc-400" 
                    : "bg-zinc-50 border-zinc-300 text-zinc-900 placeholder:text-zinc-400 focus:ring-zinc-700 focus:border-zinc-700"
                }`}
              />
            </div>

            <div>
              <div className="flex justify-between items-center text-xs font-mono mb-1.5">
                <span className={isDark ? "text-zinc-400" : "text-zinc-600"}>
                  2. ISI / CUPLIKAN PARAGRAF BERITA (OPSIONAL):
                </span>
                <span className={`text-[11px] ${isDark ? "text-zinc-500" : "text-zinc-400"}`}>
                  {text.length} Karakter
                </span>
              </div>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Tempelkan paragraf teks berita atau pesan berantai di sini untuk dianalisis oleh AI..."
                rows={4}
                className={`w-full rounded-xl p-4 text-sm leading-relaxed transition-all resize-none border focus:outline-none focus:ring-1 ${
                  isDark 
                    ? "bg-zinc-950 border-zinc-800 text-zinc-100 placeholder:text-zinc-600 focus:ring-zinc-400 focus:border-zinc-400" 
                    : "bg-zinc-50 border-zinc-300 text-zinc-900 placeholder:text-zinc-400 focus:ring-zinc-700 focus:border-zinc-700"
                }`}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setTitle("Kementerian Sosial Bagikan Bansos Rp 5 Juta");
                  setText("Kementerian Sosial membagikan bansos tunai Rp 5.000.000 untuk pemilik KTP aktif hari ini, segera daftar lewat tautan telegram sebelum kuota habis!");
                  setResult(null);
                }}
                className={`px-3 py-1 rounded-md text-xs font-mono border transition cursor-pointer ${
                  isDark ? "bg-zinc-900 border-zinc-800 text-zinc-300 hover:bg-zinc-800" : "bg-zinc-100 border-zinc-200 text-zinc-700 hover:bg-zinc-200"
                }`}
              >
                + Sampel Hoaks
              </button>
              <button
                type="button"
                onClick={() => {
                  setTitle("Bank Indonesia Pertahankan Suku Bunga Acuan BI-Rate");
                  setText("Bank Indonesia memutuskan untuk mempertahankan suku bunga acuan BI-Rate pada level enam persen guna menjaga stabilitas nilai tukar rupiah dan mengendalikan inflasi.");
                  setResult(null);
                }}
                className={`px-3 py-1 rounded-md text-xs font-mono border transition cursor-pointer ${
                  isDark ? "bg-zinc-900 border-zinc-800 text-zinc-300 hover:bg-zinc-800" : "bg-zinc-100 border-zinc-200 text-zinc-700 hover:bg-zinc-200"
                }`}
              >
                + Sampel Fakta
              </button>
            </div>

            {(title || text) && (
              <button
                type="button"
                onClick={handleReset}
                className={`text-xs flex items-center gap-1.5 font-mono transition cursor-pointer ${
                  isDark ? "text-zinc-500 hover:text-zinc-300" : "text-zinc-400 hover:text-zinc-700"
                }`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Kosongkan</span>
              </button>
            )}
          </div>

          <button
            onClick={handleVerify}
            disabled={loading || (!title.trim() && !text.trim())}
            className={`w-full py-4 px-6 rounded-xl font-bold text-xs sm:text-sm uppercase tracking-widest flex items-center justify-center gap-2.5 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              isDark 
                ? "bg-zinc-100 text-zinc-950 hover:bg-white active:scale-[0.99]" 
                : "bg-zinc-950 text-white hover:bg-zinc-800 active:scale-[0.99] shadow-md shadow-zinc-950/10"
            }`}
          >
            {loading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Menganalisis Pola Semantik & Jaringan Media...</span>
              </>
            ) : (
              <>
                <Search className="w-4 h-4" />
                <span>Verifikasi Kebenaran Berita</span>
              </>
            )}
          </button>

          {error && (
            <div className={`mt-5 p-4 rounded-xl border flex items-start gap-3 text-xs font-mono ${
              isDark ? "bg-zinc-900 border-zinc-700 text-zinc-300" : "bg-zinc-100 border-zinc-300 text-zinc-800"
            }`}>
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* HASIL PREDIKSI */}
          {result && (
            <div className="mt-8 pt-6 border-t border-dashed border-zinc-700/50 space-y-6 animate-in fade-in duration-300">
              
              {/* Verdict Card */}
              <div className={`p-5 sm:p-6 rounded-xl border ${
                result.is_hoax
                  ? isDark ? "bg-zinc-950 border-zinc-700" : "bg-zinc-100 border-zinc-400"
                  : isDark ? "bg-zinc-900/80 border-zinc-700" : "bg-white border-zinc-300 shadow-sm"
              }`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800/80 pb-4 mb-4">
                  <div className="flex items-center gap-3">
                    {result.is_hoax ? (
                      <div className="p-2.5 rounded-lg border border-current text-zinc-100 bg-zinc-900">
                        <ShieldAlert className="w-6 h-6" />
                      </div>
                    ) : (
                      <div className="p-2.5 rounded-lg border border-current text-zinc-100 bg-zinc-900">
                        <ShieldCheck className="w-6 h-6" />
                      </div>
                    )}
                    <div>
                      <span className="text-[10px] font-mono uppercase tracking-widest opacity-60 block">
                        Keputusan Model AI
                      </span>
                      <h3 className="text-xl sm:text-2xl font-black font-serif tracking-tight mt-0.5">
                        {result.is_hoax ? "TERINDIKASI HOAKS / MISINFORMASI" : "TERINDIKASI BERITA FAKTA / RESMI"}
                      </h3>
                    </div>
                  </div>

                  <div className="sm:text-right pl-11 sm:pl-0">
                    <span className="text-[10px] font-mono uppercase opacity-60 block">Keyakinan AI</span>
                    <span className="font-mono text-xl font-bold">{result.confidence}%</span>
                  </div>
                </div>

                <div className={`w-full rounded-full h-2 p-0.5 border mb-4 ${
                  isDark ? "bg-zinc-950 border-zinc-800" : "bg-zinc-200 border-zinc-300"
                }`}>
                  <div 
                    className={`h-full rounded-full transition-all duration-700 ${
                      isDark ? "bg-white" : "bg-zinc-950"
                    }`}
                    style={{ width: `${result.confidence}%` }}
                  />
                </div>

                <p className={`text-xs sm:text-sm leading-relaxed ${isDark ? "text-zinc-400" : "text-zinc-600"}`}>
                  <strong className="text-current font-semibold">Analisis Semantik: </strong>
                  {result.explanation}
                </p>
              </div>

              {/* ============================================================ */}
              {/* PEMBARUAN: ARTIKEL DENGAN GAMBAR SAMPUL & DESAIN MODERN    */}
              {/* ============================================================ */}
              {result.real_articles && result.real_articles.length > 0 && (
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Globe className="w-4 h-4 opacity-70" />
                      <h3 className="text-xs font-mono uppercase tracking-widest font-bold">
                        Artikel Terkait yang Ditemukan di Portal Berita Resmi:
                      </h3>
                    </div>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                      isDark ? "bg-zinc-900 border-zinc-800 text-zinc-400" : "bg-zinc-100 border-zinc-200 text-zinc-600"
                    }`}>
                      {result.real_articles.length} Sumber Ditemukan
                    </span>
                  </div>

                  {/* Grid 2 Kolom untuk Kartu Berita Bergambar */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {result.real_articles.map((art, idx) => (
                      <a
                        key={idx}
                        href={art.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`group rounded-xl border overflow-hidden flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 ${
                          isDark 
                            ? "bg-zinc-900/40 border-zinc-800 hover:border-zinc-500 hover:bg-zinc-900/90 shadow-[0_4px_20px_rgba(0,0,0,0.35)]" 
                            : "bg-white border-zinc-200 hover:border-zinc-400 hover:shadow-md"
                        }`}
                      >
                        {/* Sampul / Gambar Berita */}
                        <div className="relative w-full h-36 sm:h-40 overflow-hidden bg-zinc-900">
                          <img
                            src={getArticleCover(art, idx)}
                            alt={art.title}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 filter grayscale-[25%] group-hover:grayscale-0"
                            loading="lazy"
                            onError={(e) => {
                              // Cadangan gambar jika link bermasalah
                              e.currentTarget.src = "https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=700&auto=format&fit=crop&q=80";
                            }}
                          />
                          
                          {/* Overlay Gradien Lembut */}
                          <div className={`absolute inset-0 bg-gradient-to-t ${
                            isDark 
                              ? "from-zinc-950 via-zinc-950/40 to-transparent" 
                              : "from-black/60 via-transparent to-transparent"
                          }`} />

                          {/* Lencana Nama Media di Atas Gambar */}
                          <div className="absolute top-3 left-3">
                            <span className={`text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-md backdrop-blur-md border ${
                              isDark
                                ? "bg-zinc-950/85 border-zinc-700/80 text-zinc-200"
                                : "bg-white/95 border-zinc-200 text-zinc-900 shadow-sm"
                            }`}>
                              {art.source}
                            </span>
                          </div>
                        </div>

                        {/* Konten Judul & Tautan */}
                        <div className="p-4 flex flex-col justify-between flex-1 space-y-3">
                          <h4 className={`text-xs sm:text-sm font-semibold leading-snug line-clamp-2 group-hover:underline ${
                            isDark ? "text-zinc-100" : "text-zinc-900"
                          }`}>
                            {art.title}
                          </h4>

                          <div className={`pt-2.5 border-t border-dashed flex items-center justify-between text-[11px] font-mono ${
                            isDark ? "border-zinc-800 text-zinc-400" : "border-zinc-200 text-zinc-600"
                          }`}>
                            <span>Baca Liputan Asli</span>
                            <span className="flex items-center gap-1 font-semibold group-hover:translate-x-1 transition-transform">
                              Buka
                              <ExternalLink className="w-3.5 h-3.5 opacity-70" />
                            </span>
                          </div>
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Tautan Media Terpercaya Cadangan */}
              {portalLinks.length > 0 && (
                <div className="space-y-3 pt-2">
                  <div className="flex items-center gap-2">
                    <Newspaper className="w-4 h-4 opacity-70" />
                    <h3 className="text-xs font-mono uppercase tracking-widest font-bold">
                      Verifikasi Langsung ke Media Terakreditasi:
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {portalLinks.map((source, idx) => (
                      <a
                        key={idx}
                        href={source.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`p-4 rounded-xl border transition-all group flex flex-col justify-between ${
                          isDark 
                            ? "bg-zinc-900/40 border-zinc-800 hover:border-zinc-500 hover:bg-zinc-900" 
                            : "bg-zinc-50 border-zinc-200 hover:border-zinc-400 hover:bg-white shadow-sm"
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-sm tracking-tight group-hover:underline">
                              {source.name}
                            </span>
                            <ExternalLink className="w-3.5 h-3.5 opacity-40 group-hover:opacity-100 transition" />
                          </div>
                          {source.badge && (
                            <span className={`inline-block text-[9px] font-mono uppercase px-1.5 py-0.5 rounded border ${
                              isDark ? "border-zinc-700 text-zinc-400" : "border-zinc-300 text-zinc-600"
                            }`}>
                              {source.badge}
                            </span>
                          )}
                          {source.description && (
                            <p className={`text-[11px] leading-relaxed pt-1 ${isDark ? "text-zinc-500" : "text-zinc-500"}`}>
                              {source.description}
                            </p>
                          )}
                        </div>

                        <div className="pt-3 flex items-center text-[11px] font-mono font-medium group-hover:underline">
                          <span>Telusuri Arsip</span>
                          <span className="ml-1">→</span>
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              )}

            </div>
          )}

        </div>
      </section>

      {/* SECTION 3: EDUKASI "BENARAN NIH?" */}
      <section className={`w-full border-t py-14 transition-colors ${
        isDark ? "bg-zinc-900/30 border-zinc-800" : "bg-zinc-100/70 border-zinc-200"
      }`}>
        <div className="max-w-4xl mx-auto px-4 space-y-6">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-5 h-5 opacity-70" />
            <h2 className="text-xl sm:text-2xl font-bold font-serif tracking-tight">
              Benaran Nih? Panduan Membedakan Fakta & Hoaks
            </h2>
          </div>
          <p className={`text-xs sm:text-sm max-w-2xl leading-relaxed ${isDark ? "text-zinc-400" : "text-zinc-600"}`}>
            Sistem kami dilatih mengenali kontras linguistik antara teks yang tunduk pada kode etik jurnalistik dan narasi hoaks yang sarat provokasi.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            
            {/* Box Ciri Hoaks */}
            <div className={`p-5 rounded-xl border space-y-3 ${
              isDark ? "bg-zinc-950 border-zinc-800" : "bg-white border-zinc-200 shadow-sm"
            }`}>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono font-bold uppercase px-2 py-0.5 rounded border border-current">
                  Ciri Khas Teks Hoaks
                </span>
              </div>
              <ul className={`text-xs space-y-2.5 leading-relaxed list-disc list-inside ${
                isDark ? "text-zinc-400" : "text-zinc-600"
              }`}>
                <li><strong>Unsur Desakan Kuat:</strong> Sering memuat kata <em>&quot;Sebarkan sebelum dihapus!&quot;</em> atau <em>&quot;Cairkan hari ini juga!&quot;</em>.</li>
                <li><strong>Tautan Anonim:</strong> Mengarahkan pembaca ke kanal Telegram tidak terverifikasi atau berkas APK tidak dikenal.</li>
                <li><strong>Klaim Bombastis:</strong> Menjanjikan obat ajaib atau bantuan finansial instan tanpa keputusan kementerian resmi.</li>
                <li><strong>Narasumber Fiktif:</strong> Mengutip pernyataan samar seperti <em>&quot;pesan dari dokter spesialis&quot;</em> tanpa identitas yang jelas.</li>
              </ul>
            </div>

            {/* Box Ciri Fakta */}
            <div className={`p-5 rounded-xl border space-y-3 ${
              isDark ? "bg-zinc-950 border-zinc-800" : "bg-white border-zinc-200 shadow-sm"
            }`}>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono font-bold uppercase px-2 py-0.5 rounded border border-current">
                  Ciri Khas Berita Fakta
                </span>
              </div>
              <ul className={`text-xs space-y-2.5 leading-relaxed list-disc list-inside ${
                isDark ? "text-zinc-400" : "text-zinc-600"
              }`}>
                <li><strong>Narasumber Transparan:</strong> Menyebutkan nama pejabat, juru bicara, atau instansi negara yang berwenang.</li>
                <li><strong>Struktur 5W+1H:</strong> Memuat waktu, lokasi peristiwa, dan konteks latar belakang yang runtut dan jelas.</li>
                <li><strong>Bahasa Objektif:</strong> Menggunakan gaya bahasa baku, tidak mendikte pembaca, dan bebas tanda seru berlebih.</li>
                <li><strong>Verifikasi Multilateral:</strong> Peristiwa tersebut dimuat serempak oleh berbagai media arus utama (*mainstream media*).</li>
              </ul>
            </div>

          </div>
        </div>
      </section>

      {/* SECTION 4: CARA KERJA MODEL & SISTEM (INTERAKTIF 3D) */}
      <section className="max-w-4xl mx-auto px-4 py-14 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Cpu className="w-5 h-5 opacity-70" />
              <h2 className="text-xl sm:text-2xl font-bold font-serif tracking-tight">
                Cara Kerja Model AI & Sistem Web Ini
              </h2>
            </div>
            <p className={`text-xs sm:text-sm max-w-2xl leading-relaxed ${isDark ? "text-zinc-400" : "text-zinc-600"}`}>
              Rangkaian pipeline terpadu dari pengolahan teks mentah hingga inferensi probabilitas Deep Learning.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleFlipAllCards}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-mono border flex items-center gap-1.5 transition cursor-pointer ${
                isDark
                  ? "bg-zinc-900 border-zinc-800 text-zinc-300 hover:bg-zinc-800 hover:border-zinc-600"
                  : "bg-white border-zinc-300 text-zinc-700 hover:bg-zinc-100 shadow-sm"
              }`}
            >
              <RotateCw className="w-3 h-3" />
              <span>{allCardsFlipped ? "Tutup Semua" : "Balik Semua"}</span>
            </button>

            <button
              type="button"
              onClick={handleResetCardPositions}
              disabled={!hasMovedCards}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-mono border flex items-center gap-1.5 transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                isDark
                  ? "bg-zinc-900 border-zinc-800 text-zinc-300 hover:bg-zinc-800 hover:border-zinc-600"
                  : "bg-white border-zinc-300 text-zinc-700 hover:bg-zinc-100 shadow-sm"
              }`}
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Posisi</span>
            </button>
          </div>
        </div>

        <div className="relative pt-2">
          <div
            className={`hidden md:block absolute top-1/2 left-8 right-8 border-t border-dashed pointer-events-none ${
              isDark ? "border-zinc-800" : "border-zinc-300"
            }`}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5 relative">
            {PIPELINE_STEPS.map((item, idx) => (
              <InteractivePipelineCard
                key={item.step}
                item={item}
                isDark={isDark}
                isFlipped={flippedCards[idx]}
                position={cardPositions[idx]}
                onToggleFlip={() => handleToggleCardFlip(idx)}
                onPositionChange={(pos) => handleCardPositionChange(idx, pos)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* FOOTER INSTITUSIONAL INTERAKTIF + RUSA HUTAN */}
      <footer
        className={`w-full border-t transition-colors ${
          isDark
            ? "bg-zinc-950 border-zinc-800/80 text-zinc-400"
            : "bg-white border-zinc-200 text-zinc-600"
        }`}
      >
        <ForestDeerScene isDark={isDark} />

        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-8 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.05fr_1.3fr_1fr_1fr] gap-4 items-stretch">
            {/* 1. CekFakta AI */}
            <div
              className={`p-4.5 rounded-xl border h-full flex flex-col justify-between space-y-3 ${
                isDark
                  ? "bg-zinc-900/35 border-zinc-800/80"
                  : "bg-zinc-50/70 border-zinc-200"
              }`}
            >
              <div className="space-y-2">
                <span
                  className={`font-bold font-serif text-xs tracking-tight block uppercase ${
                    isDark ? "text-zinc-100" : "text-zinc-900"
                  }`}
                >
                  CEKFAKTA BERITA • SISTEM VERIFIKASI CERDAS
                </span>
                <p className="leading-relaxed text-[11px] opacity-85">
                  Dikembangkan untuk mengidentifikasi pola misinformasi teks
                  berbahasa Indonesia melalui metodologi CRISP-DM dan model
                  IndoBERT.
                </p>
              </div>

              <div
                className={`pt-2.5 border-t border-dashed flex items-center justify-between text-[10px] font-mono ${
                  isDark
                    ? "border-zinc-800 text-zinc-500"
                    : "border-zinc-200 text-zinc-500"
                }`}
              >
                <span>NLP Fact-Checker</span>
                <span>v1.0 • ID</span>
              </div>
            </div>

            {/* 2. Pengembang Sistem & Media Sosial */}
            <div
              className={`p-4.5 rounded-xl border h-full flex flex-col justify-between space-y-3 ${
                isDark
                  ? "bg-zinc-900/50 border-zinc-800"
                  : "bg-zinc-50 border-zinc-200"
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 opacity-75" />
                  <span
                    className={`font-mono font-bold uppercase tracking-wider text-[11px] ${
                      isDark ? "text-zinc-100" : "text-zinc-900"
                    }`}
                  >
                    Pengembang Sistem
                  </span>
                </div>
                <p
                  className={`font-serif font-bold text-sm ${
                    isDark ? "text-zinc-100" : "text-zinc-900"
                  }`}
                >
                  Tim Riset CekFakta Berita
                </p>
                <p className="text-[11px] opacity-80 leading-relaxed">
                  HIMATIF2024.
                </p>
              </div>

              <div className="pt-1 flex flex-wrap items-center gap-1.5">
                <a
                  href="https://instagram.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[10.5px] font-mono transition ${
                    isDark
                      ? "bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-500 hover:text-white"
                      : "bg-white border-zinc-300 text-zinc-700 hover:border-zinc-500 hover:text-zinc-950 shadow-sm"
                  }`}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="w-3 h-3"
                  >
                    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                  </svg>
                  <span>Instagram</span>
                </a>

                <a
                  href="https://linkedin.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LinkedIn"
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[10.5px] font-mono transition ${
                    isDark
                      ? "bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-500 hover:text-white"
                      : "bg-white border-zinc-300 text-zinc-700 hover:border-zinc-500 hover:text-zinc-950 shadow-sm"
                  }`}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="w-3 h-3"
                  >
                    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                    <rect x="2" y="9" width="4" height="12" />
                    <circle cx="4" cy="4" r="2" />
                  </svg>
                  <span>LinkedIn</span>
                </a>

                <a
                  href="mailto:cekfakta.ai@gmail.com"
                  aria-label="Gmail"
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[10.5px] font-mono transition ${
                    isDark
                      ? "bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-500 hover:text-white"
                      : "bg-white border-zinc-300 text-zinc-700 hover:border-zinc-500 hover:text-zinc-950 shadow-sm"
                  }`}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="w-3 h-3"
                  >
                    <rect x="2" y="4" width="20" height="16" rx="2" />
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                  </svg>
                  <span>Gmail</span>
                </a>
              </div>
            </div>

            {/* 3. Basis Korpus Latih */}
            <div
              className={`p-4.5 rounded-xl border h-full flex flex-col space-y-3 font-mono text-[11px] ${
                isDark
                  ? "bg-zinc-900/35 border-zinc-800/80"
                  : "bg-zinc-50/70 border-zinc-200"
              }`}
            >
              <span
                className={`font-bold uppercase tracking-wider block ${
                  isDark ? "text-zinc-100" : "text-zinc-900"
                }`}
              >
                BASIS KORPUS LATIH:
              </span>
              <ul className="space-y-1.5 opacity-85">
                <li>• MAFINDO TurnBackHoax (Hoaks)</li>
                <li>• CNN Indonesia (Label Fakta)</li>
                <li>• Kompas.com (Label Fakta)</li>
                <li>• Tempo.co (Label Fakta)</li>
              </ul>
            </div>

            {/* 4. Spesifikasi Arsitektur */}
            <div
              className={`p-4.5 rounded-xl border h-full flex flex-col space-y-3 font-mono text-[11px] ${
                isDark
                  ? "bg-zinc-900/35 border-zinc-800/80"
                  : "bg-zinc-50/70 border-zinc-200"
              }`}
            >
              <span
                className={`font-bold uppercase tracking-wider block ${
                  isDark ? "text-zinc-100" : "text-zinc-900"
                }`}
              >
                SPESIFIKASI ARSITEKTUR:
              </span>
              <div className="space-y-1.5 opacity-85">
                <p>Model: IndoBERT Base P1 (124M)</p>
                <p>Backend: FastAPI Python 3.10+</p>
                <p>Frontend: Next.js App Router (TS)</p>
              </div>
            </div>
          </div>

          <div className="pt-8 border-t border-inherit text-center text-[10px] font-mono tracking-widest uppercase opacity-60">
            © 2026 IKYY CLAUSIUS • ALL RIGHTS RESERVED
          </div>
        </div>
      </footer>

    </div>
  );
}