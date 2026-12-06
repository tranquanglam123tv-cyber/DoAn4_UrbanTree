import React, { useState, useMemo, useEffect } from 'react';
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
  Activity,
  Layers,
  Sliders,
  BarChart3,
  TrendingUp,
  Droplets,
  Scissors,
  Sprout,
  Users,
  FileText,
  Printer,
  X,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { storage } from '../db/storage';
import { blockchainService } from '../services/blockchainService';
import { hasPermission, assertPermission } from '../utils/permissionUtils';
import { useEscapeOverlay } from '../hooks/useEscapeOverlay';
import { Tree } from '../types';
import {
  calculateAllometricCarbon,
  getTreeClassification,
  calculateIncidentSLA,
  calculateISATraqRating,
  getTreeGeneralArea,
} from '../utils/treeUtils';

interface DashboardViewProps {
  onNavigate: (tab: string, filterParams?: any) => void;
  onOpenAddTree: () => void;
  onOpenCareModal: (treeId?: string) => void;
  onSelectTree: (tree: Tree) => void;
  onOpenStaffManagement?: () => void;
}

interface WeeklyCareItem {
  day: string;
  label: string;
  dateStr: string;
  count: number;
  watering: number;
  pruning: number;
  fertilizing: number;
  treatment: number;
  mainStreet: string;
}

const HEALTH_LABEL: Record<string, string> = {
  GOOD: 'Khỏe mạnh',
  FAIR: 'Bình thường',
  POOR: 'Kém',
  CRITICAL: 'Nguy cấp',
};

const SEVERITY_LABEL: Record<string, string> = {
  CRITICAL: 'Khẩn cấp',
  HIGH: 'Cao',
  MEDIUM: 'Trung bình',
  LOW: 'Thấp',
};

const STATUS_LABEL: Record<string, string> = {
  RECEIVED: 'Mới tiếp nhận',
  IN_PROGRESS: 'Đang xử lý',
  RESOLVED: 'Đã xong',
  REJECTED: 'Đã hủy',
};

// Khối mầm cây xanh trực quan trên banner hiển thị ảnh tree.png với hiệu ứng ánh sáng dịu và chuyển động
export const GlowingSprout: React.FC = () => {
  return (
    <div className="relative flex items-center justify-center shrink-0 select-none group cursor-pointer my-1">
      {/* Vầng hào quang xanh ngọc tỏa ra dịu nhẹ (glowing ambient aura) */}
      <div className="absolute inset-0 -m-4 bg-emerald-400/25 rounded-full blur-xl animate-pulse pointer-events-none" />
      <div className="absolute inset-0 -m-2 bg-lime-300/15 rounded-full blur-lg pointer-events-none" />

      {/* Mầm cây mượt mà đung đưa nhẹ theo làn gió */}
      <div className="relative z-10 animate-breeze flex items-center justify-center">
        <img
          src="/tree.png"
          alt="Mầm cây đô thị"
          className="w-16 h-16 sm:w-20 sm:h-20 object-contain drop-shadow-[0_4px_14px_rgba(74,222,128,0.45)] transition-transform duration-300 group-hover:scale-110"
        />

        {/* Luồng sáng chéo quét qua mầm cây lặp lại mỗi 3s (Shine/Sweep Effect) */}
        <div className="absolute -inset-2 overflow-hidden pointer-events-none rounded-full">
          <div className="absolute top-0 -inset-full h-full w-1/2 z-20 block transform -skew-x-12 bg-gradient-to-r from-transparent via-white/50 to-transparent opacity-0 animate-shine" />
        </div>
      </div>
    </div>
  );
};

// Thẻ Hiện trạng Sức khỏe: Tính toán 100% động từ dữ liệu cây DB (không hardcode)
interface HealthChartProps {
  trees: Tree[];
  onNavigateDetail?: () => void;
  onNavigateMap?: () => void;
}

