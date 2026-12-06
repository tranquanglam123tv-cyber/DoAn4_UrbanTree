import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  Trees,
  Search,
  Filter,
  Plus,
  QrCode,
  ShieldCheck,
  MapPin,
  ExternalLink,
  ClipboardList,
  Edit,
  LayoutGrid,
  List,
  Navigation,
  Radio,
  Layers,
  Sparkles,
  ChevronRight,
  Route,
  CheckCircle2,
  AlertTriangle,
  LocateFixed,
  Cpu,
  Scissors,
  Ruler,
  RefreshCw,
  X,
  Upload,
  SlidersHorizontal,
} from 'lucide-react';
import { Tree, TreeHealthStatus } from '../types';
import { storage } from '../db/storage';
import {
  calculateISATraqRating,
  getTreeCorridor,
  getTreeMilestone,
  getTreeStreetCode,
  getTreeFullDisplayLabel,
  getTreeGeneralArea,
  calculateHaversineDistance,
  findNearestTree,
  STREET_CORRIDORS_LIST,
} from '../utils/treeUtils';
import {
  NATIONAL_PROVINCES,
  getTreeProvinceId,
  getTreeZoneId,
  getZonesByProvince,
} from '../utils/zoneUtils';
import { CorridorWorkOrderModal } from './CorridorWorkOrderModal';

interface TreeListViewProps {
  onSelectTree: (tree: Tree) => void;
  onOpenQrModal: (tree: Tree) => void;
  onOpenAddTree: () => void;
  onOpenImportTrees?: () => void;
  onOpenEditTree: (tree: Tree) => void;
  onOpenCareModal: (treeId: string) => void;
  onOpenPublicView: (tree: Tree) => void;
  initialHealthFilter?: string;
  onOpenMapView?: () => void;
}

