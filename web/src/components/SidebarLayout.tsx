import React, { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Cpu,
  FileSpreadsheet,
  History,
  Home,
  LayoutDashboard,
  Menu,
  Sparkles,
  Sprout,
  X,
} from 'lucide-react';
import { UserProfile } from '../types';

export type NavTab =
  | 'overview'
  | 'predict'
  | 'analytics'
  | 'catalog'
  | 'batch'
  | 'history';

interface SidebarLayoutProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  user: UserProfile;
  onBackToLanding: () => void;
  historyCount: number;
  children: React.ReactNode;
}

const NAV_ITEMS: {
  id: NavTab;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'overview',
    label: 'Ringkasan',
    desc: 'KPI & Pratinjau 3D',
    icon: LayoutDashboard,
  },
  {
    id: 'predict',
    label: 'Prediksi & Studio 3D',
    desc: 'Rekomendasi real-time',
    icon: Sparkles,
  },
  {
    id: 'analytics',
    label: 'Evaluasi Model ML',
    desc: 'Notebook & Confusion Matrix',
    icon: BarChart3,
  },
  {
    id: 'catalog',
    label: 'Ensiklopedia 22 Tanaman',
    desc: 'Profil & Viewer 3D',
    icon: BookOpen,
  },
  {
    id: 'batch',
    label: 'Prediksi Massal CSV',
    desc: 'Simulasi banyak lahan',
    icon: FileSpreadsheet,
  },
  {
    id: 'history',
    label: 'Riwayat & Profil',
    desc: 'Arsip rekomendasi Anda',
    icon: History,
  },
];

export const SidebarLayout: React.FC<SidebarLayoutProps> = ({
  activeTab,
  onTabChange,
  user,
  onBackToLanding,
  historyCount,
  children,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col bg-[#0E241B] text-white">
      {/* Brand */}
      <div className="flex items-center justify-between px-5 py-5 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400/20 border border-emerald-300/30">
            <Sprout className="h-5 w-5 text-emerald-300" />
          </div>
          <div>
            <div className="text-lg font-bold tracking-tight leading-none">
              CropWise
            </div>
            <div className="text-[11px] text-emerald-200/70 mt-1">
              Smart Crop AI · v2.0
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden rounded-lg p-1.5 text-emerald-200 hover:bg-white/10"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Active ML Engine Status Pill */}
      <div className="px-4 pt-4">
        <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-3">
          <div className="flex items-center justify-between text-[11px] font-semibold text-emerald-200">
            <span className="inline-flex items-center gap-1.5">
              <Cpu className="h-3.5 w-3.5 text-emerald-300" />
              Engine Aktif
            </span>
            <span className="inline-flex items-center gap-1 text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Online
            </span>
          </div>
          <div className="mt-1 text-xs font-bold text-white">
            Random Forest (200 Trees)
          </div>
          <div className="mt-0.5 text-[11px] text-emerald-100/70">
            Akurasi Uji: <span className="font-mono-num text-emerald-300">99,55%</span> · DT{' '}
            <span className="font-mono-num">98,18%</span>
          </div>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onTabChange(item.id);
                setMobileOpen(false);
              }}
              className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-left transition cursor-pointer ${
                active
                  ? 'bg-emerald-400 text-[#0B1F17] shadow-md shadow-emerald-950/30'
                  : 'text-emerald-100/80 hover:bg-white/8 hover:text-white'
              }`}
            >
              <Icon
                className={`h-4.5 w-4.5 shrink-0 ${
                  active ? 'text-[#0B1F17]' : 'text-emerald-300/80'
                }`}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold truncate">
                    {item.label}
                  </span>
                  {item.id === 'history' && historyCount > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold font-mono-num ${
                        active
                          ? 'bg-[#0B1F17]/15 text-[#0B1F17]'
                          : 'bg-emerald-400/20 text-emerald-200'
                      }`}
                    >
                      {historyCount}
                    </span>
                  )}
                </div>
                <div
                  className={`text-[11px] truncate ${
                    active ? 'text-[#0B1F17]/75' : 'text-emerald-200/55'
                  }`}
                >
                  {item.desc}
                </div>
              </div>
            </button>
          );
        })}
      </nav>

      {/* User Card & Back to 3D Landing */}
      <div className="p-4 border-t border-white/10 space-y-2.5">
        <div className="flex items-center gap-3 rounded-xl bg-white/5 p-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-400/25 text-xs font-bold text-emerald-200">
            {user.avatarInitials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-bold text-white">
              {user.name}
            </div>
            <div className="truncate text-[11px] text-emerald-200/65">
              {user.farmName}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onBackToLanding}
          className="w-full flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 hover:bg-emerald-400/20 hover:border-emerald-300/40 hover:text-emerald-200 py-2 text-xs font-semibold text-emerald-100/85 transition cursor-pointer"
        >
          <Home className="h-3.5 w-3.5" />
          Kembali ke Beranda 3D
        </button>
      </div>
    </div>
  );

  const activeNavMeta = NAV_ITEMS.find((i) => i.id === activeTab)!;

  return (
    <div className="min-h-screen flex bg-[#F4F7F3]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[272px] shrink-0 sticky top-0 h-screen no-print">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-[280px] max-w-[85vw] h-full shadow-2xl">
            {renderSidebarContent()}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Utility Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-[#DCE6DE] bg-[#F4F7F3]/90 px-4 sm:px-7 py-3.5 backdrop-blur-md no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-lg border border-[#CBD9CE] bg-white p-2 text-[#10231A]"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-[#10231A] truncate">
                {activeNavMeta.label}
              </h1>
              <p className="text-xs text-[#547062] truncate hidden sm:block">
                {activeNavMeta.desc} · Berbasis eksperimen{' '}
                <span className="font-mono-num text-[#1F4D3A] font-medium">
                  CropWise_Final (1).ipynb
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onTabChange('predict')}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-[#1F4D3A] hover:bg-[#16392B] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
              Mulai Prediksi Baru
            </button>
            <button
              type="button"
              onClick={() => onTabChange('history')}
              className="flex items-center gap-2 rounded-xl border border-[#D4E1D7] bg-white px-2.5 py-1.5 hover:border-[#1F4D3A] transition cursor-pointer"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E4EFE7] text-[11px] font-bold text-[#1F4D3A]">
                {user.avatarInitials}
              </div>
              <div className="hidden md:block text-left pr-1">
                <div className="text-xs font-bold text-[#10231A] leading-tight">
                  {user.name}
                </div>
                <div className="text-[10px] text-[#5B7568] leading-tight">
                  {user.location}
                </div>
              </div>
            </button>
          </div>
        </header>

        {/* Active Page View */}
        <main className="flex-1 p-4 sm:p-7 max-w-[1480px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
