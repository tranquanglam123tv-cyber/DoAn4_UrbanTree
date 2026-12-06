import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Building2,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Cpu,
  HelpCircle,
  MapPin,
  PhoneCall,
  QrCode,
  Send,
  ShieldCheck,
  Sparkles,
  Trees,
  Users,
  Zap,
} from 'lucide-react';
import { OnChainRecord } from '../../services/blockchainService';

interface FaqItem {
  q: string;
  a: string;
}

interface ScrollSCurveJourneyProps {
  isGuideOpen: boolean;
  setIsGuideOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isOrgDetailOpen: boolean;
  setIsOrgDetailOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isProcessOpen: boolean;
  setIsProcessOpen: React.Dispatch<React.SetStateAction<boolean>>;
  activeFaq: number | null;
  setActiveFaq: React.Dispatch<React.SetStateAction<number | null>>;
  faqs: FaqItem[];
  anchors: OnChainRecord[];
  onOpenReport: () => void;
}

export const ScrollSCurveJourney: React.FC<ScrollSCurveJourneyProps> = ({
  isGuideOpen,
  setIsGuideOpen,
  isOrgDetailOpen,
  setIsOrgDetailOpen,
  isProcessOpen,
  setIsProcessOpen,
  activeFaq,
  setActiveFaq,
  faqs,
  anchors,
  onOpenReport,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const orbRefs = useRef<(HTMLDivElement | null)[]>([]);
  const pathRef = useRef<SVGPathElement | null>(null);

  const [svgSize, setSvgSize] = useState({ width: 1200, height: 1800 });
  const [curvePath, setCurvePath] = useState('');
  const [orbPoints, setOrbPoints] = useState<{ x: number; y: number }[]>([]);
  const [totalLen, setTotalLen] = useState(1);
  const [progress, setProgress] = useState(0.06);
  const [tipPoint, setTipPoint] = useState({ x: 600, y: 80 });
  const [orbThresholds, setOrbThresholds] = useState<number[]>([0.05, 0.22, 0.4, 0.58, 0.76, 0.92]);

  // Measure real pixel coordinates of container & orbs 01..06 so the S-curve sweeps widely and hits every orb dead-center
  const rebuildCurve = () => {
    const container = containerRef.current;
    if (!container) return;

    const cRect = container.getBoundingClientRect();
    if (cRect.width < 100 || cRect.height < 100) return;

    const points = orbRefs.current
      .map((el) => {
        if (!el) return null;
        const r = el.getBoundingClientRect();
        if (r.width === 0) return null;
        return {
          x: r.left - cRect.left + r.width / 2,
          y: r.top - cRect.top + r.height / 2,
        };
      })
      .filter((p): p is { x: number; y: number } => p !== null);

    if (points.length < 2) return;

    // Build wide, dramatic S-curve from orb 01 -> 06
    const first = points[0];
    const last = points[points.length - 1];
    const startY = Math.max(12, first.y - 70);
    const endY = Math.min(cRect.height - 12, last.y + 70);

    let d = `M ${first.x.toFixed(1)} ${startY.toFixed(1)} L ${first.x.toFixed(1)} ${first.y.toFixed(1)}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p1 = points[i];
      const p2 = points[i + 1];
      const dy = p2.y - p1.y;
      // Smooth sine-like vertical tangents across the full width (~14% <-> ~86%)
      const cp1x = p1.x;
      const cp1y = p1.y + dy * 0.52;
      const cp2x = p2.x;
      const cp2y = p2.y - dy * 0.52;
      d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    }
    d += ` L ${last.x.toFixed(1)} ${endY.toFixed(1)}`;

    setSvgSize({ width: cRect.width, height: cRect.height });
    setCurvePath(d);
    setOrbPoints(points);
    setOrbThresholds(points.map((p) => Math.max(0.02, Math.min(0.98, p.y / cRect.height))));
  };

  useLayoutEffect(() => {
    rebuildCurve();
    const timer = window.setTimeout(rebuildCurve, 350);
    const ro = new ResizeObserver(() => rebuildCurve());
    if (containerRef.current) ro.observe(containerRef.current);
    return () => {
      window.clearTimeout(timer);
      ro.disconnect();
    };
  }, [isGuideOpen, isOrgDetailOpen, isProcessOpen, activeFaq]);

  useLayoutEffect(() => {
    if (!pathRef.current || !curvePath) return;
    const len = pathRef.current.getTotalLength();
    if (len > 0) {
      setTotalLen(len);
      const pt = pathRef.current.getPointAtLength(len * progress);
      setTipPoint({ x: pt.x, y: pt.y });
    }
  }, [curvePath]);

  useEffect(() => {
    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      const startOffset = vh * 0.72;
      const raw = (startOffset - rect.top) / Math.max(rect.height - vh * 0.22, 1);
      const clamped = Math.max(0.03, Math.min(1, raw));
      setProgress((prev) => (Math.abs(clamped - prev) >= 0.015 || clamped === 1 || clamped === 0.03 ? clamped : prev));

      if (pathRef.current && totalLen > 0) {
        const pt = pathRef.current.getPointAtLength(totalLen * clamped);
        setTipPoint({ x: pt.x, y: pt.y });
      }
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateProgress);
    };

    updateProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [curvePath, totalLen]);

  const dashOffset = Math.max(0, totalLen * (1 - progress));

  const renderNodeOrb = (index: number, _label: string, side: 'right' | 'left') => {
    return (
      <div
        className={`hidden md:flex items-center ${side === 'right' ? 'justify-end pr-4 lg:pr-8' : 'justify-start pl-4 lg:pl-8'
          }`}
      >
        {/* Invisible unscaled anchor slot so SVG curve & SVG orb share exact (x, y) */}
        <div
          ref={(el) => {
            orbRefs.current[index] = el;
          }}
          className="w-12 h-12 pointer-events-none"
          aria-hidden="true"
        />
      </div>
    );
  };

  return (
    <div ref={containerRef} className="relative py-4 sm:py-6 space-y-12 md:space-y-28">
      {/* Desktop Sweeping S-Curve SVG (1:1 pixel coordinates so tip orb is always glued to the line) */}
      {curvePath && (
        <div
          aria-hidden="true"
          className="hidden md:block pointer-events-none absolute inset-0 z-10 overflow-visible"
        >
          <svg
            width={svgSize.width}
            height={svgSize.height}
            viewBox={`0 0 ${svgSize.width} ${svgSize.height}`}
            className="w-full h-full overflow-visible"
          >
            <defs>
              <linearGradient id="scurve-light-grad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#059669" />
                <stop offset="50%" stopColor="#10B981" />
                <stop offset="100%" stopColor="#34D399" />
              </linearGradient>
              <linearGradient id="scurve-dark-grad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FDE047" />
                <stop offset="50%" stopColor="#FACC15" />
                <stop offset="100%" stopColor="#F59E0B" />
              </linearGradient>
              <filter id="scurve-glow" x="-40%" y="-10%" width="180%" height="120%">
                <feGaussianBlur stdDeviation="4.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Faint dashed guide curve */}
            <path
              d={curvePath}
              fill="none"
              className="stroke-emerald-600/25 dark:stroke-amber-400/25"
              strokeWidth="2.5"
              strokeDasharray="6 8"
              strokeLinecap="round"
            />

            {/* Lightweight glow underlay (replaces expensive full-height SVG feGaussianBlur) */}
            <path
              d={curvePath}
              fill="none"
              stroke="currentColor"
              className="text-emerald-400/25 dark:text-amber-300/25"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={totalLen}
              strokeDashoffset={dashOffset}
            />

            {/* Active scroll-drawn curve (Light: Emerald Green, Dark: Golden Yellow) */}
            <path
              ref={pathRef}
              d={curvePath}
              fill="none"
              stroke="currentColor"
              className="text-emerald-500 dark:text-amber-300"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeDasharray={totalLen}
              strokeDashoffset={dashOffset}
            />

            {/* Glowing tip orb glued directly to the end of the active curve */}
            <g transform={`translate(${tipPoint.x}, ${tipPoint.y})`}>
              <circle r="13" className="fill-emerald-400/35 dark:fill-amber-300/35" />
              <circle
                r="6"
                className="fill-emerald-500 dark:fill-amber-300"
              />
            </g>

            {/* Milestone Orbs 01..06 rendered inside SVG at exact curve vertex coordinates */}
            {orbPoints.map((pt, idx) => {
              const threshold = orbThresholds[idx] ?? (idx + 0.3) / 6;
              const isActive = progress >= threshold * 0.94;
              const label = String(idx + 1).padStart(2, '0');
              return (
                <g
                  key={label}
                  transform={`translate(${pt.x}, ${pt.y}) scale(${isActive ? 1.08 : 1})`}
                  style={{ transition: 'transform 250ms ease' }}
                >
                  {isActive && (
                    <circle
                      r="27"
                      className="fill-emerald-400/20 dark:fill-amber-300/25"
                    />
                  )}
                  <circle
                    r="22"
                    strokeWidth="2.5"
                    className={
                      isActive
                        ? 'fill-emerald-600 stroke-emerald-200 dark:fill-amber-300 dark:stroke-amber-100'
                        : 'fill-white/95 stroke-emerald-500/60 dark:fill-[#0f1a15] dark:stroke-amber-400/50'
                    }
                  />
                  <text
                    x="0"
                    y="1"
                    textAnchor="middle"
                    dominantBaseline="central"
                    className={`font-mono text-xs font-black select-none ${isActive
                      ? 'fill-white dark:fill-slate-950'
                      : 'fill-emerald-700 dark:fill-amber-300'
                      }`}
                  >
                    {label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}

      {/* ================= ROW 01: LEFT CARD | RIGHT WIDE OPEN + ORB 01 NEAR RIGHT EDGE ================= */}
      <div className="relative z-20 grid grid-cols-1 md:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)] items-center gap-5">
        <section className="md:pr-2 bg-gradient-to-br from-emerald-900/95 via-emerald-950/95 to-teal-950/95 dark:from-[#0b1f16]/90 dark:via-[#0d241a]/90 dark:to-[#081710]/90 backdrop-blur-xs text-white rounded-3xl p-6 sm:p-7 relative overflow-hidden shadow-xl border border-emerald-400/25 dark:border-amber-400/25">
          <div className="relative z-10 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-800/80 border border-emerald-500/40 text-emerald-100 text-xs font-bold uppercase tracking-wider">
              <Users className="w-3.5 h-3.5 text-emerald-300" />
              <span>DÀNH CHO NGƯỜI DÂN</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white leading-snug">
              Hướng Dẫn Gửi Phản Ánh <span className="whitespace-nowrap">Cây Nguy Hiểm</span>
            </h2>
            <p className="text-xs sm:text-sm text-emerald-50/90 leading-relaxed">
              Thấy cây nghiêng, cành gãy hay vướng dây điện? Báo ngay trong 30 giây -{' '}
              <strong className="text-emerald-300 dark:text-amber-300 underline underline-offset-4">
                không cần đăng nhập
              </strong>.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setIsGuideOpen((prev) => !prev)}
                className="px-4 py-2 rounded-full bg-white/15 hover:bg-white/20 border border-white/25 text-white font-bold text-xs flex items-center gap-2 cursor-pointer transition-all active:scale-95"
              >
                <span>{isGuideOpen ? 'Thu gọn hướng dẫn' : 'Xem hướng dẫn'}</span>
                <ChevronDown
                  className={`w-4 h-4 text-emerald-300 transition-transform duration-300 ${isGuideOpen ? 'rotate-180' : ''
                    }`}
                />
              </button>

              <button
                type="button"
                onClick={onOpenReport}
                className="px-4 py-2 bg-emerald-400 hover:bg-emerald-300 dark:bg-amber-300 dark:hover:bg-amber-200 text-slate-950 font-extrabold text-xs rounded-full shadow-lg transition-transform active:scale-95 flex items-center gap-2 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Gửi Phản Ánh Ngay</span>
              </button>
            </div>

            <div
              className={`grid transition-[grid-template-rows,opacity] duration-500 ease-in-out ${isGuideOpen ? 'grid-rows-[1fr] opacity-100 pt-3' : 'grid-rows-[0fr] opacity-0'
                }`}
            >
              <div className="overflow-hidden">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="bg-white/10 p-3.5 rounded-2xl border border-white/15 space-y-1.5">
                    <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                      <QrCode className="w-3.5 h-3.5 text-emerald-300" />
                      1. Quét QR Hoặc Bấm Nút
                    </h3>
                    <p className="text-[11px] text-emerald-50/85 leading-relaxed">
                      Quét mã QR trên thân cây hoặc bấm trực tiếp "Gửi Phản Ánh Ngay".
                    </p>
                  </div>
                  <div className="bg-white/10 p-3.5 rounded-2xl border border-white/15 space-y-1.5">
                    <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Camera className="w-3.5 h-3.5 text-emerald-300" />
                      2. Chụp Ảnh Hiện Trường
                    </h3>
                    <p className="text-[11px] text-emerald-50/85 leading-relaxed">
                      Chụp 1–2 ảnh rõ tình trạng cây (gãy, nghiêng, mục ruỗng).
                    </p>
                  </div>
                  <div className="bg-white/10 p-3.5 rounded-2xl border border-white/15 space-y-1.5">
                    <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-emerald-300" />
                      3. Xác Nhận Vị Trí GPS
                    </h3>
                    <p className="text-[11px] text-emerald-50/85 leading-relaxed">
                      Bản đồ tự động định vị. Có thể để lại SĐT để nhận tin báo.
                    </p>
                  </div>
                  <div className="bg-white/10 p-3.5 rounded-2xl border border-white/15 space-y-1.5">
                    <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                      4. Nhận Mã &amp; Xử Lý
                    </h3>
                    <p className="text-[11px] text-emerald-50/85 leading-relaxed">
                      Nhận ngay mã <code className="bg-emerald-950 px-1 rounded text-emerald-200 font-mono">INC-71044</code> để theo dõi.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="flex items-center justify-between gap-4">
          <div className="w-full md:max-w-[230px] md:-translate-y-6 rounded-2xl p-3.5 sm:p-4 bg-white/85 dark:bg-[#0f1a15]/80 backdrop-blur-xs border border-emerald-900/15 dark:border-amber-400/20 shadow-sm space-y-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-amber-400/15 text-emerald-800 dark:text-amber-300 text-[10px] font-bold uppercase tracking-wider">
              <Zap className="w-3 h-3" /> Tiếp nhận khẩn cấp 30 giây
            </span>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Không cần tài khoản — Định vị ngay tại gốc cây
            </h3>
            <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
              Báo cáo kèm tọa độ GPS và ảnh chụp thực tế về trung tâm điều hành.
            </p>
          </div>
          {renderNodeOrb(0, '01', 'right')}
        </div>
      </div>

      {/* ================= ROW 02: LEFT WIDE OPEN + ORB 02 NEAR LEFT EDGE | RIGHT CARD ================= */}
      <div className="relative z-20 grid grid-cols-1 md:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)] items-center gap-5">
        <div className="order-2 md:order-1 flex items-center justify-between gap-4">
          {renderNodeOrb(1, '02', 'left')}
          <div className="w-full md:max-w-[230px] md:-translate-y-6 rounded-2xl p-3.5 sm:p-4 bg-white/85 dark:bg-[#0f1a15]/80 backdrop-blur-xs border border-emerald-900/15 dark:border-amber-400/20 shadow-sm space-y-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-amber-400/15 text-emerald-800 dark:text-amber-300 text-[10px] font-bold uppercase tracking-wider">
              <PhoneCall className="w-3 h-3" /> Trực ban 24/7
            </span>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Sở Xây Dựng TP. Cần Thơ
            </h3>
            <a
              href="tel:02923838114"
              className="block p-2.5 rounded-xl bg-emerald-50/90 dark:bg-white/10 border border-emerald-200 dark:border-white/15"
            >
              <div className="text-[10px] font-bold text-emerald-800 dark:text-amber-300 uppercase">Đường dây nóng</div>
              <div className="text-sm font-black text-emerald-950 dark:text-white font-mono">0292.3838.114</div>
            </a>
          </div>
        </div>

        <section className="md:pl-2 order-1 md:order-3 bg-white dark:bg-[#0c1812] rounded-3xl p-6 sm:p-7 border border-slate-200/90 dark:border-emerald-500/20 shadow-sm space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-xs font-bold border border-emerald-100 dark:border-emerald-500/30">
            <Building2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>CƠ QUAN CHỦ QUẢN VẬN HÀNH</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight leading-snug">
            Ban Quản Lý Công Viên &amp; Cây Xanh Đô Thị TP. Cần Thơ
          </h2>
          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
            Bảo tồn sinh quyển Tây Đô hướng tới 12m² mảng xanh/người dân, phản ứng khẩn cấp dưới 2 giờ và minh bạch công vụ.
          </p>
          <button
            type="button"
            onClick={() => setIsOrgDetailOpen((prev) => !prev)}
            className="px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 border border-slate-200 dark:border-white/20 text-slate-900 dark:text-white font-bold text-xs flex items-center gap-2 cursor-pointer transition-all"
          >
            <span>{isOrgDetailOpen ? 'Thu gọn chi tiết' : 'Xem 3 trụ cột sứ mệnh'}</span>
            <ChevronDown
              className={`w-4 h-4 text-emerald-600 dark:text-amber-300 transition-transform duration-300 ${isOrgDetailOpen ? 'rotate-180' : ''
                }`}
            />
          </button>

          <div
            className={`grid transition-[grid-template-rows,opacity] duration-500 ease-in-out ${isOrgDetailOpen ? 'grid-rows-[1fr] opacity-100 pt-2' : 'grid-rows-[0fr] opacity-0'
              }`}
          >
            <div className="overflow-hidden grid grid-cols-1 gap-3">
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex items-start gap-3">
                <Trees className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white">Bảo Tồn Sinh Quyển Tây Đô</h4>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">Chăm sóc từng cá thể cây hướng tới 12m² mảng xanh/người dân.</p>
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex items-start gap-3">
                <Zap className="w-5 h-5 text-teal-600 dark:text-amber-300 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white">Phản Ứng Khẩn Cấp Thần Tốc</h4>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">Đội kỹ thuật trực 24/7 mùa mưa bão, xử lý an toàn dưới 2 giờ.</p>
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white">Minh Bạch Công Vụ Với Dân</h4>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">Lịch sử cắt tỉa và nghiệm thu được công khai, không thể xóa sửa.</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* ================= ROW 03: LEFT CARD | ORB 03 NEAR RIGHT EDGE ================= */}
      <div className="relative z-20 grid grid-cols-1 md:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)] items-center gap-5">
        <section className="md:pr-2 md:-translate-y-12 bg-white dark:bg-[#0c1812] rounded-3xl p-6 sm:p-7 border border-slate-200/90 dark:border-emerald-500/20 shadow-sm space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-xs font-bold border border-emerald-100 dark:border-emerald-500/30">
            <Cpu className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>CÔNG NGHỆ THÔNG MINH</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Hệ Thống Hoạt Động Như Thế Nào?
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-emerald-700 dark:text-amber-300 font-mono">01</span>
                <MapPin className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              </div>
              <h3 className="text-xs font-bold text-slate-900 dark:text-white">Bản Đồ Vị Trí Từng Cây</h3>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                Định vị chính xác từng cây kèm chiều cao, tán lá, chủng loại và tình trạng rễ.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-teal-700 dark:text-amber-300 font-mono">02</span>
                <QrCode className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              </div>
              <h3 className="text-xs font-bold text-slate-900 dark:text-white">Mã QR Gắn Trên Thân Cây</h3>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                Biển nhôm gắn ở độ cao 1,5m giúp người dân quét và báo sự cố ngay tại chỗ.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-amber-700 dark:text-amber-300 font-mono">03</span>
                <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-300" />
              </div>
              <h3 className="text-xs font-bold text-slate-900 dark:text-white">Phân Tích Ảnh Thông Minh</h3>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                AI kiểm tra tán lá, sâu bệnh và dấu hiệu mục ruỗng để cảnh báo sớm nguy cơ gãy đổ.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-emerald-700 dark:text-amber-300 font-mono">04</span>
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              </div>
              <h3 className="text-xs font-bold text-slate-900 dark:text-white">Lưu Trữ Minh Bạch, An Toàn</h3>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                Lịch sử cắt tỉa, chăm sóc được neo mật mã công khai, không thể chỉnh sửa.
              </p>
            </div>
          </div>
        </section>

        <div className="flex items-center justify-between gap-4">
          <div className="w-full md:max-w-[230px] md:-translate-y-12 rounded-2xl p-3.5 sm:p-4 bg-white/85 dark:bg-[#0f1a15]/80 backdrop-blur-xs border border-emerald-900/15 dark:border-amber-400/20 shadow-sm space-y-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-amber-400/15 text-emerald-800 dark:text-amber-300 text-[10px] font-bold uppercase tracking-wider">
              <Sparkles className="w-3 h-3" /> UrbanTree 4.0
            </span>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              GIS · Mã QR · AI · Blockchain
            </h3>
            <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
              Liên thông đồng bộ từ hiện trường đường phố đến hồ sơ kiểm toán bất biến.
            </p>
          </div>
          {renderNodeOrb(2, '03', 'right')}
        </div>
      </div>

      {/* ================= ROW 04: ORB 04 NEAR LEFT EDGE | RIGHT CARD ================= */}
      <div className="relative z-20 grid grid-cols-1 md:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)] items-center gap-5">
        <div className="order-2 md:order-1 flex items-center justify-between gap-4">
          {renderNodeOrb(3, '04', 'left')}
          <div className="w-full md:max-w-[230px] md:-translate-y-[43px] md:translate-x-5 md:ml-auto rounded-2xl p-3.5 sm:p-4 bg-white/85 dark:bg-[#0f1a15]/80 backdrop-blur-xs border border-emerald-900/15 dark:border-amber-400/20 shadow-sm space-y-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-amber-400/15 text-emerald-800 dark:text-amber-300 text-[10px] font-bold uppercase tracking-wider">
              <ClipboardList className="w-3 h-3" /> Chuẩn SOP
            </span>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Giám sát SLA &amp; Ảnh đối chứng
            </h3>
            <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
              Bắt buộc ảnh trước–sau xử lý và ký số On-Chain khi hoàn tất.
            </p>
          </div>
        </div>

        <section className="order-1 md:order-3 md:max-w-[470px] md:mr-auto md:-translate-y-[35px] md:translate-x-5 w-full bg-white dark:bg-[#0c1812] rounded-3xl p-4 sm:p-5 border border-slate-200/90 dark:border-emerald-500/20 shadow-sm">
          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-white/10 text-slate-800 dark:text-slate-200 text-[11px] font-bold border border-slate-200 dark:border-white/15">
              <ClipboardList className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
              <span>QUY TRÌNH CHUẨN CÔNG VỤ (SOP)</span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight leading-snug">
              Quy Trình Xử Lý &amp; Cắt Tỉa Kỹ Thuật Thực Địa
            </h2>
            <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
              Áp dụng cho Ban Quản Lý, Đội Kỹ Thuật Viên (Staff) và Tổ Cơ Động Cắt Tỉa Cây Xanh Đô Thị.
            </p>
            <button
              type="button"
              onClick={() => setIsProcessOpen((prev) => !prev)}
              className="px-3.5 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 border border-slate-200 dark:border-white/20 text-slate-900 dark:text-white font-bold text-xs flex items-center gap-2 cursor-pointer transition-all"
            >
              <span>{isProcessOpen ? 'Thu gọn quy trình' : 'Xem quy trình (4 bước)'}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-emerald-600 dark:text-amber-300 transition-transform duration-300 ${isProcessOpen ? 'rotate-180' : ''
                  }`}
              />
            </button>
          </div>

          <div
            className={`grid transition-[grid-template-rows,opacity] duration-500 ease-in-out ${isProcessOpen ? 'grid-rows-[1fr] opacity-100 pt-3' : 'grid-rows-[0fr] opacity-0'
              }`}
          >
            <div className="overflow-hidden">
              <div className="relative border-l-2 border-emerald-300 dark:border-amber-400/50 ml-3 pl-5 space-y-5 my-1">
                {[
                  {
                    step: 1,
                    tag: 'Bước 1: Tiếp nhận & Phân loại ưu tiên',
                    title: 'Tiếp nhận báo cáo từ Người dân và Tuần tra số',
                    desc: 'Kích hoạt vé sự cố và phân công kỹ thuật viên phụ trách tuyến đường.',
                  },
                  {
                    step: 2,
                    tag: 'Bước 2: Xuất quân & Khảo sát an toàn',
                    title: 'Đội kỹ thuật di chuyển cùng xe thang nâng chuyên dụng',
                    desc: 'Đặt rào chắn, quét mã QR trên thân cây để kiểm tra lịch sử cắt tỉa.',
                  },
                  {
                    step: 3,
                    tag: 'Bước 3: Thi công & Chụp ảnh đối chứng',
                    title: 'Hạ cành nặng, sát khuẩn vết cắt và chụp ảnh sau xử lý',
                    desc: 'Bắt buộc chụp ảnh hiện trường "SAU KHI XỬ LÝ" để đối chiếu.',
                  },
                  {
                    step: 4,
                    tag: 'Bước 4: Nghiệm thu & Ký số On-Chain',
                    title: 'Ghi nhận nhật ký chăm sóc và neo Smart Contract',
                    desc: 'Tự động băm SHA-256 nội dung và lưu vết bất biến lên Blockchain.',
                  },
                ].map((item) => (
                  <div key={item.step} className="relative">
                    <div className="absolute -left-[29px] top-0 w-5 h-5 rounded-full bg-emerald-600 dark:bg-amber-300 text-white dark:text-slate-950 flex items-center justify-center text-[10px] font-black">
                      {item.step}
                    </div>
                    <span className="text-[11px] font-bold text-emerald-700 dark:text-amber-300 uppercase">
                      {item.tag}
                    </span>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">{item.title}</h4>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* ================= ROW 05: LEFT CARD | ORB 05 NEAR RIGHT EDGE ================= */}
      <div className="relative z-20 grid grid-cols-1 md:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)] items-center gap-5">
        <section className="md:max-w-[470px] md:-translate-y-12 md:-translate-x-10 w-full bg-white dark:bg-[#0c1812] rounded-3xl p-5 border border-slate-200/90 dark:border-emerald-500/20 shadow-sm space-y-3">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-300 text-[11px] font-bold border border-emerald-200 dark:border-emerald-500/30">
            <HelpCircle className="w-3 h-3 text-emerald-700 dark:text-emerald-400" />
            <span>HỎI ĐÁP PHỔ BIẾN</span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            Câu Hỏi Thường Gặp Của Người Dân
          </h2>
          <div className="space-y-1.5">
            {faqs.map((faq, idx) => (
              <div
                key={idx}
                className="bg-slate-50/90 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10 overflow-hidden"
              >
                <button
                  onClick={() => setActiveFaq(activeFaq === idx ? null : idx)}
                  className="w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2.5 hover:bg-slate-100/70 dark:hover:bg-white/10 cursor-pointer"
                >
                  <span className="text-[11px] font-bold text-slate-900 dark:text-white leading-snug">{faq.q}</span>
                  <ChevronRight
                    className={`w-3.5 h-3.5 text-emerald-600 dark:text-amber-300 shrink-0 transition-transform ${activeFaq === idx ? 'rotate-90' : ''
                      }`}
                  />
                </button>
                {activeFaq === idx && (
                  <div className="px-3.5 pb-3 pt-1.5 text-[11px] text-slate-700 dark:text-slate-200 leading-relaxed border-t border-slate-200/70 dark:border-white/10">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        <div className="flex items-center justify-between gap-4">
          <div className="w-full md:max-w-[230px] md:-translate-y-12 md:-translate-x-[115px] rounded-2xl p-3.5 sm:p-4 bg-white/85 dark:bg-[#0f1a15]/80 backdrop-blur-xs border border-emerald-900/15 dark:border-amber-400/20 shadow-sm space-y-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-amber-400/15 text-emerald-800 dark:text-amber-300 text-[10px] font-bold uppercase tracking-wider">
              <HelpCircle className="w-3 h-3" /> Hỗ trợ cộng đồng
            </span>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Minh bạch quyền lợi &amp; tra cứu QR
            </h3>
            <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
              Giải đáp nhanh thời gian phản ứng khẩn cấp và cơ chế bảo chứng Blockchain.
            </p>
          </div>
          {renderNodeOrb(4, '05', 'right')}
        </div>
      </div>

      {/* ================= ROW 06: ORB 06 NEAR LEFT EDGE | RIGHT CARD ================= */}
      <div className="relative z-20 grid grid-cols-1 md:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)] items-center gap-5">
        <div className="order-2 md:order-1 flex items-center justify-between gap-4">
          {renderNodeOrb(5, '06', 'left')}
          <div className="w-full md:max-w-[230px] md:-translate-y-6 rounded-2xl p-3.5 sm:p-4 bg-white/85 dark:bg-[#0f1a15]/80 backdrop-blur-xs border border-emerald-900/15 dark:border-amber-400/20 shadow-sm space-y-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-amber-400/15 text-emerald-800 dark:text-amber-300 text-[10px] font-bold uppercase tracking-wider">
              <ShieldCheck className="w-3 h-3" /> SHA-256 Canonical v1
            </span>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Bất biến trên EVM Contract
            </h3>
            <div className="text-[11px] font-mono text-emerald-800 dark:text-amber-300 bg-emerald-50 dark:bg-white/10 px-2.5 py-1 rounded-full border border-emerald-200 dark:border-white/15 font-bold inline-block">
              0x71C8...12C8
            </div>
          </div>
        </div>

        <section className="md:pl-2 order-1 md:order-3 bg-white dark:bg-[#0c1812] rounded-3xl p-6 sm:p-7 border border-slate-200/90 dark:border-emerald-500/20 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Sổ Cái Minh Chứng Blockchain A19 Mới Nhất
              </h3>
            </div>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-white/10">
            {anchors.map((anchor) => (
              <div key={anchor.txHash} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-amber-300 shrink-0" />
                  <span className="font-mono font-bold text-slate-900 dark:text-white truncate">{anchor.recordType}</span>
                  <span className="text-slate-600 dark:text-slate-300 font-mono text-[11px] shrink-0">ID: {anchor.recordId}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300 text-[11px] shrink-0">
                  <span className="font-mono text-emerald-800 dark:text-amber-300 font-semibold" title={anchor.txHash}>
                    {anchor.txHash.slice(0, 12)}...
                  </span>
                  <span>{new Date(anchor.anchoredAt).toLocaleTimeString('vi-VN')}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