export const TreeListView: React.FC<TreeListViewProps> = ({
  onSelectTree,
  onOpenQrModal,
  onOpenAddTree,
  onOpenImportTrees,
  onOpenEditTree,
  onOpenCareModal,
  onOpenPublicView,
  initialHealthFilter,
  onOpenMapView,
}) => {
  const trees = useMemo(() => storage.getTrees(), []);
  const treeTypes = useMemo(() => storage.getTreeTypes(), []);

  // Pre-index spatial/text metadata once per tree list load (O(N) once -> O(1) per filter/search)
  const treeMetaMap = useMemo(() => {
    const map = new Map<string, { provinceId: string; area: string; corridor: string; searchText: string }>();
    for (let i = 0; i < trees.length; i++) {
      const t = trees[i];
      const provinceId = getTreeProvinceId(t);
      const area = getTreeGeneralArea(t);
      const corridor = getTreeCorridor(t);
      const streetCode = getTreeStreetCode(t);
      const milestone = getTreeMilestone(t);
      map.set(t.id, {
        provinceId,
        area,
        corridor,
        searchText: `${t.publicCode} ${t.displayName} ${t.address} ${streetCode} ${corridor} ${milestone}`.toLowerCase(),
      });
    }
    return map;
  }, [trees]);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [jumpPageInput, setJumpPageInput] = useState('');
  const [selectedProvince, setSelectedProvince] = useState<string>('all');
  const [selectedArea, setSelectedArea] = useState<string>('ALL');
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [selectedHealth, setSelectedHealth] = useState<string>(initialHealthFilter || 'ALL');

  useEffect(() => {
    if (initialHealthFilter) {
      setSelectedHealth(initialHealthFilter);
    }
  }, [initialHealthFilter]);
  const [selectedCorridorFilter, setSelectedCorridorFilter] = useState<string>('ALL');
  // 📏🌲✂️ Bộ lọc lâm sinh & kỹ thuật cây xanh
  const [selectedHeight, setSelectedHeight] = useState<string>('ALL');
  const [selectedDiameter, setSelectedDiameter] = useState<string>('ALL');
  const [selectedPruning, setSelectedPruning] = useState<string>('ALL');
  // ⚡ Ma trận ISA TRAQ, góc nghiêng & độ rỗng thân
  const [selectedTraq, setSelectedTraq] = useState<string>('ALL');
  const [selectedTilt, setSelectedTilt] = useState<string>('ALL');
  const [selectedHollow, setSelectedHollow] = useState<string>('ALL');
  const [showTechFilters, setShowTechFilters] = useState<boolean>(false);
  const activeTechFilterCount = [
    selectedType,
    selectedHealth,
    selectedHeight,
    selectedDiameter,
    selectedPruning,
    selectedTraq,
    selectedTilt,
    selectedHollow,
  ].filter((v) => v !== 'ALL').length;
  const [workOrderCorridor, setWorkOrderCorridor] = useState<string | null>(null);
  const currentUser = storage.getActiveUser();

  // 📱 Mobile-First Responsive View Mode (FIX-03)
  const [viewMode, setViewMode] = useState<'grid' | 'table' | 'corridor'>(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      return 'grid';
    }
    return 'table';
  });

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) {
        setViewMode((current) => (current === 'table' ? 'grid' : current));
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // 🔄 Quản lý phiên bản lịch sử chăm sóc và phản hồi Realtime
  const [careRecordsVersion, setCareRecordsVersion] = useState(0);
  useEffect(() => {
    const onSynced = () => setCareRecordsVersion((v) => v + 1);
    window.addEventListener('urbantree:care-records-synced', onSynced);
    window.addEventListener('urbantree:work-orders-synced', onSynced);
    window.addEventListener('urbantree:data-loaded', onSynced);
    return () => {
      window.removeEventListener('urbantree:care-records-synced', onSynced);
      window.removeEventListener('urbantree:work-orders-synced', onSynced);
      window.removeEventListener('urbantree:data-loaded', onSynced);
    };
  }, []);

  // Lấy danh sách lịch sử chăm sóc để xác định ngày chưa cắt tỉa
  const careRecords = useMemo(() => storage.getCareRecords(), [careRecordsVersion]);

  // Map treeId -> số ngày trôi qua kể từ lần cắt tỉa cành (PRUNING) gần nhất
  const treePruningDaysMap = useMemo(() => {
    const map = new Map<string, number>();
    const now = Date.now();
    careRecords.forEach((c: any) => {
      const action = c.actionType || c.action_type || '';
      const isPruning = action === 'PRUNING' || action === 'Cắt tỉa' || action === 'PRUNE';
      const dateStr = c.performedAt || c.performed_at || c.action_date || c.created_at;
      if (isPruning && dateStr) {
        const time = new Date(dateStr).getTime();
        if (!isNaN(time)) {
          const days = Math.max(0, Math.floor((now - time) / (24 * 60 * 60 * 1000)));
          const keys = [c.treeId, c.treeCode, c.tree_id, c.tree_code].filter(Boolean);
          keys.forEach((k) => {
            const strKey = String(k).toLowerCase();
            const currentMinDays = map.get(strKey);
            if (currentMinDays === undefined || days < currentMinDays) {
              map.set(strKey, days);
            }
          });
        }
      }
    });
    return map;
  }, [careRecords]);

  // Helper tra cứu số ngày chưa cắt tỉa theo nhiều khóa định danh
  const getTreePruningDays = useCallback(
    (tree: Tree): number | undefined => {
      const keys = [
        tree.id?.toLowerCase(),
        tree.publicCode?.toLowerCase(),
        tree.streetCode?.toLowerCase(),
        tree.id?.replace('tree-db-', ''),
        tree.id?.replace('tree-', ''),
      ].filter(Boolean);
      for (const k of keys) {
        if (k && treePruningDaysMap.has(k)) {
          return treePruningDaysMap.get(k);
        }
      }
      return undefined;
    },
    [treePruningDaysMap]
  );

  // ⚡ Debounce 300ms: Tối ưu chống đơ lag khi tìm kiếm trên tập 5,000+ cây
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Pagination State (Tối ưu DOM không quá tải: 30 / 60 / 100 cây/trang)
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(30);

  // GPS Radar State
  const [isScanningGps, setIsScanningGps] = useState(false);
  const [radarNearestTree, setRadarNearestTree] = useState<{ tree: Tree; distanceM: number } | null>(null);
  const [radarUserLocation, setRadarUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [radarToast, setRadarToast] = useState<string | null>(null);

  // 🌐 Cây theo Tỉnh / Thành phố
  const provinceTrees = useMemo(() => {
    if (selectedProvince === 'all') return trees;
    return trees.filter((t) => treeMetaMap.get(t.id)?.provinceId === selectedProvince);
  }, [trees, treeMetaMap, selectedProvince]);

  // 🗺️ Danh sách Địa phương / Khu vực tổng quát (Quận Ninh Kiều, Cái Răng, Bình Thủy, Đà Nẵng...)
  const availableAreas = useMemo(() => {
    const counts: { [area: string]: number } = {};
    provinceTrees.forEach((t) => {
      const a = treeMetaMap.get(t.id)?.area || getTreeGeneralArea(t);
      counts[a] = (counts[a] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [provinceTrees, treeMetaMap]);

  // 🛣️ Danh sách Tuyến đường / Dãy cây theo khu vực đang chọn
  const availableCorridors = useMemo(() => {
    const counts: { [corridor: string]: number } = {};
    provinceTrees.forEach((t) => {
      const meta = treeMetaMap.get(t.id);
      const a = meta?.area || getTreeGeneralArea(t);
      if (selectedArea !== 'ALL' && a !== selectedArea) return;
      const c = meta?.corridor || getTreeCorridor(t);
      counts[c] = (counts[c] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [provinceTrees, treeMetaMap, selectedArea]);

  // Reset trang về 1 khi bất kỳ bộ lọc nào thay đổi
  useEffect(() => {
    setCurrentPage(1);
  }, [
    debouncedSearch,
    selectedProvince,
    selectedArea,
    selectedCorridorFilter,
    selectedType,
    selectedHealth,
    selectedHeight,
    selectedDiameter,
    selectedPruning,
    selectedTraq,
    selectedTilt,
    selectedHollow,
    viewMode,
  ]);

  // Filtered Trees (Tối ưu Fast-Path Short Circuit: kiểm tra thuộc tính trực tiếp trước khi tính toán chuỗi)
  const filteredTrees = useMemo(() => {
    const searchLower = debouncedSearch.toLowerCase().trim();

    return provinceTrees.filter((tree) => {
      // 1. Fast checks (Direct property match O(1) + Presets for Dashboard drill-down)
      if (selectedHealth === 'HEALTHY') {
        if (tree.healthStatus !== 'GOOD' && tree.healthStatus !== 'FAIR') return false;
      } else if (selectedHealth === 'AT_RISK') {
        if (tree.healthStatus !== 'POOR' && tree.healthStatus !== 'CRITICAL') return false;
      } else if (selectedHealth !== 'ALL' && tree.healthStatus !== selectedHealth) {
        return false;
      }
      if (selectedType !== 'ALL' && tree.treeTypeId !== selectedType) return false;

      // 1.1 ISA TRAQ Risk Rating
      if (selectedTraq !== 'ALL') {
        const traq = calculateISATraqRating(tree);
        if (traq.rating !== selectedTraq) return false;
      }

      // 1.2 Độ nghiêng thân cây (tiltAngleDeg)
      if (selectedTilt !== 'ALL') {
        const tilt = tree.tiltAngleDeg ?? 0;
        if (selectedTilt === 'DANGEROUS' && !(tilt >= 15)) return false;
        if (selectedTilt === 'WARNING' && !(tilt >= 8 && tilt < 15)) return false;
        if (selectedTilt === 'SAFE' && !(tilt < 8)) return false;
      }

      // 1.3 Độ rỗng ruột thân cây Arbotom (hollowRatioPercent)
      if (selectedHollow !== 'ALL') {
        const hollow = tree.hollowRatioPercent ?? 0;
        if (selectedHollow === 'HOLLOW' && !(hollow >= 40)) return false;
        if (selectedHollow === 'DECAY' && !(hollow >= 20 && hollow < 40)) return false;
        if (selectedHollow === 'SOLID' && !(hollow < 20)) return false;
      }

      // 2. Chiều cao cây (heightM)
      if (selectedHeight !== 'ALL') {
        const h = tree.heightM ?? 0;
        if (selectedHeight === '<6' && !(h < 6)) return false;
        if (selectedHeight === '6-12' && !(h >= 6 && h <= 12)) return false;
        if (selectedHeight === '12-20' && !(h > 12 && h <= 20)) return false;
        if (selectedHeight === '>20' && !(h > 20)) return false;
      }

      // 3. Độ to thân cây (diameterCm)
      if (selectedDiameter !== 'ALL') {
        const d = tree.diameterCm ?? 0;
        if (selectedDiameter === '<20' && !(d < 20)) return false;
        if (selectedDiameter === '20-50' && !(d >= 20 && d <= 50)) return false;
        if (selectedDiameter === '50-100' && !(d > 50 && d <= 100)) return false;
        if (selectedDiameter === '>100' && !(d > 100)) return false;
      }

      // 4. Ngày chưa cắt tỉa (Pruning)
      if (selectedPruning !== 'ALL') {
        const daysSince = getTreePruningDays(tree); // undefined nếu chưa từng cắt tỉa
        if (selectedPruning === 'NEVER' && daysSince !== undefined) return false;
        if (selectedPruning === '>30' && (daysSince !== undefined && daysSince <= 30)) return false;
        if (selectedPruning === '>60' && (daysSince !== undefined && daysSince <= 60)) return false;
        if (selectedPruning === '>90' && (daysSince !== undefined && daysSince <= 90)) return false;
        if (selectedPruning === '>180' && (daysSince !== undefined && daysSince <= 180)) return false;
        if (selectedPruning === '<=30' && (daysSince === undefined || daysSince > 30)) return false;
      }

      // 5. Area & Corridor checks (O(1) pre-indexed lookup)
      const meta = treeMetaMap.get(tree.id);
      if (selectedArea !== 'ALL' && (meta?.area || getTreeGeneralArea(tree)) !== selectedArea) return false;
      if (selectedCorridorFilter !== 'ALL' && (meta?.corridor || getTreeCorridor(tree)) !== selectedCorridorFilter) return false;

      // 6. Search query check (pre-concatenated lowercase searchText)
      if (!searchLower) return true;
      return (meta?.searchText || '').includes(searchLower);
    });
  }, [
    provinceTrees,
    treeMetaMap,
    debouncedSearch,
    selectedArea,
    selectedCorridorFilter,
    selectedType,
    selectedHealth,
    selectedHeight,
    selectedDiameter,
    selectedPruning,
    selectedTraq,
    selectedTilt,
    selectedHollow,
    treePruningDaysMap,
  ]);

  // Paginated Trees for Grid & Table
  const totalPages = Math.max(1, Math.ceil(filteredTrees.length / pageSize));
  const paginatedTrees = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredTrees.slice(start, start + pageSize);
  }, [filteredTrees, currentPage, pageSize]);

  // Grouped by corridor for 'corridor' view
  const groupedCorridors = useMemo(() => {
    const groups: { [corridorName: string]: Tree[] } = {};

    filteredTrees.forEach((tree) => {
      const c = getTreeCorridor(tree);
      if (!groups[c]) groups[c] = [];
      groups[c].push(tree);
    });

    // Sắp xếp các cây trong từng tuyến theo thứ tự sequenceNumber hoặc streetCode
    Object.keys(groups).forEach((key) => {
      groups[key].sort((a, b) => {
        const seqA = a.sequenceNumber || parseInt(a.publicCode.replace(/\D/g, '') || '0', 10);
        const seqB = b.sequenceNumber || parseInt(b.publicCode.replace(/\D/g, '') || '0', 10);
        return seqA - seqB;
      });
    });

    return groups;
  }, [filteredTrees]);

  // 📍 RADAR GPS AUTO-DETECT FUNCTION
  const handleTriggerGpsRadar = () => {
    setIsScanningGps(true);
    setRadarToast('Đang kết nối vệ tinh GNSS & đo khoảng cách đến các gốc cây xung quanh...');

    const processLocation = (lat: number, lng: number, isSimulated = false) => {
      setRadarUserLocation({ lat, lng });
      const nearest = findNearestTree(lat, lng, trees);

      if (nearest) {
        setRadarNearestTree(nearest);
        const streetCode = getTreeStreetCode(nearest.tree);
        const milestone = getTreeMilestone(nearest.tree);
        setRadarToast(
          `🎯 ĐÃ NHẬN DIỆN CÂY GẦN NHẤT: [${streetCode}] (${nearest.distanceM}m) · ${milestone}`
        );

        // Cuộn đến cây gần nhất nếu có trong DOM
        setTimeout(() => {
          const el = document.getElementById(`tree-card-${nearest.tree.id}`);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }, 300);
      }
      setIsScanningGps(false);
    };

    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          processLocation(pos.coords.latitude, pos.coords.longitude, false);
        },
        (err) => {
          // Fallback sang toạ độ mô phỏng trung tâm Cần Thơ (Đại lộ Hòa Bình: 10.0368° N, 105.7825° E)
          console.warn('GPS permission denied or unavailable, using Can Tho field center simulation:', err);
          processLocation(10.036829, 105.782541, true);
        },
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 10000 }
      );
    } else {
      processLocation(10.036829, 105.782541, true);
    }
  };

  return (
    <div className="space-y-5 animate-fade-in pb-16">
      {/* 📱 Mobile Workspace Segmented Switcher (List ↔ GIS Map) - FIX-01 */}
      {onOpenMapView && (
        <div className="lg:hidden flex items-center p-1 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
          <button
            type="button"
            className="flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 min-h-[44px] bg-white dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 shadow-xs cursor-default"
          >
            <Trees className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>📋 Danh Sách Cây</span>
          </button>
          <button
            type="button"
            onClick={onOpenMapView}
            className="flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 min-h-[44px] text-slate-600 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-emerald-300 active:scale-98 cursor-pointer"
          >
            <MapPin className="w-4 h-4 text-rose-500" />
            <span>🗺️ Bản Đồ GIS</span>
          </button>
        </div>
      )}

      {/* 📡 Radar GPS Notification Banner */}
      {radarToast && (
        <div className="p-3.5 bg-gradient-to-r from-emerald-900 to-teal-900 text-white rounded-2xl border border-emerald-400/50 shadow-xl flex items-center justify-between gap-3 animate-in slide-in-from-top-3 duration-200">
          <div className="flex items-center gap-3">
            <span className="relative flex h-3 w-3 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
            </span>
            <div className="text-xs font-medium">
              <span>{radarToast}</span>
            </div>
          </div>
          {radarNearestTree && (
            <button
              onClick={() => onSelectTree(radarNearestTree.tree)}
              className="px-3 py-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg text-xs shrink-0 cursor-pointer transition-colors shadow-xs"
            >
              Mở cây này
            </button>
          )}
        </div>
      )}

      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-[#174B36] dark:text-[#00FF9D] flex items-center gap-2 tracking-tight">
            <Trees className="w-6 h-6 text-[#347A50] dark:text-emerald-400" />
            <span>Hồ Sơ Cây Xanh &amp; Quản Lý Tuyến Phố</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Quy tắc đặt mã theo Tuyến Phố <strong>[HB-01, 30T4-02]</strong> kèm mốc số nhà &amp; Radar GPS nhận diện chính xác 100%.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* 📍 Radar GPS Quick Trigger */}
          <button
            onClick={handleTriggerGpsRadar}
            disabled={isScanningGps}
            title="Định vị cây gần nhất bằng GPS"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold rounded-xl transition-all shadow-md active:scale-95 cursor-pointer border border-emerald-400/40 whitespace-nowrap shrink-0"
          >
            <LocateFixed className={`w-4 h-4 ${isScanningGps ? 'animate-spin' : 'animate-pulse'}`} />
            <span>{isScanningGps ? 'Đang quét Radar...' : '📍 Radar GPS Cây Gần Nhất'}</span>
          </button>

          {/* View Mode Toggle Switcher */}
          <div className="bg-slate-100 dark:bg-slate-900/90 p-1 rounded-xl inline-flex items-center gap-1 border border-slate-200 dark:border-slate-800 shrink-0">
            <button
              onClick={() => setViewMode('corridor')}
              title="Giao diện Dãy Cây / Tuyến Phố (Khuyên dùng)"
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                viewMode === 'corridor'
                  ? 'bg-white text-emerald-800 shadow-xs dark:bg-[#0c1812] dark:text-[#00FF9D] dark:border dark:border-emerald-500/30'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Route className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Tuyến Phố</span>
            </button>
            <button
              onClick={() => setViewMode('grid')}
              title="Chế độ lưới ô"
              className={`p-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-white text-[#174B36] shadow-xs dark:bg-[#0c1812] dark:text-[#00FF9D] dark:border dark:border-emerald-500/30'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              title="Chế độ bảng dữ liệu"
              className={`p-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-white text-[#174B36] shadow-xs dark:bg-[#0c1812] dark:text-[#00FF9D] dark:border dark:border-emerald-500/30'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>

          {onOpenImportTrees && (
            <button
              onClick={onOpenImportTrees}
              title="Nhập nhanh hàng loạt từ file Excel (.xlsx), CSV hoặc GeoJSON"
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-emerald-50 text-[#174B36] border border-[#174B36]/25 text-xs font-semibold rounded-xl transition-all shadow-2xs dark:bg-white/10 dark:hover:bg-white/15 dark:text-emerald-300 dark:border-emerald-500/30 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Nhập Excel / CSV</span>
            </button>
          )}

          <button
            onClick={onOpenAddTree}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#174B36] hover:bg-[#347A50] text-white text-xs font-semibold rounded-xl transition-all shadow-xs dark:bg-emerald-600 dark:hover:bg-emerald-500 dark:shadow-[0_0_15px_rgba(16,185,129,0.3)] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Thêm cây</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="w-full p-4 bento-card space-y-3 dark:bg-[#0c1812] dark:border-slate-800">
        {/* 🌟 KPI DRILL-DOWN ACTIVE CONTEXT BADGE */}
        {(selectedHealth === 'AT_RISK' || selectedHealth === 'HEALTHY') && (
          <div className="flex items-center justify-between p-2.5 rounded-xl border animate-in fade-in bg-slate-50 dark:bg-slate-900/80 border-slate-200 dark:border-slate-800 text-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-slate-600 dark:text-slate-400">
                Đang xem theo liên kết Dashboard:
              </span>
              {selectedHealth === 'AT_RISK' ? (
                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300 border border-amber-300 dark:border-amber-700 flex items-center gap-1.5 shadow-2xs">
                  <span>⚠️ Cây cần bảo dưỡng &amp; cắt tỉa (POOR &amp; CRITICAL)</span>
                  <span className="font-mono font-black">({filteredTrees.length} cây)</span>
                </span>
              ) : (
                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-[#00FF9D] border border-emerald-300 dark:border-emerald-700 flex items-center gap-1.5 shadow-2xs">
                  <span>🌿 Nhóm cây sinh trưởng tốt (GOOD &amp; FAIR)</span>
                  <span className="font-mono font-black">({filteredTrees.length} cây)</span>
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setSelectedHealth('ALL')}
              className="px-2 py-0.5 rounded-lg text-xs font-bold text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer flex items-center gap-1 transition-colors shrink-0"
              title="Xóa bộ lọc để xem tất cả cây"
            >
              <span>Xóa lọc</span>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* HÀNG 1: TÌM KIẾM & ĐỊA BÀN TUYẾN ĐƯỜNG */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[260px]">
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-2.5" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Tìm theo mã tuyến [HB-01], số nhà mốc, tên cây, đường phố..."
              className="w-full pl-9 pr-8 h-9 text-xs border border-slate-200 dark:border-slate-700/80 rounded-xl focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 bg-slate-50/50 dark:bg-slate-900/90 dark:text-slate-100 dark:placeholder-slate-500 transition-all shadow-2xs"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs font-bold cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>

          {/* Lọc theo Tỉnh / Thành phố */}
          <select
            value={selectedProvince}
            onChange={(e) => {
              setSelectedProvince(e.target.value);
              setSelectedArea('ALL');
              setSelectedCorridorFilter('ALL');
            }}
            className="h-9 pl-3 pr-8.5 text-xs font-semibold border border-slate-200 dark:border-slate-700/80 rounded-xl bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 focus:border-emerald-500 shadow-2xs cursor-pointer shrink-0 min-w-fit whitespace-nowrap custom-select-arrow"
          >
            {NATIONAL_PROVINCES.map((prov) => (
              <option key={prov.id} value={prov.id}>
                {prov.shortName.replace(/^[^\p{L}\p{N}]+/u, '').trim() || prov.shortName}
              </option>
            ))}
          </select>

          {/* Lọc theo Khu Vực / Địa Phương */}
          <select
            value={selectedArea}
            onChange={(e) => {
              setSelectedArea(e.target.value);
              setSelectedCorridorFilter('ALL');
            }}
            className="h-9 pl-3 pr-8.5 text-xs font-semibold border border-slate-200 dark:border-slate-700/80 rounded-xl bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 focus:border-emerald-500 shadow-2xs cursor-pointer shrink-0 min-w-fit whitespace-nowrap custom-select-arrow"
          >
            <option value="ALL">Tất cả địa phương ({availableAreas.length})</option>
            {availableAreas.map(([areaName, count]) => (
              <option key={areaName} value={areaName}>
                {areaName} ({count} cây)
              </option>
            ))}
          </select>

          {/* Lọc theo Tuyến Đường / Công Viên Đô Thị */}
          <select
            value={selectedCorridorFilter}
            onChange={(e) => setSelectedCorridorFilter(e.target.value)}
            className="h-9 pl-3 pr-8.5 text-xs font-medium border border-slate-200 dark:border-slate-700/80 rounded-xl bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 focus:border-emerald-500 shadow-2xs cursor-pointer shrink-0 min-w-fit whitespace-nowrap custom-select-arrow"
          >
              <option value="ALL">
              {selectedArea !== 'ALL' ? `Tất cả tuyến (${selectedArea.split('(')[0].trim()})` : 'Tất cả tuyến đường'} ({availableCorridors.length})
            </option>
            {availableCorridors.map(([cName, count]) => (
              <option key={cName} value={cName}>
                {cName} ({count} cây)
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowTechFilters((prev) => !prev)}
            className={`h-9 px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-all shrink-0 ${
              showTechFilters || activeTechFilterCount > 0
                ? 'bg-emerald-50 border-emerald-500/50 text-emerald-800 dark:bg-emerald-950/60 dark:border-emerald-500/40 dark:text-[#00FF9D]'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 dark:bg-slate-900 dark:border-slate-700/80 dark:text-slate-200'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Bộ lọc kỹ thuật</span>
            {activeTechFilterCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-emerald-600 text-white dark:bg-[#00FF9D] dark:text-slate-950 text-[10px] font-black">
                {activeTechFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* HÀNG 2: BỘ LỌC KỸ THUẬT LÂM SINH (MỞ/ĐÓNG GỌN GÀNG) */}
        {(showTechFilters || activeTechFilterCount > 0) && (
        <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-slate-100 dark:border-slate-800/80">
          {/* 1. Loài cây */}
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className={`h-8 min-w-fit whitespace-nowrap pl-3 pr-8 text-xs rounded-xl border focus:ring-1 focus:ring-emerald-500 cursor-pointer transition-all font-medium custom-select-arrow ${
              selectedType !== 'ALL'
                ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-[#00FF9D] font-bold shadow-2xs'
                : 'border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
            }`}
            title="Lọc theo loài cây"
          >
            <option value="ALL">Tất cả loài cây</option>
            {treeTypes.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>

          {/* 2. Chiều cao */}
          <select
            value={selectedHeight}
            onChange={(e) => setSelectedHeight(e.target.value)}
            className={`h-8 min-w-fit whitespace-nowrap pl-3 pr-8 text-xs rounded-xl border focus:ring-1 focus:ring-emerald-500 cursor-pointer transition-all font-medium custom-select-arrow ${
              selectedHeight !== 'ALL'
                ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-[#00FF9D] font-bold shadow-2xs'
                : 'border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
            }`}
            title="Lọc theo chiều cao cây"
          >
            <option value="ALL">Tất cả chiều cao</option>
            <option value="<6">&lt; 6m (Thấp)</option>
            <option value="6-12">6m - 12m (Trung bình)</option>
            <option value="12-20">12m - 20m (Cao)</option>
            <option value=">20">&gt; 20m (Đại thụ)</option>
          </select>

          {/* 3. Đường kính thân (DBH) */}
          <select
            value={selectedDiameter}
            onChange={(e) => setSelectedDiameter(e.target.value)}
            className={`h-8 min-w-fit whitespace-nowrap pl-3 pr-8 text-xs rounded-xl border focus:ring-1 focus:ring-emerald-500 cursor-pointer transition-all font-medium custom-select-arrow ${
              selectedDiameter !== 'ALL'
                ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-[#00FF9D] font-bold shadow-2xs'
                : 'border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
            }`}
            title="Lọc theo đường kính thân cây"
          >
            <option value="ALL">Tất cả đường kính</option>
            <option value="<20">&lt; 20cm (Mảnh)</option>
            <option value="20-50">20cm - 50cm (Vừa)</option>
            <option value="50-100">50cm - 100cm (Lớn)</option>
            <option value=">100">&gt; 100cm (Cổ thụ)</option>
          </select>

          {/* 4. Sức khỏe */}
          <select
            value={selectedHealth}
            onChange={(e) => setSelectedHealth(e.target.value)}
            className={`h-8 min-w-fit whitespace-nowrap pl-3 pr-8 text-xs rounded-xl border focus:ring-1 focus:ring-emerald-500 cursor-pointer transition-all font-medium custom-select-arrow ${
              selectedHealth === 'AT_RISK'
                ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 font-bold shadow-2xs'
                : selectedHealth === 'HEALTHY'
                ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-[#00FF9D] font-bold shadow-2xs'
                : selectedHealth !== 'ALL'
                ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-bold shadow-2xs'
                : 'border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
            }`}
            title="Lọc theo tình trạng sức khỏe"
          >
            <option value="ALL">Tất cả sức khỏe</option>
            <option value="HEALTHY">Khỏe mạnh (Tốt &amp; Bình thường)</option>
            <option value="AT_RISK">Cần bảo dưỡng (Kém &amp; Nguy cấp)</option>
            <option value="GOOD">Tốt (GOOD)</option>
            <option value="FAIR">Bình thường (FAIR)</option>
            <option value="POOR">Kém (POOR)</option>
            <option value="CRITICAL">Nguy cấp (CRITICAL)</option>
          </select>

          {/* 5. Kỳ cắt tỉa */}
          <select
            value={selectedPruning}
            onChange={(e) => setSelectedPruning(e.target.value)}
            className={`h-8 min-w-fit whitespace-nowrap pl-3 pr-8 text-xs rounded-xl border focus:ring-1 focus:ring-emerald-500 cursor-pointer transition-all font-medium custom-select-arrow ${
              selectedPruning !== 'ALL'
                ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-bold shadow-2xs'
                : 'border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
            }`}
            title="Lọc theo kỳ cắt tỉa"
          >
            <option value="ALL">Tất cả kỳ cắt tỉa</option>
            <option value=">30">Chưa tỉa &gt; 30 ngày</option>
            <option value=">60">Chưa tỉa &gt; 60 ngày</option>
            <option value=">90">Chưa tỉa &gt; 90 ngày</option>
            <option value=">180">Chưa tỉa &gt; 180 ngày (Cần tỉa)</option>
            <option value="NEVER">Chưa từng có hồ sơ tỉa</option>
            <option value="<=30">Đã tỉa gần đây (≤ 30 ngày)</option>
          </select>

          {/* 6. Rủi ro ISA TRAQ */}
          <select
            value={selectedTraq}
            onChange={(e) => setSelectedTraq(e.target.value)}
            className={`h-8 min-w-fit whitespace-nowrap pl-3 pr-8 text-xs rounded-xl border focus:ring-1 focus:ring-emerald-500 cursor-pointer transition-all font-medium custom-select-arrow ${
              selectedTraq !== 'ALL'
                ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 font-bold shadow-2xs'
                : 'border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
            }`}
            title="Lọc theo ma trận rủi ro ISA TRAQ"
          >
            <option value="ALL">Rủi ro ISA TRAQ</option>
            <option value="EXTREME">Nguy hiểm tột cùng (EXTREME)</option>
            <option value="HIGH">Rủi ro cao (HIGH)</option>
            <option value="MODERATE">Trung bình (MODERATE)</option>
            <option value="LOW">An toàn (LOW)</option>
          </select>

          {/* 7. Góc nghiêng thân cây */}
          <select
            value={selectedTilt}
            onChange={(e) => setSelectedTilt(e.target.value)}
            className={`h-8 min-w-fit whitespace-nowrap pl-3 pr-8 text-xs rounded-xl border focus:ring-1 focus:ring-emerald-500 cursor-pointer transition-all font-medium custom-select-arrow ${
              selectedTilt !== 'ALL'
                ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-bold shadow-2xs'
                : 'border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
            }`}
            title="Lọc theo góc nghiêng thân cây"
          >
            <option value="ALL">Góc nghiêng thân</option>
            <option value="DANGEROUS">Nghiêng &ge; 15° (Nguy hiểm)</option>
            <option value="WARNING">Nghiêng 8° - 14° (Cần chú ý)</option>
            <option value="SAFE">Thẳng đứng (&lt; 8°)</option>
          </select>

          {/* 8. Rỗng thân Arbotom */}
          <select
            value={selectedHollow}
            onChange={(e) => setSelectedHollow(e.target.value)}
            className={`h-8 min-w-fit whitespace-nowrap pl-3 pr-8 text-xs rounded-xl border focus:ring-1 focus:ring-emerald-500 cursor-pointer transition-all font-medium custom-select-arrow ${
              selectedHollow !== 'ALL'
                ? 'border-purple-500 bg-purple-50 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300 font-bold shadow-2xs'
                : 'border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
            }`}
            title="Lọc theo độ rỗng thân siêu âm Arbotom"
          >
            <option value="ALL">Rỗng thân Arbotom</option>
            <option value="HOLLOW">Rỗng ruột &ge; 40% (Mục rỗng)</option>
            <option value="DECAY">Chớm thoái hóa (20% - 39%)</option>
            <option value="SOLID">Thân đặc (&lt; 20%)</option>
          </select>
        </div>
        )}

        {/* HÀNG 3: THANH TRẠNG THÁI & NÚT ĐẶT LẠI */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/80 text-xs">
          <div className="flex items-center gap-2">
            {(searchInput ||
              selectedProvince !== 'all' ||
              selectedArea !== 'ALL' ||
              selectedCorridorFilter !== 'ALL' ||
              selectedType !== 'ALL' ||
              selectedHealth !== 'ALL' ||
              selectedHeight !== 'ALL' ||
              selectedDiameter !== 'ALL' ||
              selectedPruning !== 'ALL' ||
              selectedTraq !== 'ALL' ||
              selectedTilt !== 'ALL' ||
              selectedHollow !== 'ALL') ? (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setSelectedProvince('all');
                  setSelectedArea('ALL');
                  setSelectedCorridorFilter('ALL');
                  setSelectedType('ALL');
                  setSelectedHealth('ALL');
                  setSelectedHeight('ALL');
                  setSelectedDiameter('ALL');
                  setSelectedPruning('ALL');
                  setSelectedTraq('ALL');
                  setSelectedTilt('ALL');
                  setSelectedHollow('ALL');
                }}
                className="px-2.5 py-1 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg font-bold flex items-center gap-1.5 transition-colors cursor-pointer border border-rose-200/80 dark:border-rose-900/60 shadow-2xs"
                title="Xóa toàn bộ bộ lọc về mặc định"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Đặt lại bộ lọc</span>
              </button>
            ) : (
              <span className="text-[11px] text-slate-400 dark:text-slate-500">
                Bộ lọc kỹ thuật lâm sinh &amp; an toàn cây
              </span>
            )}
          </div>

          <span className="text-xs text-emerald-700 dark:text-[#00FF9D] font-mono font-bold whitespace-nowrap">
            {filteredTrees.length}/{trees.length} cây
          </span>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 🛣️ VIEW MODE 1: STREET CORRIDOR VIEW (GIAO DIỆN TUYẾN PHỐ / DÃY CÂY)     */}
      {/* ========================================================================= */}
      {filteredTrees.length === 0 ? (
        <div className="p-12 text-center bento-card border-dashed text-slate-400 dark:text-slate-500 text-xs dark:bg-[#0c1812] dark:border-slate-800">
          Không tìm thấy cây xanh nào phù hợp với bộ lọc tìm kiếm.
        </div>
      ) : viewMode === 'corridor' ? (
        <div className="space-y-6">
          {Object.entries(groupedCorridors).map(([corridorName, corridorTrees]) => {
            const firstTree = corridorTrees[0];
            const prefix = getTreeStreetCode(firstTree).split('-')[0] || 'CT';
            const goodCount = corridorTrees.filter((t) => t.healthStatus === 'GOOD').length;
            const criticalCount = corridorTrees.filter(
              (t) => t.healthStatus === 'CRITICAL' || t.healthStatus === 'POOR'
            ).length;

            return (
              <div
                key={corridorName}
                className="bento-card rounded-3xl p-5 sm:p-6 dark:bg-[#0c1812] dark:border-slate-800 space-y-5 shadow-sm"
              >
                {/* Corridor Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800/80 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-400 flex items-center justify-center font-mono font-black text-sm border border-emerald-300 dark:border-emerald-700/60 shadow-xs shrink-0">
                      {prefix}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-lg font-black text-slate-900 dark:text-slate-100 tracking-tight">
                          {corridorName}
                        </h2>
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-mono font-bold text-slate-700 dark:text-slate-300">
                          {prefix}-01 ➔ {prefix}-{String(corridorTrees.length).padStart(2, '0')}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                        <span>Quận Ninh Kiều, Cần Thơ · Đoạn tuyến phân định theo số nhà mốc</span>
                      </p>
                    </div>
                  </div>

                  {/* Corridor Telemetry Badges & Action Buttons */}
                  <div className="flex items-center flex-wrap gap-2">
                    <button
                      onClick={() => setWorkOrderCorridor(corridorName)}
                      className="px-3 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-transform active:scale-95 cursor-pointer"
                      title="Xuất Bảng Kê Danh Mục Cây Khổ A4 Cho Toàn Dãy Tuyến Này"
                    >
                      <ClipboardList className="w-3.5 h-3.5" />
                      <span>Bảng Kê Tuyến (A4)</span>
                    </button>
                    <span className="px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-bold">
                      {corridorTrees.length} Cây Trên Dãy
                    </span>
                    {criticalCount > 0 && (
                      <span className="px-3 py-1 rounded-full bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold animate-pulse">
                        ⚠️ {criticalCount} Cần Duy Tu
                      </span>
                    )}
                  </div>
                </div>

                {/* Linear Sequential Tree Cards Along the Corridor */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {corridorTrees.slice(0, 24).map((tree, idx) => {
                    const streetCode = getTreeStreetCode(tree);
                    const milestone = getTreeMilestone(tree);
                    const treeType = treeTypes.find((t) => t.id === tree.treeTypeId);
                    const isRadarTarget = radarNearestTree?.tree.id === tree.id;

                    return (
                      <div
                        key={tree.id}
                        id={`tree-card-${tree.id}`}
                        onClick={() => onSelectTree(tree)}
                        className={`relative rounded-2xl p-4 bg-slate-50/80 dark:bg-slate-900/60 border transition-all cursor-pointer group flex flex-col justify-between ${
                          isRadarTarget
                            ? 'ring-4 ring-emerald-500 border-emerald-500 dark:ring-emerald-400 shadow-xl dark:shadow-[0_0_25px_rgba(16,185,129,0.3)] bg-emerald-50/50 dark:bg-emerald-950/30'
                            : 'border-slate-200 dark:border-slate-800 hover:border-emerald-400 hover:shadow-md'
                        }`}
                      >
                        {/* Radar Target Pill */}
                        {isRadarTarget && (
                          <div className="absolute -top-2.5 right-3 px-2 py-0.5 rounded-full bg-emerald-600 text-white font-mono text-[9px] font-black tracking-wider uppercase shadow-md flex items-center gap-1 animate-bounce">
                            <Radio className="w-2.5 h-2.5" />
                            <span>CÂY GẦN BẠN NHẤT ({radarNearestTree.distanceM}M)</span>
                          </div>
                        )}

                        <div className="space-y-3">
                          {/* Card Top: Sequential Street Tag + Health */}
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <span className="min-w-[84px] h-6.5 inline-flex items-center justify-center whitespace-nowrap px-2.5 py-0.5 rounded-xl bg-slate-900 text-amber-300 font-mono text-xs font-black tracking-wider shadow-2xs border border-slate-700">
                                [{streetCode}]
                              </span>
                              <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500 font-bold">
                                #{idx + 1}
                              </span>
                            </div>

                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                tree.healthStatus === 'GOOD'
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                                  : tree.healthStatus === 'FAIR'
                                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300 dark:border-amber-800'
                                  : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-300 dark:border-rose-800'
                              }`}
                            >
                              {tree.healthStatus}
                            </span>
                          </div>

                          {/* Tree Name & Biological Type */}
                          <div>
                            <div className="text-sm font-bold text-slate-900 dark:text-slate-100 group-hover:text-emerald-700 dark:group-hover:text-[#00FF9D] transition-colors">
                              {tree.displayName}
                            </div>
                            <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium italic">
                              {treeType?.scientificName || 'Thực vật đô thị'}
                            </div>
                          </div>

                          {/* Milestone House Number Landmark */}
                          <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 space-y-1">
                            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                              <span>CỘT MỐC SỐ NHÀ THỰC ĐỊA:</span>
                            </div>
                            <div className="text-xs font-bold text-slate-800 dark:text-slate-200 leading-tight">
                              {milestone}
                            </div>
                            <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                              GPS: {tree.latitude.toFixed(6)}, {tree.longitude.toFixed(6)}
                            </div>
                          </div>

                          {/* Metrics summary */}
                          <div className="flex items-center justify-between text-[11px] font-mono text-slate-600 dark:text-slate-400 pt-1">
                            <span>Đk: <strong className="text-slate-800 dark:text-slate-200">{tree.diameterCm || 28}cm</strong></span>
                            <span>•</span>
                            <span>Cao: <strong className="text-slate-800 dark:text-slate-200">{tree.heightM || 7.5}m</strong></span>
                            <span>•</span>
                            <span>Trồng: <strong>{tree.plantedAt ? new Date(tree.plantedAt).getFullYear() : 2021}</strong></span>
                          </div>

                          {/* Pruning Telemetry */}
                          {(() => {
                            const daysSincePruned = getTreePruningDays(tree);
                            return (
                              <div className="flex items-center justify-between text-[10px] font-mono pt-1 border-t border-slate-200/50 dark:border-slate-800/60">
                                <span className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                                  <Scissors className="w-3 h-3 text-amber-500 shrink-0" />
                                  <span>Kỳ cắt tỉa cành:</span>
                                </span>
                                <span
                                  className={`font-semibold ${
                                    daysSincePruned === undefined || daysSincePruned > 180
                                      ? 'text-amber-600 dark:text-amber-400'
                                      : 'text-emerald-600 dark:text-emerald-400'
                                  }`}
                                >
                                  {daysSincePruned !== undefined
                                    ? `${daysSincePruned} ngày trước`
                                    : 'Chưa có hồ sơ tỉa'}
                                </span>
                              </div>
                            );
                          })()}

                          {/* Lâm sinh thực địa & ISA TRAQ Telemetry */}
                          {(() => {
                            const traq = calculateISATraqRating(tree);
                            return (
                              <div className="flex items-center justify-between text-[10px] font-mono pt-1 border-t border-slate-200/50 dark:border-slate-800/60">
                                <span className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                                  <span>Nghiêng: <strong className={tree.tiltAngleDeg && tree.tiltAngleDeg >= 15 ? 'text-rose-600 font-bold' : 'text-slate-700 dark:text-slate-300'}>{tree.tiltAngleDeg ?? 0}°</strong></span>
                                  <span>·</span>
                                  <span>Rỗng: <strong className={tree.hollowRatioPercent && tree.hollowRatioPercent >= 40 ? 'text-rose-600 font-bold' : 'text-slate-700 dark:text-slate-300'}>{tree.hollowRatioPercent ?? 0}%</strong></span>
                                </span>
                                <span className={`px-1.5 py-0.2 rounded font-bold uppercase ${
                                  traq.rating === 'EXTREME'
                                    ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300'
                                    : traq.rating === 'HIGH'
                                    ? 'bg-orange-100 text-orange-800 dark:bg-orange-950/80 dark:text-orange-300'
                                    : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300'
                                }`}>
                                  ISA: {traq.rating}
                                </span>
                              </div>
                            );
                          })()}
                        </div>

                        {/* Action buttons on card footer */}
                        <div className="flex items-center justify-between pt-3 mt-3 border-t border-slate-200/70 dark:border-slate-800">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenQrModal(tree);
                            }}
                            className="text-xs text-[#174B36] dark:text-emerald-400 font-semibold flex items-center gap-1 hover:underline cursor-pointer"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                            <span>Biển số nhôm</span>
                          </button>

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenCareModal(tree.id);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <ClipboardList className="w-3 h-3" />
                            <span>Chăm sóc</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {corridorTrees.length > 24 && (
                  <div className="mt-4 p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <span className="text-slate-600 dark:text-slate-300">
                      ⚡ Đang hiển thị 24 cây tiêu biểu (Tuyến này có tổng cộng <strong>{corridorTrees.length}</strong> cây).
                    </span>
                    <button
                      onClick={() => {
                        setSelectedCorridorFilter(corridorName);
                        setViewMode('grid');
                      }}
                      className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer transition-colors shadow-2xs self-start sm:self-auto"
                    >
                      Xem toàn bộ {corridorTrees.length} cây trên tuyến này →
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : viewMode === 'grid' ? (
        /* ========================================================================= */
        /* 📦 VIEW MODE 2: BENTO GRID VIEW                                           */
        /* ========================================================================= */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {paginatedTrees.map((tree) => {
            const treeType = treeTypes.find((t) => t.id === tree.treeTypeId);
            const streetCode = getTreeStreetCode(tree);
            const milestone = getTreeMilestone(tree);
            const corridor = getTreeCorridor(tree);
            const isRadarTarget = radarNearestTree?.tree.id === tree.id;

            return (
              <div
                key={tree.id}
                id={`tree-card-${tree.id}`}
                className={`bento-card overflow-hidden flex flex-col justify-between group cursor-pointer dark:bg-[#0c1812] dark:border-slate-800 transition-all ${
                  isRadarTarget
                    ? 'ring-4 ring-emerald-500 border-emerald-500 shadow-2xl dark:shadow-[0_0_25px_rgba(16,185,129,0.3)]'
                    : 'dark:hover:border-emerald-500/40 dark:hover:shadow-[0_0_20px_rgba(16,185,129,0.15)]'
                }`}
                onClick={() => onSelectTree(tree)}
              >
                <div>
                  {/* Card Image Banner */}
                  <div className="h-44 bg-slate-100 dark:bg-slate-900 relative overflow-hidden">
                    <img
                      src={
                        tree.imageUrl ||
                        'https://images.unsplash.com/photo-1542273917363-3b1817f69a2d?auto=format&fit=crop&w=600&q=80'
                      }
                      alt={tree.displayName}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />

                    {/* Dual Code Badge: [HB-01] + TREE-001 */}
                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                      <span className="min-w-[84px] h-6.5 inline-flex items-center justify-center whitespace-nowrap px-2.5 py-0.5 rounded-xl bg-slate-900/90 backdrop-blur-md text-amber-300 font-mono text-xs font-black shadow-md border border-slate-700">
                        [{streetCode}]
                      </span>
                      <span className="px-2 py-0.5 rounded-lg bg-black/60 backdrop-blur-md text-slate-200 font-mono text-[10px]">
                        {tree.publicCode}
                      </span>
                    </div>

                    <div className="absolute top-3 right-3">
                      <span
                        className={`text-[10px] font-bold px-2.5 py-1 rounded-full shadow-sm backdrop-blur-md ${
                          tree.healthStatus === 'GOOD'
                            ? 'bg-emerald-500/90 text-white dark:bg-emerald-950/80 dark:text-[#00FF9D] dark:border dark:border-emerald-500/40'
                            : tree.healthStatus === 'FAIR'
                            ? 'bg-slate-700/80 text-white dark:bg-slate-800/80 dark:text-slate-200 dark:border dark:border-slate-700'
                            : tree.healthStatus === 'POOR'
                            ? 'bg-amber-500/90 text-white dark:bg-amber-950/80 dark:text-amber-300 dark:border dark:border-amber-500/40'
                            : 'bg-rose-600/90 text-white dark:bg-rose-950/80 dark:text-rose-300 dark:border dark:border-rose-500/40'
                        }`}
                      >
                        {tree.healthStatus}
                      </span>
                    </div>

                    {isRadarTarget && (
                      <div className="absolute bottom-2 left-2 right-2 px-2.5 py-1 bg-emerald-600/90 backdrop-blur-md text-white text-[10px] font-bold font-mono rounded-lg flex items-center justify-between">
                        <span>🎯 CÂY GẦN BẠN NHẤT</span>
                        <span>CÁCH {radarNearestTree.distanceM}M</span>
                      </div>
                    )}
                  </div>

                  {/* Card Body */}
                  <div className="p-5 space-y-3">
                    <div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 group-hover:text-emerald-700 dark:group-hover:text-[#00FF9D] transition-colors">
                        {tree.displayName}
                      </h3>
                      <div className="text-xs text-emerald-700 dark:text-emerald-400 font-medium italic mt-0.5">
                        {treeType?.scientificName || 'Thực vật đô thị'}
                      </div>

                      {/* Prominent Milestone */}
                      <div className="mt-2.5 p-2 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-100 dark:border-slate-800 text-xs">
                        <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                          <span className="truncate">{milestone}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 pl-5">
                          {corridor}
                        </div>
                      </div>
                    </div>

                    <div className="w-full h-px bg-slate-100 dark:bg-slate-800/80" />

                    {/* Metrics */}
                    <div className="grid grid-cols-3 gap-2 text-center text-xs">
                      <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 block">Đường kính</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200 font-mono">
                          {tree.diameterCm || 28} cm
                        </span>
                      </div>
                      <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 block">Chiều cao</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200 font-mono">
                          {tree.heightM || 7.5} m
                        </span>
                      </div>
                      <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 block">Kỳ cắt tỉa</span>
                        {(() => {
                          const days = getTreePruningDays(tree);
                          return (
                            <span
                              className={`font-bold font-mono text-[11px] block truncate ${
                                days === undefined || days > 180
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : 'text-emerald-700 dark:text-emerald-400'
                              }`}
                            >
                              {days !== undefined ? `${days} ngày` : 'Chưa tỉa'}
                            </span>
                          );
                        })()}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="px-5 pb-5 pt-1 flex items-center justify-between border-t border-slate-100 dark:border-slate-800/80">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenQrModal(tree);
                    }}
                    className="text-xs text-[#174B36] hover:text-[#347A50] dark:text-[#00FF9D] dark:hover:text-emerald-300 font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>Biển số nhôm</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenCareModal(tree.id);
                      }}
                      title="Ghi nhật ký chăm sóc"
                      className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                    >
                      <ClipboardList className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenEditTree(tree);
                      }}
                      title="Sửa thông tin cây"
                      className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* ========================================================================= */
        /* 📊 VIEW MODE 3: HIGH-DENSITY TABLE VIEW                                    */
        /* ========================================================================= */
        <div className="bg-white dark:bg-[#0c1812] rounded-2xl border border-[#E0EBDD] dark:border-slate-800 overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-[#08120c] border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 font-semibold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="py-3 px-4 whitespace-nowrap">Mã Tuyến &amp; QR</th>
                  <th className="py-3 px-4">Tên &amp; Loài Cây</th>
                  <th className="py-3 px-4">Cột Mốc Số Nhà (Tuyến Phố)</th>
                  <th className="py-3 px-4">Sức Khỏe</th>
                  <th className="py-3 px-4">Kích Thước</th>
                  <th className="py-3 px-4">On-Chain</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Thao Tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {paginatedTrees.map((tree) => {
                  const treeType = treeTypes.find((t) => t.id === tree.treeTypeId);
                  const streetCode = getTreeStreetCode(tree);
                  const milestone = getTreeMilestone(tree);
                  const corridor = getTreeCorridor(tree);
                  const isRadarTarget = radarNearestTree?.tree.id === tree.id;

                  return (
                    <tr
                      key={tree.id}
                      id={`tree-card-${tree.id}`}
                      onClick={() => onSelectTree(tree)}
                      className={`transition-colors cursor-pointer ${
                        isRadarTarget
                          ? 'bg-emerald-100/70 dark:bg-emerald-950/50 font-semibold'
                          : 'hover:bg-emerald-50/60 dark:hover:bg-emerald-950/20'
                      }`}
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="w-[84px] h-6 inline-flex items-center justify-center whitespace-nowrap px-1.5 py-0.5 rounded-lg bg-slate-900 text-amber-300 font-mono text-[11px] font-black shrink-0 border border-slate-700/60 shadow-2xs">
                            [{streetCode}]
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenQrModal(tree);
                            }}
                            className="font-mono text-slate-500 hover:text-emerald-700 dark:text-slate-400 text-[10px] cursor-pointer whitespace-nowrap"
                          >
                            {tree.publicCode}
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-800 dark:text-slate-100">{tree.displayName}</div>
                        <div className="text-[11px] text-slate-400 dark:text-slate-500">{treeType?.name}</div>
                      </td>
                      <td className="py-3 px-4 max-w-xs">
                        <div className="font-bold text-slate-800 dark:text-slate-200">{milestone}</div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">{corridor}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                            tree.healthStatus === 'GOOD'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-[#00FF9D]'
                              : tree.healthStatus === 'FAIR'
                              ? 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                              : tree.healthStatus === 'POOR'
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300'
                              : 'bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300'
                          }`}
                        >
                          {tree.healthStatus}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                        <div>Đk: {tree.diameterCm || 28}cm · Cao: {tree.heightM || 7.5}m</div>
                        {(() => {
                          const days = getTreePruningDays(tree);
                          return (
                            <div className={`text-[10px] flex items-center gap-1 ${days === undefined || days > 180 ? 'text-amber-600 dark:text-amber-400 font-bold' : 'text-slate-400'}`}>
                              <Scissors className="w-2.5 h-2.5" />
                              <span>{days !== undefined ? `Tỉa: ${days} ngày trước` : 'Chưa có hồ sơ tỉa'}</span>
                            </div>
                          );
                        })()}
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 dark:text-[#00FF9D] font-semibold font-mono">
                          <ShieldCheck className="w-3 h-3 text-emerald-600 dark:text-[#00FF9D]" />
                          <span>CONFIRMED</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectTree(tree);
                            }}
                            className="inline-flex items-center justify-center whitespace-nowrap px-2.5 py-1 text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 rounded-lg text-[11px] font-medium transition-colors cursor-pointer border border-slate-200/60 dark:border-slate-700/60 hover:border-slate-300"
                          >
                            Xem
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenCareModal(tree.id);
                            }}
                            className="inline-flex items-center justify-center whitespace-nowrap px-2.5 py-1 bg-[#174B36] text-white hover:bg-[#347A50] dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg text-[11px] font-medium transition-colors shadow-2xs cursor-pointer"
                          >
                            Chăm sóc
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 📄 BỘ ĐIỀU KHIỂN PHÂN TRANG HIỆU NĂNG CAO (SMART PAGINATION CONTROLS) */}
      {viewMode !== 'corridor' && totalPages > 1 && (
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-4 bento-card dark:bg-[#0c1812] dark:border-slate-800 text-xs shadow-xs">
          <div className="text-slate-500 dark:text-slate-400">
            Đang xem cây thứ <span className="font-bold text-slate-800 dark:text-slate-200">{(currentPage - 1) * pageSize + 1}</span> – <span className="font-bold text-slate-800 dark:text-slate-200">{Math.min(currentPage * pageSize, filteredTrees.length)}</span> trên tổng số <span className="font-bold text-emerald-600 dark:text-[#00FF9D]">{filteredTrees.length.toLocaleString('vi-VN')}</span> cây
          </div>

          <div className="flex items-center gap-2 self-center lg:self-auto flex-wrap">
            {/* Nút Đầu trang */}
            <button
              onClick={() => setCurrentPage(1)}
              disabled={currentPage === 1}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed font-medium transition-colors cursor-pointer"
              title="Về trang đầu tiên"
            >
              ⇤ Đầu
            </button>

            {/* Nút Trang trước */}
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed font-medium transition-colors cursor-pointer"
            >
              ← Trước
            </button>

            <span className="px-3.5 py-1.5 font-mono font-bold text-slate-800 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 rounded-xl">
              Trang {currentPage} / {totalPages}
            </span>

            {/* Nút Trang sau */}
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed font-medium transition-colors cursor-pointer"
            >
              Sau →
            </button>

            {/* Nút Cuối trang */}
            <button
              onClick={() => setCurrentPage(totalPages)}
              disabled={currentPage === totalPages}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed font-medium transition-colors cursor-pointer"
              title="Đến trang cuối cùng"
            >
              Cuối ⇥
            </button>

            {/* 🎯 Form Nhảy nhanh đến trang bất kỳ */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const p = parseInt(jumpPageInput, 10);
                if (!isNaN(p) && p >= 1 && p <= totalPages) {
                  setCurrentPage(p);
                  setJumpPageInput('');
                }
              }}
              className="flex items-center gap-1 ml-1"
            >
              <input
                type="number"
                min={1}
                max={totalPages}
                value={jumpPageInput}
                onChange={(e) => setJumpPageInput(e.target.value)}
                placeholder="Số trang..."
                className="w-16 px-2 py-1.5 text-xs text-center border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-mono"
              />
              <button
                type="submit"
                className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs cursor-pointer transition-colors shadow-2xs"
              >
                Đến
              </button>
            </form>

            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="ml-2 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 font-semibold"
            >
              <option value={30}>30 cây / trang</option>
              <option value={60}>60 cây / trang</option>
              <option value={100}>100 cây / trang</option>
            </select>
          </div>
        </div>
      )}

      {/* Modal Lệnh Công Tác Ca Trực Khổ A4 Tuyến Đường Liên Hoàn */}
      {workOrderCorridor && (
        <CorridorWorkOrderModal
          corridorName={workOrderCorridor}
          trees={groupedCorridors[workOrderCorridor] || []}
          currentUser={currentUser}
          onClose={() => setWorkOrderCorridor(null)}
        />
      )}
    </div>
  );
};
