import React, { useState, useEffect } from 'react';
import {
  Trees,
  CheckCircle2,
  AlertTriangle,
  ClipboardList,
  ShieldCheck,
  ArrowRight,
  Plus,
  QrCode,
  MapPin,
  ExternalLink,
  Sparkles,
  Activity,
  Layers,
  Search,
  LogIn,
  Sliders,
  ChevronRight,
  ChevronDown,
  Building2,
  PhoneCall,
  Clock,
  HelpCircle,
  FileCheck2,
  Camera,
  Compass,
  Cpu,
  Database,
  Radio,
  Send,
  Users,
  Shield,
  Zap,
  LocateFixed,
  Navigation,
} from 'lucide-react';
import { storage } from '../db/storage';
import { blockchainService } from '../services/blockchainService';
import { Tree, User } from '../types';
import { calculateHaversineDistance, findNearestTree } from '../utils/treeUtils';
import { CAN_THO_ZONES } from '../utils/zoneUtils';
import { HudBadge } from './common/HudBadge';
import { PerspectiveTiltShowcase } from './common/PerspectiveTiltShowcase';
import { TreeGrowthShowcase } from './common/TreeGrowthShowcase';
import { ScrollSCurveJourney } from './home/ScrollSCurveJourney';

interface HomeLandingViewProps {
  currentUser?: User;
  onOpenMap: () => void;
  onOpenReport: () => void;
  onOpenQrScanner: () => void;
  onOpenAdminDashboard: () => void;
  onOpenLogin: () => void;
  onSelectTree: (tree: Tree) => void;
}

