import React, { useState } from 'react';
import {
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  MapPin,
  Save,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import { CROP_METADATA } from '../data/cropMetadata';
import { PredictionHistoryItem, SoilInput, UserProfile } from '../types';

interface HistoryProfilePageProps {
  user: UserProfile;
  history: PredictionHistoryItem[];
  onUpdateUser: (next: UserProfile) => void;
  onDeleteHistory: (id: string) => void;
  onClearHistory: () => void;
  onLoadIntoStudio: (soil: SoilInput, plotName?: string) => void;
}

export const HistoryProfilePage: React.FC<HistoryProfilePageProps> = ({
  user,
  history,
  onUpdateUser,
  onDeleteHistory,
  onClearHistory,
  onLoadIntoStudio,
}) => {
  const [name, setName] = useState(user.name);
  const [farmName, setFarmName] = useState(user.farmName);
  const [location, setLocation] = useState(user.location);
  const [role, setRole] = useState(user.role);
  const [saved, setSaved] = useState(false);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const parts = name.trim().split(/\s+/);
    const initials =
      parts.length >= 2
        ? (parts[0][0] + parts[1][0]).toUpperCase()
        : name.slice(0, 2).toUpperCase();
    onUpdateUser({
      ...user,
      name: name.trim() || user.name,
      farmName: farmName.trim() || user.farmName,
      location: location.trim() || user.location,
      role: role.trim() || user.role,
      avatarInitials: initials || 'CW',
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2200);
  };

  const handleExportCSV = () => {
    const header =
      'timestamp,plot_name,model,top_crop,name_id,confidence_pct,N,P,K,temperature,humidity,ph,rainfall';
    const rows = history.map((h) => {
      const m = CROP_METADATA[h.topCrop];
      return [
        h.timestamp,
        `"${h.plotName.replace(/"/g, '""')}"`,
        h.model,
        h.topCrop,
        m?.nameId || h.topCrop,
        h.confidence,
        h.input.N,
        h.input.P,
        h.input.K,
        h.input.temperature,
        h.input.humidity,
        h.input.ph,
        h.input.rainfall,
      ].join(',');
    });
    const blob = new Blob([[header, ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `riwayat_cropwise_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 animate-fade-up items-start">
      {/* Left: Editable User Profile */}
      <div className="xl:col-span-4 rounded-2xl border border-[#DCE6DE] bg-white p-5 shadow-xs space-y-5">
        <div className="flex items-center gap-3.5 pb-4 border-b border-[#E8EFEA]">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1F4D3A] text-lg font-extrabold text-emerald-200 shadow-sm">
            {user.avatarInitials}
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-[#10231A] truncate">
              {user.name}
            </h2>
            <p className="text-xs text-[#5B7568] truncate">{user.email}</p>
            <div className="mt-1 inline-flex items-center gap-1 text-[11px] text-[#1F4D3A] font-medium">
              <Calendar className="h-3 w-3" />
              Bergabung {user.joinedAt}
            </div>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-[#274437] mb-1">
              Nama Lengkap
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B8477]" />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-[#CBD9CE] bg-[#F9FBF9] pl-9 pr-3 py-2 text-sm text-[#10231A] focus:border-[#1F4D3A] focus:bg-white outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#274437] mb-1">
              Nama Kebun / Instansi
            </label>
            <div className="relative">
              <Building2 className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B8477]" />
              <input
                type="text"
                value={farmName}
                onChange={(e) => setFarmName(e.target.value)}
                className="w-full rounded-xl border border-[#CBD9CE] bg-[#F9FBF9] pl-9 pr-3 py-2 text-sm text-[#10231A] focus:border-[#1F4D3A] focus:bg-white outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#274437] mb-1">
              Lokasi Lahan
            </label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B8477]" />
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full rounded-xl border border-[#CBD9CE] bg-[#F9FBF9] pl-9 pr-3 py-2 text-sm text-[#10231A] focus:border-[#1F4D3A] focus:bg-white outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#274437] mb-1">
              Peran
            </label>
            <input
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full rounded-xl border border-[#CBD9CE] bg-[#F9FBF9] px-3 py-2 text-sm text-[#10231A] focus:border-[#1F4D3A] focus:bg-white outline-none"
            />
          </div>

          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#1F4D3A] hover:bg-[#16392B] py-2.5 text-xs font-semibold text-white transition cursor-pointer"
          >
            {saved ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                Profil Diperbarui!
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Simpan Perubahan Profil
              </>
            )}
          </button>
        </form>
      </div>

      {/* Right: Saved Prediction History */}
      <div className="xl:col-span-8 rounded-2xl border border-[#DCE6DE] bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#10231A] flex items-center gap-2">
              <Clock className="h-4.5 w-4.5 text-[#1F4D3A]" />
              Riwayat Rekomendasi Lahan ({history.length})
            </h2>
            <p className="text-xs text-[#5B7568]">
              Buka kembali konfigurasi lahan mana pun ke Studio 3D atau ekspor ke CSV
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportCSV}
              disabled={history.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD9CE] bg-white hover:bg-[#F4F7F3] px-3 py-2 text-xs font-semibold text-[#10231A] cursor-pointer disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              Ekspor CSV
            </button>
            {history.length > 0 && (
              <button
                type="button"
                onClick={onClearHistory}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 px-3 py-2 text-xs font-semibold text-rose-700 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Bersihkan
              </button>
            )}
          </div>
        </div>

        {history.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#CBD9CE] bg-[#F8FBF9] py-12 text-center">
            <p className="text-sm font-semibold text-[#10231A]">
              Belum ada riwayat tersimpan
            </p>
            <p className="mt-1 text-xs text-[#5B7568]">
              Simpan hasil pengujian lahan dari halaman Prediksi &amp; Studio 3D.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {history.map((item) => {
              const m = CROP_METADATA[item.topCrop];
              const dtStr = new Date(item.timestamp).toLocaleString('id-ID', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              });
              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-[#E4EDE6] bg-[#FAFDFB] p-4 hover:border-[#1F4D3A]/40 transition"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white font-bold text-sm"
                        style={{ backgroundColor: m?.accentColor || '#1F4D3A' }}
                      >
                        {(m?.nameId || item.topCrop).slice(0, 2)}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold text-[#10231A]">
                            {item.plotName}
                          </h3>
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-[#1F4D3A]">
                            {m?.nameId || item.topCrop} · {item.confidence.toFixed(1)}%
                          </span>
                          <span className="rounded-full bg-[#EEF3EF] px-2 py-0.5 text-[10px] font-semibold text-[#456053]">
                            {item.model}
                          </span>
                        </div>
                        <div className="mt-1 text-[11px] text-[#607A6D]">
                          {dtStr}
                        </div>
                        <div className="mt-2 flex flex-wrap gap-1.5 font-mono-num text-[11px] text-[#355445]">
                          <span className="rounded-md bg-white border border-[#DCE6DE] px-2 py-0.5">
                            N:{item.input.N}
                          </span>
                          <span className="rounded-md bg-white border border-[#DCE6DE] px-2 py-0.5">
                            P:{item.input.P}
                          </span>
                          <span className="rounded-md bg-white border border-[#DCE6DE] px-2 py-0.5">
                            K:{item.input.K}
                          </span>
                          <span className="rounded-md bg-white border border-[#DCE6DE] px-2 py-0.5">
                            {item.input.temperature}°C
                          </span>
                          <span className="rounded-md bg-white border border-[#DCE6DE] px-2 py-0.5">
                            RH {item.input.humidity}%
                          </span>
                          <span className="rounded-md bg-white border border-[#DCE6DE] px-2 py-0.5">
                            pH {item.input.ph}
                          </span>
                          <span className="rounded-md bg-white border border-[#DCE6DE] px-2 py-0.5">
                            {item.input.rainfall}mm
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onLoadIntoStudio(item.input, item.plotName)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F4D3A] hover:bg-[#16392B] px-3 py-2 text-xs font-semibold text-white transition cursor-pointer"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
                        Buka 3D
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteHistory(item.id)}
                        title="Hapus Riwayat"
                        className="rounded-xl border border-[#DCE6DE] bg-white hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 p-2 text-[#6B8477] transition cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
