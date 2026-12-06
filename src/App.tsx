/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy, useEffect, useState, useRef } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Header } from './components/Header';
import { PwaInstallBanner } from './components/PwaInstallBanner';
import { SporeBackground } from './components/common/SporeBackground';
import { AmbientSunLeavesBackground } from './components/common/AmbientSunLeavesBackground';
import { useRealtimeSync } from './hooks/useRealtimeSync';
import { useEscapeOverlay } from './hooks/useEscapeOverlay';
import { useOfflineSync } from './hooks/useOfflineSync';
import { storage } from './db/storage';
import { Tree, User } from './types';

// ⚡ G1.1 Code-Splitting + Retry: Tự động thử lại khi chunk Vite/HMR bị lỗi tải tạm thời
function lazyWithRetry<T extends React.ComponentType<any>>(
  factory: () => Promise<{ default: T }>
) {
  return lazy(async () => {
    try {
      return await factory();
    } catch (err) {
      await new Promise((r) => setTimeout(r, 250));
      return await factory();
    }
  });
}

class ViewErrorBoundary extends React.Component<
  { resetKey: string; children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { resetKey: string; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Lỗi tải phân hệ' };
  }
  componentDidUpdate(prevProps: { resetKey: string }) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false, message: '' });
    }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="bento-card p-8 my-8 max-w-lg mx-auto text-center space-y-4">
          <p className="text-base font-bold text-slate-800 dark:text-white">
            Không thể tải phân hệ hiện tại
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-300 font-mono break-all">
            {this.state.message}
          </p>
          <div className="flex items-center justify-center gap-3">
            <button
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
            >
              Thử lại
            </button>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-white/10 text-slate-800 dark:text-white text-xs font-semibold transition-colors"
            >
              Tải lại trang (F5)
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const DashboardView = lazyWithRetry(() => import('./components/DashboardView').then((m) => ({ default: m.DashboardView })));
const HomeLandingView = lazyWithRetry(() => import('./components/HomeLandingView').then((m) => ({ default: m.HomeLandingView })));
const LoginModal = lazyWithRetry(() => import('./components/LoginModal').then((m) => ({ default: m.LoginModal })));
const TreeListView = lazyWithRetry(() => import('./components/TreeListView').then((m) => ({ default: m.TreeListView })));
const MapView = lazyWithRetry(() => import('./components/MapView').then((m) => ({ default: m.MapView })));
const CareRecordsView = lazyWithRetry(() => import('./components/CareRecordsView').then((m) => ({ default: m.CareRecordsView })));
const IncidentsView = lazyWithRetry(() => import('./components/IncidentsView').then((m) => ({ default: m.IncidentsView })));
const BlockchainVerifyView = lazyWithRetry(() => import('./components/BlockchainVerifyView').then((m) => ({ default: m.BlockchainVerifyView })));
const CitizenPortalView = lazyWithRetry(() => import('./components/CitizenPortalView').then((m) => ({ default: m.CitizenPortalView })));
const StaffWorkstationView = lazyWithRetry(() => import('./components/StaffWorkstationView').then((m) => ({ default: m.StaffWorkstationView })));
const WorkOrderCenterView = lazyWithRetry(() => import('./components/WorkOrderCenterView').then((m) => ({ default: m.WorkOrderCenterView })));
const NotificationsView = lazyWithRetry(() => import('./components/NotificationsView').then((m) => ({ default: m.NotificationsView })));

// Lazy-load Modals (chỉ tải khi người dùng mở)
const TreeQrModal = lazy(() => import('./components/TreeQrModal').then((m) => ({ default: m.TreeQrModal })));
const TreeDetailModal = lazy(() => import('./components/TreeDetailModal').then((m) => ({ default: m.TreeDetailModal })));
const TreeFormModal = lazy(() => import('./components/TreeFormModal').then((m) => ({ default: m.TreeFormModal })));
const CareFormModal = lazy(() => import('./components/CareFormModal').then((m) => ({ default: m.CareFormModal })));
const QRScannerModal = lazy(() => import('./components/QRScannerModal').then((m) => ({ default: m.QRScannerModal })));
const PublicTreeModal = lazy(() => import('./components/PublicTreeModal').then((m) => ({ default: m.PublicTreeModal })));
const StaffManagementModal = lazy(() => import('./components/StaffManagementModal').then((m) => ({ default: m.StaffManagementModal })));