export const HealthStatusCard: React.FC<HealthChartProps> = ({
  trees,
  onNavigateDetail,
  onNavigateMap,
}) => {
  const stats = useMemo(() => {
    const total = trees.length;
    const safeTotal = total > 0 ? total : 1;

    const counts = {
      GOOD: trees.filter((t) => t.healthStatus === 'GOOD' || (t as any).health === 'GOOD').length,
      NORMAL: trees.filter(
        (t) =>
          t.healthStatus === 'FAIR' ||
          (t as any).healthStatus === 'NORMAL' ||
          (t as any).health === 'NORMAL' ||
          (t as any).health === 'FAIR'
      ).length,
      POOR: trees.filter((t) => t.healthStatus === 'POOR' || (t as any).health === 'POOR').length,
      CRITICAL: trees.filter((t) => t.healthStatus === 'CRITICAL' || (t as any).health === 'CRITICAL').length,
    };

    return [
      { id: 'GOOD', label: 'Tốt', count: counts.GOOD, percent: total > 0 ? (counts.GOOD / safeTotal) * 100 : 0, color: 'bg-[#00B67A]' },
      { id: 'NORMAL', label: 'Bình thường', count: counts.NORMAL, percent: total > 0 ? (counts.NORMAL / safeTotal) * 100 : 0, color: 'bg-slate-400' },
      { id: 'POOR', label: 'Kém', count: counts.POOR, percent: total > 0 ? (counts.POOR / safeTotal) * 100 : 0, color: 'bg-amber-500' },
      { id: 'CRITICAL', label: 'Nguy cấp', count: counts.CRITICAL, percent: total > 0 ? (counts.CRITICAL / safeTotal) * 100 : 0, color: 'bg-rose-500' },
    ];
  }, [trees]);

  const totalTrees = trees.length;

  return (
    <div className="bg-white dark:bg-[#0c1812] rounded-2xl border border-gray-100 dark:border-emerald-500/20 p-5 shadow-xs flex flex-col justify-between">
      {/* Header */}
      <div>
        <div className="flex justify-between items-start mb-5">
          <div>
            <h3 className="text-[15px] font-bold text-gray-900 dark:text-white leading-tight">Hiện trạng Sức khỏe</h3>
            <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">Phân loại theo tiêu chuẩn kiểm định</p>
          </div>
          {onNavigateDetail && (
            <button
              onClick={onNavigateDetail}
              className="flex items-center text-xs font-medium text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              <span>Chi tiết</span>
              <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
            </button>
          )}
        </div>

        {/* Biểu đồ danh sách trạng thái với thanh tiến trình động */}
        <div className="space-y-4">
          {stats.map((stat) => (
            <div key={stat.id} className="relative">
              <div className="flex justify-between items-end mb-1.5">
                <span className="text-sm text-gray-700 dark:text-slate-300 font-medium">{stat.label}</span>
                <div className="flex items-baseline gap-1.5">
                  <span className={`text-sm font-bold tabular-nums ${stat.count > 0 ? 'text-gray-900 dark:text-white' : 'text-gray-400 dark:text-slate-500'}`}>
                    {stat.count} cây
                  </span>
                  <span className="text-[11px] text-gray-400 dark:text-slate-500 font-medium">({Math.round(stat.percent)}%)</span>
                </div>
              </div>
              {/* Thanh Progress bar: Nếu 0 cây (0%) thì ẩn đi để UI không bị vỡ */}
              <div className="h-1.5 w-full bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden">
                {stat.count > 0 ? (
                  <div
                    className={`h-full rounded-full ${stat.color} transition-all duration-700 ease-out`}
                    style={{ width: `${stat.percent}%` }}
                  />
                ) : (
                  <div className="h-full w-0" />
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Footer */}
      {totalTrees > 0 && (
        <div className="mt-6 pt-4 border-t border-gray-100 dark:border-slate-800 flex justify-between items-center text-xs text-gray-500 dark:text-slate-400">
          <span className="font-medium text-gray-600 dark:text-slate-300">QĐ 1999/QĐ-UBND</span>
          {onNavigateMap && (
            <button
              onClick={onNavigateMap}
              className="flex items-center gap-1 text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Xem trên bản đồ</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  onNavigate,
  onOpenAddTree,
  onOpenCareModal,
  onSelectTree,
  onOpenStaffManagement,
}) => {
  const currentUser = storage.getActiveUser();
  const [dataVersion, setDataVersion] = useState(0);

  // Trạng thái đóng/mở các mục phụ (Mở sẵn Biểu đồ 7 ngày cho Dashboard sinh động)
  const [showEcoSection, setShowEcoSection] = useState(false);
  const [showChartSection, setShowChartSection] = useState(true);
  const [showDetailsSection, setShowDetailsSection] = useState(false);
  const [donutTab, setDonutTab] = useState<'area' | 'traq'>('area');

  useEffect(() => {
    const handleSync = () => setDataVersion((v) => v + 1);
    window.addEventListener('urbantree:care-records-synced', handleSync);
    window.addEventListener('urbantree:work-orders-synced', handleSync);
    window.addEventListener('urbantree:incidents-synced', handleSync);
    window.addEventListener('urbantree:campaign-updated', handleSync);
    return () => {
      window.removeEventListener('urbantree:care-records-synced', handleSync);
      window.removeEventListener('urbantree:work-orders-synced', handleSync);
      window.removeEventListener('urbantree:incidents-synced', handleSync);
      window.removeEventListener('urbantree:campaign-updated', handleSync);
    };
  }, []);

  const trees = storage.getTrees();
  const incidents = storage.getIncidents();
  const careRecords = storage.getCareRecords();
  const stats = useMemo(() => storage.getDashboardStats(), [trees, incidents, careRecords, dataVersion]);
  const anchors = useMemo(() => blockchainService.getAllAnchors().slice(0, 5), []);

  const [activeChartTab, setActiveChartTab] = useState<'timeline' | 'category'>('timeline');
  const [hoveredBar, setHoveredBar] = useState<number | null>(null);
  const [highlightedCategory, setHighlightedCategory] = useState<string | null>(null);
  const [showOfficialReportModal, setShowOfficialReportModal] = useState<boolean>(false);
  const [telemetryData, setTelemetryData] = useState<any>(null);

  useEffect(() => {
    fetch('http://localhost:5001/api/dashboard/maintenance-telemetry')
      .then((r) => r.json())
      .then((json) => {
        if (json.success && json.data) {
          setTelemetryData(json.data);
        }
      })
      .catch((err) => console.warn('Telemetry fetch error:', err));
  }, [dataVersion, careRecords.length]);

  useEscapeOverlay('dashboard-official-report-modal', showOfficialReportModal, () => {
    setShowOfficialReportModal(false);
  });

  const healthyPercent = stats.totalTrees > 0 ? Math.round((stats.healthyTrees / stats.totalTrees) * 100) : 0;

  // 📊 Dữ liệu Biểu đồ Donut: Phân bố theo Quận & Mức rủi ro ISA TRAQ
  const donutData = useMemo(() => {
    const total = Math.max(trees.length, 1);
    if (donutTab === 'area') {
      const counts: Record<string, number> = {};
      for (let i = 0; i < trees.length; i++) {
        const area = getTreeGeneralArea(trees[i]).replace(/\s*\(.*?\)\s*/g, '').trim() || 'Khác';
        counts[area] = (counts[area] || 0) + 1;
      }
      const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
      const palette = ['#10B981', '#0EA5E9', '#8B5CF6', '#F59E0B', '#64748B'];
      const top = sorted.slice(0, 4);
      const restCount = sorted.slice(4).reduce((s, [, c]) => s + c, 0);
      if (restCount > 0) top.push(['Khu vực khác', restCount]);
      return top.map(([label, count], idx) => ({
        label,
        count,
        percent: Math.round((count / total) * 100),
        color: palette[idx % palette.length],
      }));
    }

    const traqCounts = { LOW: 0, MODERATE: 0, HIGH: 0, EXTREME: 0 };
    for (let i = 0; i < trees.length; i++) {
      const r = calculateISATraqRating(trees[i]).rating;
      traqCounts[r] = (traqCounts[r] || 0) + 1;
    }
    return [
      { label: 'An toàn (LOW)', count: traqCounts.LOW, percent: Math.round((traqCounts.LOW / total) * 100), color: '#10B981' },
      { label: 'Trung bình (MODERATE)', count: traqCounts.MODERATE, percent: Math.round((traqCounts.MODERATE / total) * 100), color: '#F59E0B' },
      { label: 'Rủi ro cao (HIGH)', count: traqCounts.HIGH, percent: Math.round((traqCounts.HIGH / total) * 100), color: '#F97316' },
      { label: 'Nguy hiểm (EXTREME)', count: traqCounts.EXTREME, percent: Math.round((traqCounts.EXTREME / total) * 100), color: '#EF4444' },
    ];
  }, [trees, donutTab]);

  const incidentSlaStats = useMemo(() => {
    let onTimeCount = 0;
    let overdueCount = 0;
    let criticalCount = 0;

    incidents.forEach((inc) => {
      if (inc.severity === 'CRITICAL' && inc.status !== 'RESOLVED' && inc.status !== 'REJECTED') {
        criticalCount++;
      }
      const sla = calculateIncidentSLA(inc);
      if (inc.status === 'RESOLVED') {
        if (sla.isOverdue) overdueCount++;
        else onTimeCount++;
      } else if (sla.isOverdue) {
        overdueCount++;
      }
    });

    const total = onTimeCount + overdueCount;
    const rate = total > 0 ? Math.round((onTimeCount / total) * 100) : 100;
    return { onTimeCount, overdueCount, criticalCount, complianceRate: rate };
  }, [incidents]);

  const ecoAllometricStats = useMemo(() => {
    let totalBiomass = 0;
    let totalCo2Year = 0;
    let totalO2Year = 0;
    let type1Count = 0;
    let type2Count = 0;
    let heritageCount = 0;

    trees.forEach((t) => {
      const calc = calculateAllometricCarbon(t);
      totalBiomass += calc.biomassKg;
      totalCo2Year += calc.co2SequestrationKgYear;
      totalO2Year += calc.oxygenProductionKgYear;

      const cls = getTreeClassification(t);
      if (cls.key === 'HERITAGE') heritageCount++;
      else if (cls.key === 'TYPE_2') type2Count++;
      else type1Count++;
    });

    return {
      totalBiomassTon: (totalBiomass / 1000).toFixed(2),
      totalCo2TonYear: (totalCo2Year / 1000).toFixed(2),
      totalO2TonYear: (totalO2Year / 1000).toFixed(2),
      type1Count,
      type2Count,
      heritageCount,
    };
  }, [trees]);

  const weeklyCareData = useMemo<WeeklyCareItem[]>(() => {
    if (telemetryData?.timeline && Array.isArray(telemetryData.timeline)) {
      return telemetryData.timeline.map((d: any) => ({
        day: d.day,
        label: d.label,
        dateStr: d.dateStr,
        count: d.count,
        watering: d.watering,
        pruning: d.pruning,
        fertilizing: d.fertilizing,
        treatment: d.treatment,
        mainStreet: d.mainStreet,
      }));
    }

    const dayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    const fullDayLabels = ['Chủ Nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
    const now = new Date();
    const daysArr = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 86400000);
      const iso = d.toISOString().split('T')[0];
      const dayIdx = d.getDay();
      daysArr.push({
        iso,
        day: dayNames[dayIdx],
        label: fullDayLabels[dayIdx],
        dateStr: `${d.getDate()}/${d.getMonth() + 1}`,
      });
    }

    return daysArr.map((d) => {
      const recordsOnDay = careRecords.filter((c) => ((c as any).actionDate || c.createdAt || '').startsWith(d.iso));
      const watering = recordsOnDay.filter((c) => c.actionType === 'WATERING' || (c.actionType as any) === 'Tưới nước').length;
      const pruning = recordsOnDay.filter((c) => c.actionType === 'PRUNING' || (c.actionType as any) === 'Cắt tỉa').length;
      const fertilizing = recordsOnDay.filter((c) => c.actionType === 'FERTILIZING' || (c.actionType as any) === 'Bón phân').length;
      const treatment = recordsOnDay.filter((c) => c.actionType === 'PEST_CONTROL' || (c.actionType as any) === 'Trị sâu bệnh').length;
      return {
        day: d.day,
        label: d.label,
        dateStr: d.dateStr,
        count: recordsOnDay.length,
        watering,
        pruning,
        fertilizing,
        treatment,
        mainStreet: 'Quận Ninh Kiều, TP. Cần Thơ',
      };
    });
  }, [telemetryData, careRecords]);

  const totalWeeklyCare = useMemo(() => weeklyCareData.reduce((acc, d) => acc + d.count, 0), [weeklyCareData]);
  const maxWeeklyCount = useMemo(() => Math.max(...weeklyCareData.map((d) => d.count), 1), [weeklyCareData]);
  const peakDay = useMemo(
    () => weeklyCareData.reduce((prev, curr) => (curr.count > prev.count ? curr : prev), weeklyCareData[0]),
    [weeklyCareData]
  );

  const actionPercentages = useMemo(() => {
    if (telemetryData?.actionDistribution) {
      return {
        watering: telemetryData.actionDistribution.watering.percent,
        pruning: telemetryData.actionDistribution.pruning.percent,
        fertilizing: telemetryData.actionDistribution.fertilizing.percent,
        treatment: telemetryData.actionDistribution.treatment.percent,
      };
    }
    const total = Math.max(1, totalWeeklyCare);
    const sumWatering = weeklyCareData.reduce((acc, d) => acc + d.watering, 0);
    const sumPruning = weeklyCareData.reduce((acc, d) => acc + d.pruning, 0);
    const sumFert = weeklyCareData.reduce((acc, d) => acc + d.fertilizing, 0);
    const sumTreat = weeklyCareData.reduce((acc, d) => acc + d.treatment, 0);
    return {
      watering: Number(((sumWatering / total) * 100).toFixed(1)),
      pruning: Number(((sumPruning / total) * 100).toFixed(1)),
      fertilizing: Number(((sumFert / total) * 100).toFixed(1)),
      treatment: Number(((sumTreat / total) * 100).toFixed(1)),
    };
  }, [telemetryData, weeklyCareData, totalWeeklyCare]);

  const categoryCareData = useMemo(() => {
    const counts: Record<string, number> = {
      WATERING: 0,
      PRUNING: 0,
      FERTILIZING: 0,
      PEST_CONTROL: 0,
      SURVEY: 0,
      SUPPORT_STAKE: 0,
    };
    careRecords.forEach((c) => {
      counts[c.actionType] = (counts[c.actionType] || 0) + 1;
    });

    const labels: Record<string, { name: string; icon: any }> = {
      WATERING: { name: 'Tưới nước', icon: Droplets },
      PRUNING: { name: 'Cắt tỉa cành', icon: Scissors },
      FERTILIZING: { name: 'Bón phân', icon: Sprout },
      PEST_CONTROL: { name: 'Trị sâu bệnh', icon: AlertTriangle },
      SURVEY: { name: 'Kiểm tra gốc rễ', icon: Activity },
      SUPPORT_STAKE: { name: 'Gia cố cọc chống', icon: ShieldCheck },
    };

    return Object.entries(counts).map(([type, count]) => ({
      type,
      name: labels[type]?.name || type,
      icon: labels[type]?.icon || ClipboardList,
      count,
    }));
  }, [careRecords]);

  return (
    <div className="space-y-6 pb-14">
      {/* 1. Bố cục Bento 2 cột: Banner điều hành (7 cột) + Khối KPI tổng hợp (5 cột) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Cột trái (7/12): Banner Header cân đối chiều cao */}
        <div className="lg:col-span-7 relative overflow-hidden bg-gradient-to-br from-[#113827] via-[#194c36] to-[#235f41] rounded-3xl p-6 text-white shadow-sm flex flex-col justify-between gap-5">
          {/* Hiệu ứng màu loang nhẹ nhàng (ambient mesh blur) */}
          <div className="pointer-events-none absolute -top-10 -left-10 w-52 h-52 rounded-full bg-emerald-400/20 blur-3xl"></div>
          <div className="pointer-events-none absolute -bottom-10 right-10 w-56 h-56 rounded-full bg-emerald-300/15 blur-3xl"></div>

          <div className="relative z-10 flex items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 text-[11px] text-emerald-200 font-medium backdrop-blur-xs border border-white/10">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                <span>Hạ tầng Cây xanh TP. Cần Thơ · Đô thị thông minh</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Hệ thống Giám sát &amp; Quản lý Cây xanh</h1>
              <p className="text-white/80 text-xs sm:text-sm max-w-lg leading-relaxed">
                Định danh mã QR, số hóa nhật ký chăm sóc và bảo chứng toàn vẹn dữ liệu bằng Blockchain EVM.
              </p>
            </div>
            <div className="hidden sm:block shrink-0">
              <GlowingSprout />
            </div>
          </div>

          {/* Cụm nút bấm thao tác */}
          <div className="relative z-10 flex flex-wrap items-center gap-2 pt-1">
            <button
              onClick={onOpenAddTree}
              className="flex items-center justify-center gap-1.5 px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold rounded-xl transition-all active:scale-95 cursor-pointer shadow-sm whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm cây mới</span>
            </button>

            <button
              onClick={() => onOpenCareModal()}
              className="flex items-center justify-center gap-1.5 px-3.5 py-2 bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-medium rounded-xl transition-all active:scale-95 cursor-pointer whitespace-nowrap"
            >
              <ClipboardList className="w-3.5 h-3.5" />
              <span>Ghi chăm sóc</span>
            </button>

            {hasPermission(currentUser, 'EXPORT_REPORT') && (
              <button
                onClick={() => setShowOfficialReportModal(true)}
                title="Xuất báo cáo hành chính A4"
                className="flex items-center justify-center gap-1.5 px-3 py-2 bg-white/10 hover:bg-white/20 text-white/90 border border-white/15 rounded-xl text-xs font-medium transition-all cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Báo cáo A4</span>
              </button>
            )}

            {onOpenStaffManagement && hasPermission(currentUser, 'STAFF_MANAGE') && (
              <button
                onClick={onOpenStaffManagement}
                title="Quản lý nhân sự hiện trường"
                className="flex items-center justify-center p-2 bg-white/10 hover:bg-white/20 text-white/90 border border-white/15 rounded-xl transition-all cursor-pointer"
              >
                <Users className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Cột phải (5/12): Khối KPI 2x2 + 1 thanh Blockchain */}
        <div className="lg:col-span-5 bg-white dark:bg-[#0c1812] rounded-3xl p-4 sm:p-5 shadow-xs border border-gray-100 dark:border-emerald-500/20 flex flex-col justify-between gap-3">
          <div className="grid grid-cols-2 gap-3">
            {/* Tổng cây xanh */}
            <div
              onClick={() => onNavigate('trees', { health: 'ALL' })}
              className="p-3 rounded-2xl bg-slate-50/80 dark:bg-white/5 border border-slate-200/70 dark:border-white/10 cursor-pointer group hover:border-emerald-400/50 transition-colors"
            >
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Tổng cây xanh</span>
                <Trees className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-600 transition-colors" />
              </div>
              <div className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight tabular-nums">
                {stats.totalTrees}
              </div>
              <div className="text-[10px] text-gray-500 dark:text-slate-400 mt-0.5">Đã cấp mã QR</div>
            </div>

            {/* Tỷ lệ xanh tốt */}
            <div
              onClick={() => onNavigate('trees', { health: 'HEALTHY' })}
              className="p-3 rounded-2xl bg-slate-50/80 dark:bg-white/5 border border-slate-200/70 dark:border-white/10 cursor-pointer group hover:border-emerald-400/50 transition-colors"
            >
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Tỷ lệ xanh tốt</span>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              </div>
              <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 tracking-tight tabular-nums">
                {healthyPercent}%
              </div>
              <div className="text-[10px] text-gray-500 dark:text-slate-400 mt-0.5">{stats.healthyTrees} cây tốt</div>
            </div>

            {/* Cây cần chăm sóc */}
            <div
              onClick={() => onNavigate('trees', { health: 'AT_RISK' })}
              className="p-3 rounded-2xl bg-slate-50/80 dark:bg-white/5 border border-slate-200/70 dark:border-white/10 cursor-pointer group hover:border-amber-400/50 transition-colors"
            >
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Cần chăm sóc</span>
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
              </div>
              <div className="text-2xl font-bold text-amber-600 dark:text-amber-400 tracking-tight tabular-nums">
                {stats.atRiskTrees}
              </div>
              <div className="text-[10px] text-gray-500 dark:text-slate-400 mt-0.5">Kém / nguy cấp</div>
            </div>

            {/* Sự cố đang xử lý */}
            <div
              onClick={() => onNavigate('incidents', { status: 'ACTIVE' })}
              className="p-3 rounded-2xl bg-slate-50/80 dark:bg-white/5 border border-slate-200/70 dark:border-white/10 cursor-pointer group hover:border-rose-400/50 transition-colors"
            >
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Sự cố mở</span>
                <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
              </div>
              <div className="text-2xl font-bold text-rose-600 dark:text-rose-400 tracking-tight tabular-nums">
                {stats.activeIncidents}
              </div>
              <div className="text-[10px] text-gray-500 dark:text-slate-400 mt-0.5">Phản ánh dân</div>
            </div>
          </div>

          {/* Thanh Blockchain */}
          <div
            onClick={() => onNavigate('blockchain')}
            className="px-3.5 py-2.5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-500/25 flex items-center justify-between cursor-pointer hover:bg-emerald-100/70 dark:hover:bg-emerald-950/60 transition-colors"
          >
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#347A50] dark:text-emerald-400" />
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">Bản ghi Blockchain</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="text-base font-bold text-slate-900 dark:text-white tabular-nums">{stats.totalAnchors}</span>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                100% SHA-256
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 3 & 4. Middle Row: Hiện trạng Sức khỏe (Bên trái) & Sự cố / Phản ánh (Bên phải - Screenshot 4) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Khối Hiện trạng Sức khỏe: Tính toán dữ liệu 100% ĐỘNG từ DB trees */}
        <HealthStatusCard
          trees={trees}
          onNavigateDetail={() => onNavigate('trees')}
          onNavigateMap={() => onNavigate('map')}
        />

        {/* Khối Sự cố & Phản ánh: Tối giản, chỉ giữ thông tin chính, gọn gàng và đẹp mắt (Screenshot 4) */}
        <div className="lg:col-span-2 bg-white dark:bg-[#0c1812] p-5 rounded-2xl shadow-xs border border-gray-100 dark:border-emerald-500/20 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-[15px] font-bold text-gray-900 dark:text-white leading-tight">Sự cố &amp; Phản ánh</h2>
                <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">Tiếp nhận qua quét mã QR công cộng</p>
              </div>
              <button
                onClick={() => onNavigate('incidents')}
                className="flex items-center text-xs font-medium text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white transition-colors cursor-pointer"
              >
                <span>Tất cả sự cố</span>
                <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </button>
            </div>

            <div className="divide-y divide-gray-100 dark:divide-slate-800">
              {incidents.slice(0, 3).map((incident) => {
                const tree = incident.treeId ? trees.find((t) => t.id === incident.treeId) : null;
                const severity = incident.severity || 'MEDIUM';
                const status = incident.status || 'RECEIVED';

                const sevBadge = severity === 'CRITICAL'
                  ? 'text-rose-600 bg-rose-50 border-rose-200 dark:bg-rose-950/60 dark:text-rose-400 dark:border-rose-900'
                  : severity === 'HIGH'
                  ? 'text-amber-600 bg-amber-50 border-amber-200 dark:bg-amber-950/60 dark:text-amber-400 dark:border-amber-900'
                  : 'text-emerald-600 bg-emerald-50 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-900';

                const dotColor = severity === 'CRITICAL' ? 'bg-rose-500' : severity === 'HIGH' ? 'bg-amber-500' : 'bg-emerald-500';

                const statusText = status === 'RESOLVED'
                  ? 'Đã xử lý'
                  : status === 'IN_PROGRESS'
                  ? 'Đang xử lý'
                  : status === 'RECEIVED'
                  ? 'Mới tiếp nhận'
                  : 'Đã xử lý';

                return (
                  <div key={incident.id} className="py-3.5 first:pt-0 last:pb-0">
                    {/* Dòng tiêu đề: Mức độ pill, Mã sự cố, Trạng thái, Nút Xử lý bên phải */}
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-bold border ${sevBadge}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
                          <span>{severity}</span>
                        </span>
                        <span className="font-mono text-xs text-slate-500 dark:text-slate-400 font-medium">
                          {incident.publicCode}
                        </span>
                        <span className="text-xs text-slate-400">·</span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {statusText}
                        </span>
                      </div>

                      <button
                        onClick={() => onNavigate('incidents', { filterParams: incident.id })}
                        className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white px-2.5 py-1 rounded hover:bg-slate-50 dark:hover:bg-slate-800 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 transition-colors cursor-pointer shrink-0"
                      >
                        Xử lý
                      </button>
                    </div>

                    {/* Nội dung mô tả sự cố */}
                    <p className="text-sm text-gray-800 dark:text-slate-200 mt-2 leading-relaxed">
                      {incident.description}
                    </p>

                    {/* Vị trí địa chỉ và mã cây */}
                    <div className="text-xs text-gray-400 dark:text-slate-500 mt-1.5 flex items-center gap-3">
                      <span className="truncate">{incident.address || 'Góc đường Pasteur - Nguyễn Đình Chiểu,...'}</span>
                      {tree && (
                        <span className="shrink-0">
                          Cây: <strong className="text-gray-700 dark:text-slate-300 font-bold">{tree.publicCode}</strong>
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 5. Cặp Bento 2 cột: Cây Xanh Đô Thị Nổi Bật (7 cột) + Biểu Đồ Donut Phân Bố (5 cột) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 bg-white dark:bg-[#0c1812] rounded-3xl p-5 shadow-xs border border-gray-100 dark:border-emerald-500/20 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-[15px] font-bold text-gray-900 dark:text-white leading-tight">Cây Xanh Đô Thị Nổi Bật</h2>
                <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">Danh mục cây đã cấp mã QR định danh</p>
              </div>
              <button
                onClick={() => onNavigate('trees')}
                className="flex items-center text-xs font-medium text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white transition-colors cursor-pointer"
              >
                <span>Xem danh sách</span>
                <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </button>
            </div>

            <div className="divide-y divide-gray-100 dark:divide-slate-800">
              {trees.slice(0, 4).map((tree) => {
                const health = tree.healthStatus || 'GOOD';
                const badgeStyle = health === 'GOOD'
                  ? 'border-emerald-400/80 text-emerald-600 dark:text-emerald-400 bg-emerald-50/40 dark:bg-emerald-950/30'
                  : health === 'FAIR'
                  ? 'border-slate-300 dark:border-slate-600 text-slate-500 dark:text-slate-400 bg-slate-50/40 dark:bg-slate-900/30'
                  : health === 'POOR'
                  ? 'border-amber-400/80 text-amber-600 dark:text-amber-400 bg-amber-50/40 dark:bg-amber-950/30'
                  : 'border-rose-400/80 text-rose-600 dark:text-rose-400 bg-rose-50/40 dark:bg-rose-950/30';

                return (
                  <div
                    key={tree.id}
                    onClick={() => onSelectTree(tree)}
                    className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50/60 dark:hover:bg-slate-800/40 px-2 rounded-xl transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-slate-100/70 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60 flex items-center justify-center text-slate-400 shrink-0 group-hover:text-emerald-600 group-hover:border-emerald-300 transition-colors">
                        <QrCode className="w-5 h-5" strokeWidth={1.5} />
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2">
                          <span className="font-bold text-gray-900 dark:text-white text-sm font-mono tracking-tight">
                            {tree.publicCode}
                          </span>
                          <span className="text-gray-900 dark:text-slate-200 text-sm font-medium truncate">
                            {tree.displayName || (tree as any).speciesCommon || `Cây xanh #${tree.id.slice(-2)}`}
                          </span>
                        </div>
                        <p className="text-xs text-gray-400 dark:text-slate-500 mt-0.5 truncate max-w-md">
                          {tree.address}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className={`border px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wider ${badgeStyle}`}>
                        {health}
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Cột phải (5/12): Biểu đồ Donut Phân bố Quận / ISA TRAQ */}
        <div className="lg:col-span-5 bg-white dark:bg-[#0c1812] rounded-3xl p-5 shadow-xs border border-gray-100 dark:border-emerald-500/20 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-bold text-gray-900 dark:text-white leading-tight">Phân Bố Tài Sản Cây</h2>
              <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">Trực quan theo địa bàn &amp; rủi ro</p>
            </div>
            <div className="flex items-center p-0.5 rounded-xl bg-slate-100 dark:bg-white/10 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setDonutTab('area')}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                  donutTab === 'area'
                    ? 'bg-white text-emerald-700 shadow-2xs dark:bg-emerald-600 dark:text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Theo Quận
              </button>
              <button
                type="button"
                onClick={() => setDonutTab('traq')}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                  donutTab === 'traq'
                    ? 'bg-white text-emerald-700 shadow-2xs dark:bg-emerald-600 dark:text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                ISA TRAQ
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-5 my-auto">
            {/* Pure SVG Donut */}
            <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                <circle
                  cx="60"
                  cy="60"
                  r="46"
                  fill="none"
                  className="stroke-slate-100 dark:stroke-white/10"
                  strokeWidth="14"
                />
                {(() => {
                  const circ = 2 * Math.PI * 46;
                  const total = Math.max(donutData.reduce((s, d) => s + d.count, 0), 1);
                  let offset = 0;
                  return donutData.map((seg) => {
                    const segLen = (seg.count / total) * circ;
                    const dashOffset = -offset;
                    offset += segLen;
                    if (seg.count === 0) return null;
                    return (
                      <circle
                        key={seg.label}
                        cx="60"
                        cy="60"
                        r="46"
                        fill="none"
                        stroke={seg.color}
                        strokeWidth="14"
                        strokeDasharray={`${Math.max(segLen - 2, 1)} ${circ}`}
                        strokeDashoffset={dashOffset}
                        strokeLinecap="round"
                      />
                    );
                  });
                })()}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                <span className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                  {trees.length.toLocaleString('vi-VN')}
                </span>
                <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">cây xanh</span>
              </div>
            </div>

            {/* Legend */}
            <div className="flex-1 w-full space-y-2">
              {donutData.map((seg) => (
                <div key={seg.label} className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: seg.color }} />
                    <span className="text-slate-700 dark:text-slate-200 font-medium truncate">{seg.label}</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 font-mono text-[11px]">
                    <span className="font-bold text-slate-900 dark:text-white">{seg.count.toLocaleString('vi-VN')}</span>
                    <span className="text-slate-400">({seg.percent}%)</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 4. MỤC THU GỌN 1: PHÂN LOẠI CÂY & LỢI ÍCH MÔI TRƯỜNG */}
      <div className="bento-card dark:bg-[#0c1812] dark:border-emerald-500/20 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowEcoSection(!showEcoSection)}
          className="w-full p-4 sm:p-5 flex items-center justify-between gap-4 text-left hover:bg-slate-50/50 dark:hover:bg-emerald-950/20 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Sprout className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Phân Loại Cây & Lợi Ích Môi Trường</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Cây cổ thụ: {ecoAllometricStats.heritageCount} · Hấp thụ {ecoAllometricStats.totalCo2TonYear} tấn CO₂/năm · Tạo {ecoAllometricStats.totalO2TonYear} tấn Oxy/năm
              </p>
            </div>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-300 ${showEcoSection ? 'rotate-180' : ''}`}
          />
        </button>

        <div className={`grid transition-all duration-300 ease-in-out ${showEcoSection ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
          <div className="overflow-hidden">
            <div className="p-4 sm:p-5 pt-0 border-t border-slate-100 dark:border-slate-800/80 grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8 mt-4">
              {/* Phân loại cây */}
              <div className="space-y-3 md:pr-6 lg:pr-8 md:border-r md:border-slate-200/90 dark:md:border-slate-800/90">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-3.5 bg-purple-500 rounded-full shrink-0" />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Phân loại theo kích thước
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                  <div className="h-full min-h-[96px] p-2.5 sm:p-3 rounded-2xl bg-purple-50/70 dark:bg-purple-950/30 border border-purple-200/70 dark:border-purple-800/50 flex flex-col items-center justify-between text-center transition-all hover:shadow-xs">
                    <div className="text-lg sm:text-xl font-bold text-purple-700 dark:text-purple-300 leading-tight">
                      {ecoAllometricStats.heritageCount}
                    </div>
                    <div className="text-[11px] sm:text-xs font-semibold text-purple-900 dark:text-purple-200 mt-1 leading-tight">
                      Cây cổ thụ
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">
                      Bảo vệ nghiêm ngặt
                    </div>
                  </div>
                  <div className="h-full min-h-[96px] p-2.5 sm:p-3 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/50 flex flex-col items-center justify-between text-center transition-all hover:shadow-xs">
                    <div className="text-lg sm:text-xl font-bold text-emerald-700 dark:text-emerald-300 leading-tight">
                      {ecoAllometricStats.type2Count}
                    </div>
                    <div className="text-[11px] sm:text-xs font-semibold text-emerald-900 dark:text-emerald-200 mt-1 leading-tight">
                      Trưởng thành
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">
                      Cắt tỉa định kỳ
                    </div>
                  </div>
                  <div className="h-full min-h-[96px] p-2.5 sm:p-3 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/70 dark:border-blue-800/50 flex flex-col items-center justify-between text-center transition-all hover:shadow-xs">
                    <div className="text-lg sm:text-xl font-bold text-blue-700 dark:text-blue-300 leading-tight">
                      {ecoAllometricStats.type1Count}
                    </div>
                    <div className="text-[11px] sm:text-xs font-semibold text-blue-900 dark:text-blue-200 mt-1 leading-tight">
                      Mới trồng
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">
                      Chống cọc & tưới
                    </div>
                  </div>
                </div>
              </div>

              {/* Lợi ích môi trường */}
              <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800/80 md:border-t-0 md:pt-0 md:pl-2 lg:pl-4">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-3.5 bg-emerald-500 rounded-full shrink-0" />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Ước tính giá trị sinh thái hàng năm
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                  <div className="h-full min-h-[96px] p-2.5 sm:p-3 rounded-2xl bg-slate-50/90 dark:bg-slate-900/60 border border-slate-200/90 dark:border-slate-800 flex flex-col items-center justify-between text-center transition-all hover:shadow-xs">
                    <div className="text-lg sm:text-xl font-bold text-emerald-700 dark:text-emerald-400 leading-tight">
                      {ecoAllometricStats.totalBiomassTon} <span className="text-xs font-medium">tấn</span>
                    </div>
                    <div className="text-[11px] sm:text-xs font-semibold text-slate-800 dark:text-slate-200 mt-1 leading-tight">
                      Tổng sinh khối
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">
                      Khối lượng gỗ ước tính
                    </div>
                  </div>
                  <div className="h-full min-h-[96px] p-2.5 sm:p-3 rounded-2xl bg-slate-50/90 dark:bg-slate-900/60 border border-slate-200/90 dark:border-slate-800 flex flex-col items-center justify-between text-center transition-all hover:shadow-xs">
                    <div className="text-lg sm:text-xl font-bold text-teal-700 dark:text-teal-400 leading-tight">
                      {ecoAllometricStats.totalCo2TonYear} <span className="text-xs font-medium">tấn</span>
                    </div>
                    <div className="text-[11px] sm:text-xs font-semibold text-slate-800 dark:text-slate-200 mt-1 leading-tight">
                      CO₂ hấp thụ
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">
                      Mỗi năm / cây xanh
                    </div>
                  </div>
                  <div className="h-full min-h-[96px] p-2.5 sm:p-3 rounded-2xl bg-slate-50/90 dark:bg-slate-900/60 border border-slate-200/90 dark:border-slate-800 flex flex-col items-center justify-between text-center transition-all hover:shadow-xs">
                    <div className="text-lg sm:text-xl font-bold text-cyan-700 dark:text-cyan-400 leading-tight">
                      {ecoAllometricStats.totalO2TonYear} <span className="text-xs font-medium">tấn</span>
                    </div>
                    <div className="text-[11px] sm:text-xs font-semibold text-slate-800 dark:text-slate-200 mt-1 leading-tight">
                      Oxy tạo ra
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">
                      Thanh lọc khí quyển
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 5. MỤC THU GỌN 2: BIỂU ĐỒ CHĂM SÓC 7 NGÀY */}
      <div className="bento-card dark:bg-[#0c1812] dark:border-emerald-500/20 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowChartSection(!showChartSection)}
          className="w-full p-4 sm:p-5 flex items-center justify-between gap-4 text-left hover:bg-slate-50/50 dark:hover:bg-emerald-950/20 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <BarChart3 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Biểu Đồ Chăm Sóc 7 Ngày Qua</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tổng {totalWeeklyCare} lượt chăm sóc · Cao điểm: {peakDay?.label} ({peakDay?.count} lượt)
              </p>
            </div>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-300 ${showChartSection ? 'rotate-180' : ''}`}
          />
        </button>

        <div className={`grid transition-all duration-300 ease-in-out ${showChartSection ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
          <div className="overflow-hidden">
            <div className="p-4 sm:p-5 pt-4 border-t border-slate-100 dark:border-slate-800/80 space-y-4">
              {/* Thanh chuyển tab & link sổ chăm sóc */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="bg-slate-100 dark:bg-slate-800 p-1 rounded-lg flex items-center gap-1 text-xs">
                  <button
                    onClick={() => setActiveChartTab('timeline')}
                    className={`px-3 py-1 rounded-md font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${activeChartTab === 'timeline'
                      ? 'bg-white text-emerald-700 dark:bg-emerald-500 dark:text-slate-950'
                      : 'text-slate-600 dark:text-slate-400'
                      }`}
                  >
                    <Activity className="w-3.5 h-3.5" />
                    <span>Theo ngày</span>
                  </button>
                  <button
                    onClick={() => setActiveChartTab('category')}
                    className={`px-3 py-1 rounded-md font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${activeChartTab === 'category'
                      ? 'bg-white text-emerald-700 dark:bg-emerald-500 dark:text-slate-950'
                      : 'text-slate-600 dark:text-slate-400'
                      }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>Theo công việc</span>
                  </button>
                </div>

                <button
                  onClick={() => onNavigate('care')}
                  className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <span>Xem sổ chăm sóc</span>
                </button>
              </div>

              {activeChartTab === 'timeline' ? (
                <div className="space-y-4">
                  {/* Bộ lọc đơn giản */}
                  <div className="flex items-center gap-1.5 flex-wrap text-xs">
                    {[
                      { key: null, label: 'Tất cả', dot: '' },
                      { key: 'watering', label: `Tưới nước (${actionPercentages.watering}%)`, dot: 'bg-cyan-400' },
                      { key: 'pruning', label: `Cắt tỉa (${actionPercentages.pruning}%)`, dot: 'bg-emerald-500' },
                      { key: 'fertilizing', label: `Bón phân (${actionPercentages.fertilizing}%)`, dot: 'bg-lime-500' },
                      { key: 'treatment', label: `Trị sâu bệnh (${actionPercentages.treatment}%)`, dot: 'bg-amber-500' },
                    ].map((f) => (
                      <button
                        key={String(f.key)}
                        onClick={() => setHighlightedCategory(highlightedCategory === f.key ? null : f.key)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer border flex items-center gap-1.5 ${highlightedCategory === f.key
                          ? 'bg-emerald-600 text-white border-emerald-600 dark:bg-emerald-500 dark:text-slate-950'
                          : 'bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-800/60 dark:text-slate-300 dark:border-slate-700'
                          }`}
                      >
                        {f.dot && <span className={`w-2 h-2 rounded-full ${f.dot}`} />}
                        <span>{f.label}</span>
                      </button>
                    ))}
                  </div>

                  {/* Cột biểu đồ */}
                  <div className="h-48 flex items-end justify-between gap-2 sm:gap-4 px-2 pt-4">
                    {weeklyCareData.map((item, index) => {
                      const totalHeightPercent = Math.min(100, Math.max(12, Math.round((item.count / maxWeeklyCount) * 100)));
                      const isHovered = hoveredBar === index;
                      const safeCount = Math.max(1, item.count);
                      const waterH = (item.watering / safeCount) * 100;
                      const pruneH = (item.pruning / safeCount) * 100;
                      const fertH = (item.fertilizing / safeCount) * 100;
                      const treatH = (item.treatment / safeCount) * 100;

                      return (
                        <div
                          key={item.day}
                          className="flex-1 flex flex-col items-center gap-1.5 cursor-pointer relative"
                          onMouseEnter={() => setHoveredBar(index)}
                          onMouseLeave={() => setHoveredBar(null)}
                        >
                          {isHovered && (
                            <div className="absolute -top-24 z-20 w-44 p-2.5 rounded-xl bg-slate-900 text-white text-[11px] shadow-lg pointer-events-none">
                              <div className="font-bold text-emerald-400 mb-1">
                                {item.label} ({item.dateStr}): {item.count} lượt
                              </div>
                              <div className="space-y-0.5 text-[10px] text-slate-300">
                                <div>Tưới nước: {item.watering}</div>
                                <div>Cắt tỉa: {item.pruning}</div>
                                <div>Bón phân: {item.fertilizing}</div>
                                <div>Trị sâu bệnh: {item.treatment}</div>
                              </div>
                            </div>
                          )}

                          <div className="text-[11px] font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                            {item.count}
                          </div>
                          <div className="w-full max-w-[40px] h-32 bg-slate-100 dark:bg-slate-800/60 rounded-lg overflow-hidden flex items-end p-0.5">
                            <div className="w-full rounded-md overflow-hidden flex flex-col justify-end" style={{ height: `${totalHeightPercent}%` }}>
                              <div style={{ height: `${treatH}%` }} className={`w-full bg-amber-500 ${highlightedCategory && highlightedCategory !== 'treatment' ? 'opacity-25' : ''}`} />
                              <div style={{ height: `${fertH}%` }} className={`w-full bg-lime-500 ${highlightedCategory && highlightedCategory !== 'fertilizing' ? 'opacity-25' : ''}`} />
                              <div style={{ height: `${pruneH}%` }} className={`w-full bg-emerald-500 ${highlightedCategory && highlightedCategory !== 'pruning' ? 'opacity-25' : ''}`} />
                              <div style={{ height: `${waterH}%` }} className={`w-full bg-cyan-500 ${highlightedCategory && highlightedCategory !== 'watering' ? 'opacity-25' : ''}`} />
                            </div>
                          </div>

                          <div className="text-center">
                            <div className="text-xs font-bold text-slate-700 dark:text-slate-300">{item.day}</div>
                            <div className="text-[10px] text-slate-400">{item.count} lượt</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {categoryCareData.map((cat) => {
                    const CatIcon = cat.icon;
                    return (
                      <div key={cat.type} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200/70 dark:border-slate-800 flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <CatIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">{cat.name}</span>
                        </div>
                        <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">{cat.count} lượt</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 6. MỤC THU GỌN 3: CÂY TIÊU BIỂU & LỊCH SỬ XÁC THỰC DỮ LIỆU */}
      <div className="bento-card dark:bg-[#0c1812] dark:border-emerald-500/20 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowDetailsSection(!showDetailsSection)}
          className="w-full p-4 sm:p-5 flex items-center justify-between gap-4 text-left hover:bg-slate-50/50 dark:hover:bg-emerald-950/20 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Cây Xanh Tiêu Biểu & Lịch Sử Xác Thực</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Xem nhanh danh sách cây gần đây và nhật ký lưu trữ chống sửa đổi
              </p>
            </div>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-300 ${showDetailsSection ? 'rotate-180' : ''}`}
          />
        </button>

        <div className={`grid transition-all duration-300 ease-in-out ${showDetailsSection ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
          <div className="overflow-hidden">
            <div className="p-4 sm:p-5 pt-4 border-t border-slate-100 dark:border-slate-800/80 grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6 lg:gap-8">
              {/* BẢNG 1: CÂY TIÊU BIỂU (BENTO PANEL RIÊNG BIỆT) */}
              <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/80 dark:bg-slate-900/40 border border-slate-200/90 dark:border-slate-800 space-y-3.5 shadow-2xs">
                <div className="flex items-center justify-between pb-3 border-b border-slate-200/80 dark:border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-emerald-100/80 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <Trees className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                        Cây xanh tiêu biểu
                      </h3>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">Hồ sơ cá thể cây gần đây</p>
                    </div>
                  </div>
                  <button
                    onClick={() => onNavigate('trees')}
                    className="text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 flex items-center gap-1 hover:underline cursor-pointer"
                  >
                    <span>Xem tất cả</span>

                  </button>
                </div>
                <div className="space-y-2">
                  {trees.slice(0, 4).map((tree) => (
                    <div
                      key={tree.id}
                      onClick={() => onSelectTree(tree)}
                      className="p-3 rounded-xl bg-white dark:bg-[#0c1812] border border-slate-200/80 hover:border-emerald-400 dark:border-slate-800/90 dark:hover:border-emerald-500/50 shadow-2xs transition-all cursor-pointer flex items-center justify-between gap-3 group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-7 h-7 rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                          <QrCode className="w-3.5 h-3.5" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">
                            <span className="font-mono text-emerald-700 dark:text-emerald-400 mr-1.5">{tree.publicCode}</span>
                            {tree.displayName}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{tree.address}</div>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/60 shrink-0">
                        {HEALTH_LABEL[tree.healthStatus] || tree.healthStatus}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* BẢNG 2: LỊCH SỬ XÁC THỰC DỮ LIỆU ON-CHAIN (BENTO PANEL RIÊNG BIỆT) */}
              <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/80 dark:bg-slate-900/40 border border-slate-200/90 dark:border-slate-800 space-y-3.5 shadow-2xs">
                <div className="flex items-center justify-between pb-3 border-b border-slate-200/80 dark:border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-blue-100/80 dark:bg-blue-950/80 text-blue-700 dark:text-blue-400 flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                        Lịch sử xác thực dữ liệu
                      </h3>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">Nhật ký On-Chain SHA-256</p>
                    </div>
                  </div>
                  <button
                    onClick={() => onNavigate('blockchain')}
                    className="text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 flex items-center gap-1 hover:underline cursor-pointer"
                  >
                    <span>Xem sổ cái</span>

                  </button>
                </div>
                <div className="space-y-2">
                  {anchors.map((anchor) => (
                    <div
                      key={anchor.txHash}
                      className="p-3 rounded-xl bg-white dark:bg-[#0c1812] border border-slate-200/80 dark:border-slate-800/90 shadow-2xs text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                          <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{anchor.recordType}</span>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/60 flex items-center gap-1 shrink-0">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                          <span>Đã xác thực</span>
                        </span>
                      </div>
                      <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400 truncate bg-slate-50 dark:bg-slate-900/60 px-2 py-1 rounded-md border border-slate-100 dark:border-slate-800/80">
                        <span className="text-slate-400 select-none mr-1">Mã xác thực:</span>
                        {anchor.payloadHash}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL XUẤT BÁO CÁO A4 (GIỮ NGUYÊN CHỨC NĂNG IN) */}
      {showOfficialReportModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto no-print"
          data-lenis-prevent
        >
          <div className="bg-white dark:bg-[#0c1812] rounded-2xl max-w-3xl w-full max-h-[92vh] shadow-2xl flex flex-col border border-slate-200 dark:border-emerald-500/30 overflow-hidden my-auto">
            <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900/80 shrink-0">
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">Bản In Báo Cáo Sở Xây Dựng TP. Cần Thơ</h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Khổ chuẩn A4</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>In / Lưu PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowOfficialReportModal(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-slate-800 dark:text-slate-200 text-xs print-document" data-lenis-prevent>
              <div className="flex flex-col sm:flex-row justify-between border-b border-slate-300 dark:border-slate-700 pb-3 gap-2">
                <div>
                  <div className="text-[10px] uppercase text-slate-500">ỦY BAN NHÂN DÂN TP. CẦN THƠ</div>
                  <div className="font-bold uppercase">SỞ XÂY DỰNG TP. CẦN THƠ</div>
                </div>
                <div className="sm:text-right">
                  <div className="font-bold uppercase">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
                  <div className="underline text-[11px]">Độc lập - Tự do - Hạnh phúc</div>
                  <div className="text-[10px] italic text-slate-500 mt-0.5">
                    Cần Thơ, ngày {new Date().getDate()} tháng {new Date().getMonth() + 1} năm {new Date().getFullYear()}
                  </div>
                </div>
              </div>

              <h1 className="text-center font-bold text-sm uppercase pt-1">
                BÁO CÁO TỔNG HỢP QUẢN LÝ CÂY XANH ĐÔ THỊ & SỰ CỐ HIỆN TRƯỜNG
              </h1>

              <div className="space-y-1.5">
                <h2 className="font-bold uppercase text-emerald-700 dark:text-emerald-400">I. Phân loại cây xanh (Tổng: {stats.totalTrees} cây)</h2>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2 rounded border border-slate-200 dark:border-slate-700">Mới trồng: <strong>{ecoAllometricStats.type1Count}</strong></div>
                  <div className="p-2 rounded border border-slate-200 dark:border-slate-700">Trưởng thành: <strong>{ecoAllometricStats.type2Count}</strong></div>
                  <div className="p-2 rounded border border-slate-200 dark:border-slate-700">Cổ thụ: <strong>{ecoAllometricStats.heritageCount}</strong></div>
                </div>
              </div>

              <div className="space-y-1.5">
                <h2 className="font-bold uppercase text-emerald-700 dark:text-emerald-400">II. Xử lý sự cố</h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                  <div className="p-2 rounded border border-slate-200 dark:border-slate-700">Tổng sự cố: <strong>{incidents.length}</strong></div>
                  <div className="p-2 rounded border border-slate-200 dark:border-slate-700">Khẩn cấp: <strong>{incidentSlaStats.criticalCount}</strong></div>
                  <div className="p-2 rounded border border-slate-200 dark:border-slate-700">Đúng hạn: <strong>{incidentSlaStats.complianceRate}%</strong></div>
                  <div className="p-2 rounded border border-slate-200 dark:border-slate-700">Đã xong: <strong>{incidents.filter((i) => i.status === 'RESOLVED').length}</strong></div>
                </div>
              </div>

              <div className="space-y-1.5">
                <h2 className="font-bold uppercase text-emerald-700 dark:text-emerald-400">III. Giá trị môi trường ước tính</h2>
                <div className="p-3 rounded bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex flex-wrap justify-between gap-2">
                  <span>Khối lượng gỗ: <strong>{ecoAllometricStats.totalBiomassTon} tấn</strong></span>
                  <span>CO₂ hấp thụ: <strong>{ecoAllometricStats.totalCo2TonYear} tấn/năm</strong></span>
                  <span>Oxy tạo ra: <strong>{ecoAllometricStats.totalO2TonYear} tấn/năm</strong></span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};