export const HomeLandingView: React.FC<HomeLandingViewProps> = ({
  currentUser,
  onOpenMap,
  onOpenReport,
  onOpenQrScanner,
  onOpenAdminDashboard,
  onOpenLogin,
  onSelectTree,
}) => {
  const stats = storage.getDashboardStats();
  const trees = storage.getTrees();
  const incidents = storage.getIncidents();
  const anchors = blockchainService.getAllAnchors().slice(0, 5);

  const [activeFaq, setActiveFaq] = useState<number | null>(null);
  const [isGuideOpen, setIsGuideOpen] = useState<boolean>(false);
  const [isOrgDetailOpen, setIsOrgDetailOpen] = useState<boolean>(false);
  const [isProcessOpen, setIsProcessOpen] = useState<boolean>(false);

  // 📍 GPS Live Radar States
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [nearestTreeInfo, setNearestTreeInfo] = useState<{ tree: Tree; distanceM: number } | null>(null);
  const [currentZoneName, setCurrentZoneName] = useState<string>('Quận Ninh Kiều (Trung tâm TP)');

  // Auto trigger GPS detection on mount (or fallback gracefully to central Cần Thơ)
  useEffect(() => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          setUserCoords({ lat, lng });

          // Find nearest tree
          const nearest = findNearestTree(lat, lng, trees);
          if (nearest) setNearestTreeInfo(nearest);

          // Identify zone
          if (lat < 10.02) {
            setCurrentZoneName('Quận Cái Răng (Cửa ngõ phía Nam)');
          } else if (lat > 10.05) {
            setCurrentZoneName('Quận Bình Thủy (Vùng Cảng & Sân bay)');
          } else {
            setCurrentZoneName('Quận Ninh Kiều (Đô thị Trung tâm)');
          }
        },
        () => {
          // If denied, fallback to Ninh Kiều coordinate center
          const defaultLat = 10.0355;
          const defaultLng = 105.7825;
          setUserCoords({ lat: defaultLat, lng: defaultLng });
          const nearest = findNearestTree(defaultLat, defaultLng, trees);
          if (nearest) setNearestTreeInfo(nearest);
        },
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 30000 }
      );
    }
  }, [trees]);

  const handleRefreshGps = () => {
    if (!('geolocation' in navigator)) {
      setGpsError('Trình duyệt không hỗ trợ định vị GPS');
      return;
    }
    setIsLocating(true);
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setUserCoords({ lat, lng });

        const nearest = findNearestTree(lat, lng, trees);
        if (nearest) setNearestTreeInfo(nearest);

        if (lat < 10.02) {
          setCurrentZoneName('Quận Cái Răng (Cửa ngõ phía Nam)');
        } else if (lat > 10.05) {
          setCurrentZoneName('Quận Bình Thủy (Vùng Cảng & Sân bay)');
        } else {
          setCurrentZoneName('Quận Ninh Kiều (Đô thị Trung tâm)');
        }
      },
      (err) => {
        setIsLocating(false);
        setGpsError('Không thể lấy tọa độ hiện tại: ' + err.message);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const healthyPercent = stats.totalTrees > 0 ? Math.round((stats.healthyTrees / stats.totalTrees) * 100) : 0;
  // Use nearest tree if GPS located, otherwise fallback to first tree
  const sampleTree = nearestTreeInfo ? nearestTreeInfo.tree : trees[0] || null;

  const faqs = [
    {
      q: 'Người dân có cần tạo tài khoản hoặc đăng nhập để báo cáo cây ngã đổ không?',
      a: 'Hoàn toàn KHÔNG! Để đảm bảo phản ứng nhanh trước giông lốc bão lũ, mọi người dân đều có thể bấm gửi phản ánh ngay hoặc quét mã QR trên thân cây là hệ thống chuyển thẳng vào form báo cáo sự cố có định vị GPS, không đòi hỏi mật khẩu hay đăng nhập.',
    },
    {
      q: 'Quét mã QR gắn trên thân cây sẽ hiển thị những gì?',
      a: 'Khi quét mã QR bằng camera điện thoại, hệ thống sẽ mở trực tiếp trang thông tin của cây (tên loài, năm trồng, chiều cao, tọa độ) kèm ngay mẫu gửi phản ánh sự cố khẩn cấp cho chính cây đó. Nếu là cán bộ đăng nhập thì sẽ mở trang cập nhật nhật ký chăm sóc.',
    },
    {
      q: 'Thời gian tiếp nhận và xử lý sự cố nguy hiểm là bao lâu?',
      a: 'Với các sự cố ở mức NGUY CẤP (CRITICAL) như cây bật gốc, nghiêng trên 15 độ, cành lớn vướng lưới điện sinh hoạt, đội phản ứng nhanh đô thị sẽ có mặt tại hiện trường trong vòng 60-120 phút kể từ khi tiếp nhận.',
    },
    {
      q: 'Tại sao lại cần công nghệ Blockchain để quản lý cây xanh?',
      a: 'Blockchain (Chuẩn SHA-256 Canonical JSON v1) giúp lưu trữ lịch sử cắt tỉa cành, nhật ký chăm sóc và biên bản giải quyết sự cố một cách bất biến, không thể bị xóa sửa hay làm giả, đảm bảo tính minh bạch tài chính và an toàn sinh thái cho ngân sách đô thị.',
    },
    {
      q: 'Cán bộ và Kỹ thuật viên đăng nhập vào hệ thống ở đâu?',
      a: 'Cán bộ quản trị và Kỹ thuật viên bấm vào nút "Đăng nhập Cán bộ" ở góc trên cùng bên phải hoặc nút "Vào Dashboard Quản Trị". Sau khi xác thực, hệ thống sẽ mở toàn bộ phân hệ điều hành, thêm cây, ghi chăm sóc và kiểm toán On-Chain.',
    },
  ];

  return (
    <div className="space-y-16 animate-fade-in pb-20">
      {/* 🌟 1. HERO SECTION - PUBLIC PORTAL */}
      <div className="flex flex-col items-center text-center pt-4 sm:pt-8 px-2 sm:px-6 max-w-4xl mx-auto space-y-4 sm:space-y-6">
        {/* Automark HUD Corner-dot Tagline Badge */}
        <HudBadge label="CỔNG THÔNG TIN CÂY XANH ĐÔ THỊ THÔNG MINH TP. CẦN THƠ" />

          {/* Hero Headline */}
          <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold uppercase tracking-tight text-slate-900 dark:text-slate-50 leading-[1.2]">
            SỐ HÓA CÂY XANH
            <br />
            KIẾN TẠO{' '}
            <span className="text-emerald-600 dark:text-emerald-400 bg-gradient-to-r from-emerald-600 to-teal-500 dark:from-emerald-400 dark:to-teal-300 bg-clip-text text-transparent">
              ĐÔ THỊ XANH
            </span>{' '}
            BỀN VỮNG
          </h1>

          {/* Subtitle */}
          <p className="text-sm sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
            Bản đồ cây xanh Cần Thơ: quét mã QR xem thông tin, <strong className="text-emerald-700 dark:text-emerald-400">báo sự cố nhanh</strong> và theo dõi chăm sóc minh bạch.
          </p>

          {/* Action Button Group cho Đại chúng / Người dân */}
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 pt-2">
            {/* 1. Nút mở Bản đồ Cây xanh */}
            <button
              onClick={onOpenMap}
              className="flex items-center gap-2 px-6 py-3.5 rounded-full bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600 text-white dark:text-slate-950 font-bold text-xs sm:text-sm transition-all shadow-lg shadow-emerald-600/30 dark:shadow-emerald-500/20 active:scale-95 group cursor-pointer"
            >
              <MapPin className="w-4 h-4 text-emerald-200 dark:text-slate-900" />
              <span>Khám Phá Bản Đồ</span>
            </button>

            {/* 2. Nút Báo cáo sự cố người dân (Không cần đăng nhập) */}
            <button
              onClick={onOpenReport}
              className="flex items-center gap-2 px-5 py-3.5 rounded-full bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 text-rose-800 dark:text-rose-200 font-bold text-xs sm:text-sm border border-rose-200 dark:border-rose-500/30 transition-all active:scale-95 cursor-pointer shadow-xs"
            >
              <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              <span>Phản Ánh Sự Cố Cây</span>
            </button>

            {/* 3. Nút Quét QR thân cây */}
            <button
              onClick={onOpenQrScanner}
              className="flex items-center gap-2 px-5 py-3.5 rounded-full bg-white hover:bg-slate-50 dark:bg-[#0c1812] dark:hover:bg-slate-900 text-slate-800 dark:text-slate-200 font-semibold text-xs sm:text-sm border border-slate-200/90 dark:border-emerald-500/30 transition-all shadow-sm shadow-slate-900/5 active:scale-95 cursor-pointer"
            >
              <QrCode className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Quét Mã QR</span>
            </button>
          </div>
        </div>

      {/* 🚀 2. AUTOMARK 3D PERSPECTIVE SCROLL TILT SHOWCASE (TỪ NẰM SANG ĐỨNG) */}
      <PerspectiveTiltShowcase
        urlBarText={userCoords ? `urbantree.cantho.gov.vn/gis/live-radar?lat=${userCoords.lat.toFixed(4)}&lng=${userCoords.lng.toFixed(4)}` : 'urbantree.cantho.gov.vn/gis/live-radar'}
        badgeText={userCoords ? 'RADAR GPS ĐANG KẾT NỐI TRỰC TIẾP' : 'RADAR TRỰC TIẾP GIS CẦN THƠ'}
      >
        <div className="relative min-h-[380px] sm:min-h-[460px] p-4 sm:p-5 lg:p-6 grid grid-cols-1 lg:grid-cols-[255px_minmax(0,1fr)_255px] items-center gap-4 lg:gap-5 bg-gradient-to-br from-emerald-50/70 via-teal-50/30 to-slate-50 dark:from-[#091510] dark:via-[#0c1a14] dark:to-[#070e0a]">
          {/* Background Map Visual Simulation */}
          <div className="absolute inset-0 opacity-25 dark:opacity-20 bg-[radial-gradient(#10b981_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />

          {/* Left Hero Card - Quick Stats tự đổi theo Vùng GPS */}
          <div className="relative z-10 w-full min-w-0 bg-white/95 dark:bg-[#0c1812]/95 backdrop-blur-md p-4 sm:p-5 rounded-2xl border border-emerald-100 dark:border-emerald-500/20 shadow-xl dark:shadow-[0_4px_24px_rgba(0,0,0,0.5)] space-y-3.5 text-left">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-3 w-3 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                </span>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-400">
                  BẢN ĐỒ CÂY
                </span>
              </div>

              <button
                type="button"
                onClick={handleRefreshGps}
                disabled={isLocating}
                title="Cập nhật lại GPS của tôi"
                className="p-1 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-950/80 text-emerald-700 dark:text-emerald-400 transition-colors cursor-pointer"
              >
                <LocateFixed className={`w-3.5 h-3.5 ${isLocating ? 'animate-spin text-amber-500' : ''}`} />
              </button>
            </div>

            <div className="space-y-1">
              <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                <Navigation className="w-3 h-3 shrink-0" />
                <span className="truncate">{currentZoneName}</span>
              </div>
              <div className="text-3xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
                {stats.totalTrees}{' '}
                <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">Cây đang theo dõi</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Độ phủ xanh đạt <strong className="text-slate-900 dark:text-slate-200">{healthyPercent}%</strong> ở mức sinh trưởng tốt.
              </p>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-400">
              <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-4 h-4" />
                {stats.healthyTrees} Khỏe mạnh
              </span>
              <span className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                <AlertTriangle className="w-4 h-4" />
                {stats.activeIncidents} Cần xử lý
              </span>
            </div>

            <button
              onClick={onOpenMap}
              className="w-full py-2.5 px-3 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 font-semibold rounded-xl text-xs flex items-center justify-center gap-1.5 border border-emerald-100 dark:border-emerald-500/30 transition-colors cursor-pointer"
            >
              <span>Xem Bản đồ</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* 🌿 CENTER: LIVING TREE GROWTH ANIMATION (TỪ HẠT MẦM ĐẾN ĐẠI THỤ 4.0) */}
          <div className="relative z-10 min-w-0 flex items-center justify-center py-2 w-full">
            <TreeGrowthShowcase />
          </div>

          {/* Right Hero Card - Tự động đổi sang Cây gần vị trí GPS nhất */}
          {sampleTree && (
            <div className="relative z-10 w-full min-w-0 bg-white/95 dark:bg-[#0c1812]/95 backdrop-blur-md p-4 rounded-2xl border border-emerald-100 dark:border-emerald-500/20 shadow-xl dark:shadow-[0_4px_24px_rgba(0,0,0,0.5)] text-left space-y-3 hidden md:block">
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 text-[10px] font-mono font-bold border border-emerald-200 dark:border-emerald-500/30">
                  {sampleTree.publicCode}
                </span>
                <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold flex items-center gap-1 bg-emerald-50 dark:bg-emerald-950/70 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                  <LocateFixed className="w-3 h-3 text-emerald-600 dark:text-emerald-400 animate-pulse" />
                  {nearestTreeInfo ? `Cách bạn ~${nearestTreeInfo.distanceM}m` : 'Cây mẫu theo GPS'}
                </span>
              </div>

              <div className="w-full h-32 rounded-xl overflow-hidden relative">
                <img
                  src={sampleTree.imageUrl}
                  alt={sampleTree.displayName}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                <div className="absolute bottom-2 left-2 right-2 text-white">
                  <div className="text-xs font-bold truncate">{sampleTree.displayName}</div>
                  <div className="text-[10px] text-emerald-200 truncate">{sampleTree.address}</div>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400">
                <span>Chiều cao: <strong className="text-slate-800 dark:text-slate-200">{sampleTree.heightM}m</strong></span>
                <span>Đường kính: <strong className="text-slate-800 dark:text-slate-200">{sampleTree.diameterCm}cm</strong></span>
              </div>

              <button
                onClick={() => onSelectTree(sampleTree)}
                className="w-full py-2 text-center text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 bg-slate-50 hover:bg-slate-100 dark:bg-slate-900/80 dark:hover:bg-slate-800 border border-slate-100 dark:border-slate-800 rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                <span>Tra cứu chi tiết cây này</span>
              </button>
            </div>
          )}
        </div>
      </PerspectiveTiltShowcase>

      {/* 🌊 HÀNH TRÌNH ĐƯỜNG CONG CHỮ S THEO CUỘN TRANG (2 BÊN SO LE + SÁNG XANH LÁ / TỐI VÀNG) */}
      <ScrollSCurveJourney
        isGuideOpen={isGuideOpen}
        setIsGuideOpen={setIsGuideOpen}
        isOrgDetailOpen={isOrgDetailOpen}
        setIsOrgDetailOpen={setIsOrgDetailOpen}
        isProcessOpen={isProcessOpen}
        setIsProcessOpen={setIsProcessOpen}
        activeFaq={activeFaq}
        setActiveFaq={setActiveFaq}
        faqs={faqs}
        anchors={anchors}
        onOpenReport={onOpenReport}
      />
    </div>
  );
};