const RouteLoadingFallback = () => (
  <div className="flex flex-col items-center justify-center py-24 gap-3 text-slate-500 dark:text-slate-400">
    <div className="w-8 h-8 border-2 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin" />
    <span className="text-xs font-medium">Đang tải phân hệ...</span>
  </div>
);

gsap.registerPlugin(ScrollTrigger);

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('home');
  const [currentUser, setCurrentUser] = useState<User>(storage.getActiveUser());

  // 🎯 Bộ lọc Drill-Down từ Dashboard sang Cây xanh & Sự cố
  const [treeHealthFilter, setTreeHealthFilter] = useState<string>('ALL');
  const [incidentStatusFilter, setIncidentStatusFilter] = useState<string>('ALL');

  // ⚡ Kích hoạt Quản lý Kết nối Realtime SSE tập trung cho toàn ứng dụng
  useRealtimeSync(currentUser);
  // 📶 G1.3 Offline Outbox Sync Engine
  const { stats: offlineStats, triggerSync: triggerOfflineSync } = useOfflineSync();
  const [isDark, setIsDark] = useState<boolean>(() => {
    const saved = localStorage.getItem('urbantree_theme');
    if (saved) return saved === 'dark';
    return typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('urbantree_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('urbantree_theme', 'light');
    }
  }, [isDark]);

  const toggleTheme = () => {
    setIsDark((prev) => !prev);
    showToast(!isDark ? 'Đã bật Chế độ Tối (Dark Mode)' : 'Đã chuyển về Chế độ Sáng (Light Mode)');
  };

  // Modals state
  const [selectedTreeForDetail, setSelectedTreeForDetail] = useState<Tree | null>(null);
  const [selectedTreeForQr, setSelectedTreeForQr] = useState<Tree | null>(null);
  const [selectedTreeForEdit, setSelectedTreeForEdit] = useState<Tree | null>(null);
  const [addTreeCoords, setAddTreeCoords] = useState<{ latitude: number; longitude: number; address?: string } | null>(null);
  const [treeVersion, setTreeVersion] = useState<number>(0);
  const [isAddTreeOpen, setIsAddTreeOpen] = useState(false);
  const [addTreeInitialTab, setAddTreeInitialTab] = useState<'single' | 'bulk'>('single');
  const [isCareModalOpen, setIsCareModalOpen] = useState(false);
  const [careModalTreeId, setCareModalTreeId] = useState<string | undefined>(undefined);
  const [isQrScannerOpen, setIsQrScannerOpen] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isStaffManagementOpen, setIsStaffManagementOpen] = useState(false);
  const [publicTreeModalTree, setPublicTreeModalTree] = useState<Tree | null>(null);
  const [incidentReportTreeId, setIncidentReportTreeId] = useState<string | undefined>(undefined);
  const [targetIncidentId, setTargetIncidentId] = useState<string | undefined>(undefined);

  // Notification / Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Lenis instance ref
  const lenisRef = useRef<Lenis | null>(null);

  // Lắng nghe sự kiện đồng bộ từ IndexedDB dung lượng lớn (5,000+ cây)
  const hasShownInitialSyncToastRef = useRef(false);
  useEffect(() => {
    const handleDataLoaded = (e: any) => {
      setTreeVersion((v) => v + 1);
      const count = e?.detail?.count;
      // Chỉ thông báo lần đầu tiên khi mở ứng dụng, tránh spam toast ở các lần sync ngầm
      if (!hasShownInitialSyncToastRef.current && count && count > 1000) {
        hasShownInitialSyncToastRef.current = true;
        showToast(`⚡ Đã đồng bộ an toàn ${count.toLocaleString('vi-VN')} cây từ cơ sở dữ liệu!`);
      }
    };
    const handleSync = () => setTreeVersion((v) => v + 1);

    window.addEventListener('urbantree:data-loaded', handleDataLoaded);
    window.addEventListener('urbantree:care-records-synced', handleSync);
    window.addEventListener('urbantree:work-orders-synced', handleSync);
    window.addEventListener('urbantree:incidents-synced', handleSync);
    window.addEventListener('urbantree:campaign-updated', handleSync);
    window.addEventListener('urbantree:storm-dispatched', handleSync);

    return () => {
      window.removeEventListener('urbantree:data-loaded', handleDataLoaded);
      window.removeEventListener('urbantree:care-records-synced', handleSync);
      window.removeEventListener('urbantree:work-orders-synced', handleSync);
      window.removeEventListener('urbantree:incidents-synced', handleSync);
      window.removeEventListener('urbantree:campaign-updated', handleSync);
      window.removeEventListener('urbantree:storm-dispatched', handleSync);
    };
  }, []);

  // Check if any modal is currently open
  const isAnyModalOpen = Boolean(
    selectedTreeForDetail ||
    selectedTreeForQr ||
    isAddTreeOpen ||
    selectedTreeForEdit ||
    isCareModalOpen ||
    isQrScannerOpen ||
    isLoginModalOpen ||
    isStaffManagementOpen ||
    publicTreeModalTree
  );

  // ⌨️ GLOBAL ESCAPE OVERLAY MANAGEMENT
  useEscapeOverlay('app-qr-modal', Boolean(selectedTreeForQr), () => setSelectedTreeForQr(null));
  useEscapeOverlay('app-qr-scanner', isQrScannerOpen, () => setIsQrScannerOpen(false));
  useEscapeOverlay('app-public-tree', Boolean(publicTreeModalTree), () => setPublicTreeModalTree(null));
  useEscapeOverlay('app-login-modal', isLoginModalOpen, () => setIsLoginModalOpen(false));
  useEscapeOverlay('app-staff-modal', isStaffManagementOpen, () => setIsStaffManagementOpen(false));

  // Automark Lenis Smooth Scroll Engine
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      smoothWheel: true,
      prevent: (node: HTMLElement) => {
        if (!node || typeof node.closest !== 'function') return false;
        return Boolean(
          node.hasAttribute('data-lenis-prevent') ||
          node.closest('[data-lenis-prevent]') ||
          node.closest('.overflow-y-auto') ||
          node.closest('.overflow-auto') ||
          node.closest('.leaflet-container') ||
          node.closest('.leaflet-pane')
        );
      },
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);

    const ticker = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(ticker);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(ticker);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Lock background scroll and stop Lenis while any modal is open
  useEffect(() => {
    if (isAnyModalOpen) {
      lenisRef.current?.stop();
      document.body.style.overflow = 'hidden';
    } else {
      lenisRef.current?.start();
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isAnyModalOpen]);

  // Check URL hash for direct QR code scanning link (e.g. #tree-TREE-001 or #report-TREE-001)
  useEffect(() => {
    const checkHash = () => {
      const hash = window.location.hash;
      if (hash && (hash.startsWith('#tree-') || hash.startsWith('#report-'))) {
        const publicCode = hash.replace('#tree-', '').replace('#report-', '').trim();
        const tree = storage.getTreeByPublicCode(publicCode);
        if (tree) {
          if (currentUser.role === 'ADMIN' || currentUser.role === 'STAFF') {
            // Cán bộ mở mã QR -> Mở hồ sơ quản trị thực địa
            setSelectedTreeForDetail(tree);
            showToast(`Nhận diện QR [${tree.publicCode}] cho cán bộ: Mở hồ sơ quản trị.`);
          } else if (hash.startsWith('#report-')) {
            // Link trực tiếp báo cáo sự cố -> Mở thẳng form báo cáo
            handleReportIncidentForTree(tree);
            showToast(`Nhận diện QR [${tree.publicCode}]: Mở form gửi phản ánh sự cố khẩn cấp.`);
          } else {
            // Người dân quét mã QR (#tree-) -> Mở trang thông tin cây công cộng (kèm nút báo cáo sự cố 1-chạm không cần đăng nhập)
            setPublicTreeModalTree(tree);
            showToast(`Tra cứu cây xanh [${tree.publicCode}]: Xem hồ sơ & phản ánh sự cố không cần đăng nhập.`);
          }
        }
      }
    };

    checkHash();
    window.addEventListener('hashchange', checkHash);
    return () => window.removeEventListener('hashchange', checkHash);
  }, [currentUser]);

  const handleUserChange = (newUser: User) => {
    storage.setActiveUser(newUser);
    setCurrentUser(newUser);
    if (newUser.role === 'STAFF') {
      setActiveTab('staff_workstation');
      showToast(`Đã chuyển vai trò: Kỹ thuật viên ${newUser.fullName} (Bàn làm việc thực địa)`);
    } else if (newUser.role === 'ADMIN') {
      setActiveTab('dashboard');
      showToast(`Đã chuyển vai trò: Quản trị viên ${newUser.fullName} (Dashboard Vĩ mô)`);
    } else {
      setActiveTab('home');
      showToast(`Đã chuyển vai trò: ${newUser.fullName} (${newUser.role})`);
    }
  };

  const handleLoginSuccess = (user: User) => {
    storage.setActiveUser(user);
    setCurrentUser(user);
    if (user.role === 'CITIZEN') {
      setActiveTab('citizen_portal');
      showToast(`Chào mừng ${user.fullName} đến với Cổng Công Dân Xanh!`);
    } else if (user.role === 'STAFF') {
      setActiveTab('staff_workstation');
      showToast(`Đăng nhập thành công! Chào mừng Kỹ thuật viên ${user.fullName} vào Bàn làm việc thực địa.`);
    } else {
      setActiveTab('dashboard');
      showToast(`Đăng nhập thành công! Chào mừng Quản trị viên ${user.fullName}.`);
    }
  };

  const handleLogout = () => {
    const citizenUser: User = {
      id: 'citizen-guest',
      username: 'nguoidan',
      fullName: 'Người dân (Công cộng)',
      role: 'CITIZEN',
      isActive: true,
    };
    storage.setActiveUser(citizenUser);
    setCurrentUser(citizenUser);
    setActiveTab('home');
    showToast('Đã đăng xuất. Bạn đang ở chế độ Người dân công cộng.');
  };

  const handleResetSeed = () => {
    if (window.confirm('Bạn có chắc muốn khôi phục dữ liệu mẫu ban đầu và reset Blockchain?')) {
      storage.resetToDefaults();
      showToast('Đã khôi phục dữ liệu mẫu ban đầu thành công!');
      // re-render by toggling active user
      setCurrentUser({ ...storage.getActiveUser() });
    }
  };

  const handleOpenCareModal = (treeId?: string) => {
    setCareModalTreeId(treeId);
    setIsCareModalOpen(true);
  };

  const handleReportIncidentForTree = (tree: Tree) => {
    setIncidentReportTreeId(tree.id);
    setActiveTab('incidents');
    showToast(`Mở form gửi phản ánh sự cố cho cây ${tree.publicCode}`);
  };

  return (
    <div className={`min-h-screen flex flex-col relative transition-colors duration-300 ${
      isDark ? 'dark bg-[#070e0a] text-slate-100' : 'bg-[#F8FAF9] text-slate-900'
    } selection:bg-emerald-500 selection:text-white`}>
      {/* 🍃 Ambient Sunbeam & Drifting Leaves Background Layer (LA.png) */}
      <AmbientSunLeavesBackground isDark={isDark} />

      {/* Ambient Botanical Spore Canvas Particles (Automark) */}
      <SporeBackground isDark={isDark} />

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-20 sm:bottom-5 right-4 sm:right-5 z-50 bg-[#174B36] text-white px-4 py-2.5 rounded-xl shadow-lg border border-[#347A50] text-xs font-medium animate-in fade-in slide-in-from-bottom-2 duration-200 pointer-events-auto">
          {toastMessage}
        </div>
      )}

      {/* 📶 G1.3 Offline Outbox Status Pill */}
      {(!offlineStats.isOnline ||
        offlineStats.isSyncing ||
        offlineStats.pendingCount > 0 ||
        offlineStats.retryWaitCount > 0 ||
        offlineStats.conflictCount > 0 ||
        offlineStats.failedCount > 0) && (
        <div className="fixed bottom-20 sm:bottom-5 left-4 z-50 flex items-center gap-2 px-3.5 py-2 rounded-xl shadow-lg border text-xs font-semibold bg-slate-900/95 text-white border-slate-700 backdrop-blur-md">
          <span
            className={`w-2 h-2 rounded-full ${
              !offlineStats.isOnline
                ? 'bg-amber-400 animate-pulse'
                : offlineStats.conflictCount > 0 || offlineStats.failedCount > 0
                ? 'bg-rose-500'
                : 'bg-emerald-400 animate-pulse'
            }`}
          />
          <span>
            {!offlineStats.isOnline
              ? `Ngoại tuyến · ${offlineStats.pendingCount + offlineStats.retryWaitCount} chờ đồng bộ`
              : offlineStats.isSyncing
              ? 'Đang đồng bộ Outbox...'
              : offlineStats.conflictCount > 0
              ? `${offlineStats.conflictCount} xung đột dữ liệu`
              : offlineStats.failedCount > 0
              ? `${offlineStats.failedCount} thao tác lỗi`
              : `${offlineStats.pendingCount + offlineStats.retryWaitCount} thao tác chờ đồng bộ`}
          </span>
          {offlineStats.isOnline && !offlineStats.isSyncing && (
            <button
              type="button"
              onClick={() => void triggerOfflineSync()}
              className="ml-1 px-2 py-0.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-[11px] font-bold cursor-pointer"
            >
              Đồng bộ
            </button>
          )}
        </div>
      )}

      {/* Main Top Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        currentUser={currentUser}
        onUserChange={handleUserChange}
        onOpenQrScanner={() => setIsQrScannerOpen(true)}
        onOpenLogin={() => setIsLoginModalOpen(true)}
        onLogout={handleLogout}
        onResetSeed={handleResetSeed}
        onOpenStaffManagement={() => setIsStaffManagementOpen(true)}
        onOpenStormPruningModal={() => setActiveTab('work_orders')}
        treeVersion={treeVersion}
        isDark={isDark}
        onToggleTheme={toggleTheme}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-[1140px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 pb-24 lg:pb-8 overflow-x-hidden relative z-10">
        <ViewErrorBoundary resetKey={activeTab}>
        <Suspense fallback={<RouteLoadingFallback />}>
          {/* Trang Chủ (Landing Page công cộng ai cũng xem được) */}
        {activeTab === 'home' && (
          <HomeLandingView
            currentUser={currentUser}
            onOpenMap={() => setActiveTab('map')}
            onOpenReport={() => {
              setIncidentReportTreeId(undefined);
              setActiveTab('incidents');
            }}
            onOpenQrScanner={() => setIsQrScannerOpen(true)}
            onOpenAdminDashboard={() => {
              if (currentUser.role === 'STAFF') {
                setActiveTab('staff_workstation');
              } else if (currentUser.role === 'ADMIN') {
                setActiveTab('dashboard');
              } else {
                setIsLoginModalOpen(true);
              }
            }}
            onOpenLogin={() => setIsLoginModalOpen(true)}
            onSelectTree={(tree) => setSelectedTreeForDetail(tree)}
          />
        )}

        {/* Bàn Làm Việc Thực Địa (Dành riêng cho Kỹ Thuật Viên Thực Địa - STAFF) */}
        {activeTab === 'staff_workstation' && (
          <StaffWorkstationView
            currentUser={currentUser}
            onOpenQrScanner={() => setIsQrScannerOpen(true)}
            onSelectTree={(tree) => setSelectedTreeForDetail(tree)}
            onOpenMap={() => setActiveTab('map')}
          />
        )}

        {/* Dashboard Vĩ Mô Quản Trị dành riêng cho Lãnh Đạo / Cơ Quan Quản Lý (ADMIN) */}
        {activeTab === 'dashboard' && currentUser.role === 'ADMIN' && (
          <DashboardView
            key={`dashboard-${treeVersion}`}
            onNavigate={(tab, filterParams) => {
              if (tab === 'trees') {
                setTreeHealthFilter(filterParams?.health || 'ALL');
                setActiveTab('trees');
                return;
              }
              if (tab === 'incidents') {
                setIncidentStatusFilter(filterParams?.status || 'ALL');
                setActiveTab('incidents');
                return;
              }
              setActiveTab(tab);
            }}
            onOpenAddTree={() => setIsAddTreeOpen(true)}
            onOpenCareModal={handleOpenCareModal}
            onSelectTree={(tree) => setSelectedTreeForDetail(tree)}
            onOpenStaffManagement={() => setIsStaffManagementOpen(true)}
          />
        )}

        {/* Nếu Staff vào dashboard thì đưa về Bàn Làm Việc Thực Địa */}
        {activeTab === 'dashboard' && currentUser.role === 'STAFF' && (
          <StaffWorkstationView
            currentUser={currentUser}
            onOpenQrScanner={() => setIsQrScannerOpen(true)}
            onSelectTree={(tree) => setSelectedTreeForDetail(tree)}
            onOpenMap={() => setActiveTab('map')}
          />
        )}

        {/* Nếu Citizen vào dashboard thì điều hướng về Home */}
        {activeTab === 'dashboard' && currentUser.role === 'CITIZEN' && (
          <HomeLandingView
            currentUser={currentUser}
            onOpenMap={() => setActiveTab('map')}
            onOpenReport={() => {
              setIncidentReportTreeId(undefined);
              setActiveTab('incidents');
            }}
            onOpenQrScanner={() => setIsQrScannerOpen(true)}
            onOpenAdminDashboard={() => setIsLoginModalOpen(true)}
            onOpenLogin={() => setIsLoginModalOpen(true)}
            onSelectTree={(tree) => setSelectedTreeForDetail(tree)}
          />
        )}

        {activeTab === 'trees' && currentUser.role !== 'CITIZEN' && (
          <TreeListView
            key={`tree-list-${treeVersion}-${treeHealthFilter}`}
            initialHealthFilter={treeHealthFilter}
            onSelectTree={(tree) => setSelectedTreeForDetail(tree)}
            onOpenQrModal={(tree) => setSelectedTreeForQr(tree)}
            onOpenAddTree={() => {
              setAddTreeInitialTab('single');
              setIsAddTreeOpen(true);
            }}
            onOpenImportTrees={() => {
              setAddTreeInitialTab('bulk');
              setIsAddTreeOpen(true);
            }}
            onOpenEditTree={(tree) => setSelectedTreeForEdit(tree)}
            onOpenCareModal={handleOpenCareModal}
            onOpenPublicView={(tree) => setPublicTreeModalTree(tree)}
            onOpenMapView={() => setActiveTab('map')}
          />
        )}

        {activeTab === 'map' && (
          <MapView
            key={`map-view-${treeVersion}`}
            currentUser={currentUser}
            onSelectTree={(tree) => setSelectedTreeForDetail(tree)}
            onOpenCareModal={handleOpenCareModal}
            onOpenIncidentReport={() => setActiveTab('incidents')}
            onOpenAddTree={(coords) => {
              setAddTreeCoords(coords || null);
              setSelectedTreeForEdit(null);
              setIsAddTreeOpen(true);
            }}
            onOpenEditTree={(tree) => {
              setSelectedTreeForEdit(tree);
              setAddTreeCoords(null);
            }}
            onTreeUpdated={() => setTreeVersion((v) => v + 1)}
            onOpenListView={() => setActiveTab('trees')}
          />
        )}

        {activeTab === 'care' && currentUser.role !== 'CITIZEN' && (
          <CareRecordsView
            key={`care-records-${treeVersion}`}
            onOpenCareModal={handleOpenCareModal}
            onSelectTree={(tree) => setSelectedTreeForDetail(tree)}
          />
        )}

        {/* Phân hệ Hồ sơ Công Dân Xanh & Phản ánh của tôi */}
        {activeTab === 'citizen_portal' && (
          <CitizenPortalView
            currentUser={currentUser}
            onNavigateToNewReport={(treeId) => {
              setIncidentReportTreeId(treeId);
              setActiveTab('incidents');
            }}
            onSelectTree={(tree) => setSelectedTreeForDetail(tree)}
            onOpenMap={() => setActiveTab('map')}
          />
        )}

        {activeTab === 'incidents' && (
          <IncidentsView
            key={`incidents-${incidentStatusFilter}`}
            onSelectTree={(tree) => setSelectedTreeForDetail(tree)}
            currentUser={currentUser}
            initialTreeId={incidentReportTreeId}
            initialIncidentId={targetIncidentId}
            initialStatusFilter={incidentStatusFilter}
          />
        )}

        {activeTab === 'blockchain' && currentUser.role === 'ADMIN' && (
          <BlockchainVerifyView />
        )}

        {/* 🚜 TRUNG TÂM ĐIỀU HÀNH & LỆNH CÔNG TÁC HIỆN TRƯỜNG */}
        {activeTab === 'work_orders' && currentUser.role !== 'CITIZEN' && (
          <WorkOrderCenterView
            currentUser={currentUser}
            onSelectTree={(treeId) => {
              const target = storage.getTreeById(treeId);
              if (target) setSelectedTreeForDetail(target);
            }}
          />
        )}
        {activeTab === 'work_orders' && currentUser.role === 'CITIZEN' && (
          <HomeLandingView
            currentUser={currentUser}
            onOpenMap={() => setActiveTab('map')}
            onOpenReport={() => {
              setIncidentReportTreeId(undefined);
              setActiveTab('incidents');
            }}
            onOpenQrScanner={() => setIsQrScannerOpen(true)}
            onOpenAdminDashboard={() => setIsLoginModalOpen(true)}
            onOpenLogin={() => setIsLoginModalOpen(true)}
            onSelectTree={(tree) => setSelectedTreeForDetail(tree)}
          />
        )}

        {/* 🔔 TRUNG TÂM THÔNG BÁO & CẢNH BÁO ĐIỀU HÀNH ĐÔ THỊ (HỖ TRỢ CẢ 3 VAI TRÒ ADMIN, STAFF, CITIZEN) */}
        {activeTab === 'notifications' && (
          <NotificationsView
            currentUser={currentUser}
            onNavigate={(tab, entityId) => {
              // 1. Nếu là thông báo bão -> Mở thẳng Trung Tâm Điều Hành Lệnh & Xe Tuyến (Source of Truth)
              if (tab === 'storm_action' || entityId === 'storm-audit' || (tab === 'trees' && entityId === 'storm-audit')) {
                setActiveTab('work_orders');
                return;
              }

              // 2. Nếu là thông báo sự cố -> Mở thẳng chính xác sự cố cụ thể
              if (tab === 'incidents') {
                if (entityId) {
                  setTargetIncidentId(entityId);
                  setIncidentReportTreeId(undefined);
                }
                setActiveTab('incidents');
                return;
              }

              // 3. Nếu là thông báo chăm sóc -> Mở thẳng modal chăm sóc cho cây/tuyến
              if (tab === 'care') {
                setActiveTab('care');
                if (entityId && entityId.startsWith('tree-')) {
                  handleOpenCareModal(entityId);
                }
                return;
              }

              // 4. Nếu là thông báo cây xanh cụ thể -> Mở thẳng hồ sơ chi tiết cây
              if (tab === 'trees' && entityId && entityId !== 'storm-audit') {
                const targetTree = storage.getTreeById(entityId) || storage.getTreeByPublicCode(entityId);
                if (targetTree) {
                  setSelectedTreeForDetail(targetTree);
                }
                setActiveTab('trees');
                return;
              }

              setActiveTab(tab);
            }}
          />
        )}
        </Suspense>
        </ViewErrorBoundary>
      </main>

      {/* Footnote */}
      <footer className="border-t border-[#E0EBDD] dark:border-slate-800 bg-white dark:bg-[#08120d] py-4 mt-auto transition-colors duration-300">
        <div className="max-w-[1140px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <div>
            UrbanTree © 2026 · Hệ thống Quản lý Cây xanh Đô thị tích hợp QR Code & Blockchain
          </div>
          <div className="flex items-center gap-3">
            <span>HĐ EVM: <strong className="font-mono text-[#174B36] dark:text-emerald-400">0x71C8...12C8</strong></span>
            <span>·</span>
            <span>Chuẩn: <strong className="dark:text-slate-300">SHA-256 Canonical v1</strong></span>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <Suspense fallback={null}>
        {selectedTreeForDetail && (
        <TreeDetailModal
          tree={selectedTreeForDetail}
          onClose={() => setSelectedTreeForDetail(null)}
          onOpenQrModal={(tree) => {
            setSelectedTreeForDetail(null);
            setSelectedTreeForQr(tree);
          }}
          onOpenEditModal={(tree) => {
            setSelectedTreeForDetail(null);
            setSelectedTreeForEdit(tree);
          }}
          onOpenCareModal={(treeId) => {
            setSelectedTreeForDetail(null);
            handleOpenCareModal(treeId);
          }}
          onOpenPublicView={(tree) => {
            setSelectedTreeForDetail(null);
            setPublicTreeModalTree(tree);
          }}
          onTreeUpdated={() => {
            const updated = storage.getTreeById(selectedTreeForDetail.id);
            if (updated) setSelectedTreeForDetail({ ...updated });
          }}
        />
      )}

      {selectedTreeForQr && (
        <TreeQrModal
          tree={selectedTreeForQr}
          onClose={() => setSelectedTreeForQr(null)}
          onOpenPublicView={(tree) => {
            setSelectedTreeForQr(null);
            setPublicTreeModalTree(tree);
          }}
        />
      )}

      {(isAddTreeOpen || selectedTreeForEdit) && (
        <TreeFormModal
          tree={selectedTreeForEdit}
          initialCoords={addTreeCoords}
          initialTab={selectedTreeForEdit ? 'single' : addTreeInitialTab}
          onClose={() => {
            setIsAddTreeOpen(false);
            setAddTreeInitialTab('single');
            setSelectedTreeForEdit(null);
            setAddTreeCoords(null);
          }}
          onSaved={() => {
            setTreeVersion((v) => v + 1);
            showToast(selectedTreeForEdit ? 'Cập nhật cây thành công!' : 'Thêm cây và neo Blockchain thành công!');
          }}
        />
      )}

      {isCareModalOpen && (
        <CareFormModal
          initialTreeId={careModalTreeId}
          onClose={() => setIsCareModalOpen(false)}
          onSaved={() => {
            setTreeVersion((v) => v + 1);
            showToast('Đã lưu nhật ký chăm sóc và neo Smart Contract thành công!');
          }}
        />
      )}


      {isQrScannerOpen && (
        <QRScannerModal
          currentUser={currentUser}
          onClose={() => setIsQrScannerOpen(false)}
          onTreeScanned={(tree, role) => {
            if (role === 'ADMIN' || role === 'STAFF') {
              // Admin & Staff: Mở thẳng hồ sơ quản lý thực địa (ghi nhật ký, sửa, kiểm chứng On-chain)
              setSelectedTreeForDetail(tree);
              showToast(`Đã nhận diện QR [${tree.publicCode}] cho ${role}: Mở hồ sơ quản trị.`);
            } else {
              // Citizen: Ra thẳng luôn form gửi phản ánh sự cố cho cây đó, không cần đăng nhập gì hết!
              handleReportIncidentForTree(tree);
              showToast(`Đã quét QR [${tree.publicCode}]: Mở trực tiếp form gửi phản ánh sự cố (Không cần đăng nhập).`);
            }
          }}
        />
      )}

      {publicTreeModalTree && (
        <PublicTreeModal
          tree={publicTreeModalTree}
          currentUser={currentUser}
          onClose={() => setPublicTreeModalTree(null)}
          onReportIncident={handleReportIncidentForTree}
          onOpenManagement={(tree) => {
            setSelectedTreeForDetail(tree);
          }}
        />
      )}

      {/* Modal Đăng nhập Cán bộ Quản trị / Kỹ thuật viên */}
      {isLoginModalOpen && (
        <LoginModal
          isOpen={isLoginModalOpen}
          onClose={() => setIsLoginModalOpen(false)}
          onLoginSuccess={handleLoginSuccess}
        />
      )}

      {/* 👥 Modal Quản trị Nhân sự & Đội ngũ KTV (Staff Management) */}
      {isStaffManagementOpen && (
        <StaffManagementModal
          isOpen={isStaffManagementOpen}
          onClose={() => setIsStaffManagementOpen(false)}
            onUserListChanged={() => {
              showToast('Đã đồng bộ danh sách nhân sự thành công!');
            }}
          />
        )}
      </Suspense>

      {/* 📱 PWA Native Install Banner */}
      <PwaInstallBanner />
    </div>
  );
}
