import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Clock,
  Database,
  FileSpreadsheet,
  GitBranch,
  Sparkles,
  Sprout,
  Trees,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CROP_METADATA, FEATURE_META, PRESET_SCENARIOS } from '../data/cropMetadata';
import { analyticsData, predictCrop } from '../lib/mlEngine';
import { PredictionHistoryItem, SoilInput, UserProfile } from '../types';
import { PlantTerrarium3D } from './PlantTerrarium3D';
import { NavTab } from './SidebarLayout';

interface OverviewPageProps {
  user: UserProfile;
  history: PredictionHistoryItem[];
  onNavigate: (tab: NavTab) => void;
  onLoadIntoStudio: (soil: SoilInput, plotName?: string) => void;
}

export const OverviewPage: React.FC<OverviewPageProps> = ({
  user,
  history,
  onNavigate,
  onLoadIntoStudio,
}) => {
  const [selectedPresetIdx, setSelectedPresetIdx] = useState(0);
  const activePreset = PRESET_SCENARIOS[selectedPresetIdx];

  const liveTop = useMemo(
    () => predictCrop(activePreset.values, 'Random Forest', 3),
    [activePreset]
  );

  const topCropMeta = CROP_METADATA[liveTop[0].crop] || CROP_METADATA.rice;

  const fiData = useMemo(() => {
    const rf = analyticsData.models.featureImportance['Random Forest'];
    const dt = analyticsData.models.featureImportance['Decision Tree'];
    return analyticsData.dataset.features
      .map((f) => ({
        feature: FEATURE_META[f].shortLabel,
        'Random Forest': rf[f],
        'Decision Tree': dt[f],
      }))
      .sort((a, b) => b['Random Forest'] - a['Random Forest']);
  }, []);

  const rfMetrics = analyticsData.models.metrics['Random Forest'];
  const dtMetrics = analyticsData.models.metrics['Decision Tree'];

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Editorial Hero Greeting */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0F2A1F] via-[#184030] to-[#1F533E] p-6 sm:p-8 text-white shadow-lg shadow-emerald-950/10">
        <div className="pointer-events-none absolute -right-12 -top-12 h-64 w-64 rounded-full bg-emerald-400/15 blur-3xl" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-300/25 bg-emerald-400/15 px-3 py-1 text-xs font-semibold text-emerald-200">
              <Sprout className="h-3.5 w-3.5" />
              {user.farmName} · {user.location}
            </div>
            <h2 className="font-display text-3xl sm:text-4xl leading-tight">
              Halo, <span className="italic text-emerald-300">{user.name}</span>.
              Siap menganalisis potensi lahan hari ini?
            </h2>
            <p className="text-sm text-emerald-100/80 leading-relaxed">
              Seluruh prediksi di dashboard ini dijalankan langsung oleh model{' '}
              <strong>Random Forest</strong> &amp; <strong>Decision Tree</strong>{' '}
              hasil pelatihan <code>CropWise_Final (1).ipynb</code> dengan 22
              komoditas pertanian dan visualisasi 3D interaktif.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('predict')}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-[#0B1F17] font-bold px-5 py-3 text-sm shadow-md transition cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              Buka Studio Prediksi 3D
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('batch')}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 hover:bg-white/20 text-white font-semibold px-4 py-3 text-sm transition cursor-pointer"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Simulasi Batch CSV
            </button>
          </div>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[#DCE6DE] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#557063]">
              Random Forest (Utama)
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-[#1F4D3A]">
              <Trees className="h-4.5 w-4.5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono-num text-3xl font-extrabold text-[#10231A]">
              {(rfMetrics.accuracy * 100).toFixed(2)}%
            </span>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
              CV {(analyticsData.models.cvScores['Random Forest'] * 100).toFixed(2)}%
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#5E786B]">
            200 trees · F1-Macro {(rfMetrics.f1_macro * 100).toFixed(2)}% pada 440 data uji
          </p>
        </div>

        <div className="rounded-2xl border border-[#DCE6DE] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#557063]">
              Decision Tree (Pembanding)
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
              <GitBranch className="h-4.5 w-4.5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono-num text-3xl font-extrabold text-[#10231A]">
              {(dtMetrics.accuracy * 100).toFixed(2)}%
            </span>
            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
              Depth 15
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#5E786B]">
            Kriteria Gini · Jalur keputusan transparan (XAI)
          </p>
        </div>

        <div className="rounded-2xl border border-[#DCE6DE] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#557063]">
              Dataset Tervalidasi
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-100 text-sky-800">
              <Database className="h-4.5 w-4.5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono-num text-3xl font-extrabold text-[#10231A]">
              {analyticsData.dataset.totalRows.toLocaleString('id-ID')}
            </span>
            <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700">
              {analyticsData.dataset.numClasses} Kelas
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#5E786B]">
            100 sampel/tanaman · 0 nilai kosong · 0 duplikat
          </p>
        </div>

        <div className="rounded-2xl border border-[#DCE6DE] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#557063]">
              Riwayat Lahan Tersimpan
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-100 text-violet-800">
              <Award className="h-4.5 w-4.5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono-num text-3xl font-extrabold text-[#10231A]">
              {history.length}
            </span>
            <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-700">
              Aktif
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#5E786B]">
            Tersimpan otomatis di perangkat Anda
          </p>
        </div>
      </div>

      {/* Interactive 3D Showcase + Feature Importance */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left: Live 3D Interactive Scenario Preview */}
        <div className="xl:col-span-7 rounded-2xl border border-[#DCE6DE] bg-white p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-[#10231A]">
                Pratinjau Ekosistem 3D &amp; Uji Cepat Preset
              </h3>
              <p className="text-xs text-[#5B7568]">
                Pilih skenario iklim-tanah untuk melihat simulasi 3D tanaman dan hasil Random Forest
              </p>
            </div>
            <button
              type="button"
              onClick={() => onLoadIntoStudio(activePreset.values, activePreset.name)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#E6F0E9] hover:bg-[#1F4D3A] hover:text-white px-3 py-1.5 text-xs font-semibold text-[#1F4D3A] transition cursor-pointer"
            >
              Ubah di Studio
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Preset pills */}
          <div className="flex flex-wrap gap-1.5">
            {PRESET_SCENARIOS.map((sc, idx) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => setSelectedPresetIdx(idx)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  idx === selectedPresetIdx
                    ? 'bg-[#1F4D3A] text-white shadow-xs'
                    : 'bg-[#EEF3EF] text-[#355445] hover:bg-[#DCE7DF]'
                }`}
              >
                {sc.name.replace('Preset Notebook: ', '')}
              </button>
            ))}
          </div>

          <PlantTerrarium3D
            cropId={liveTop[0].crop}
            soil={activePreset.values}
            heightClass="h-[420px] sm:h-[460px]"
            heroScale
          />

          {/* Live Prediction Footer Strip */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-[#F4F8F5] border border-[#DCE6DE] p-4">
            <div className="flex items-center gap-3">
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white font-bold text-lg shadow-xs"
                style={{ backgroundColor: topCropMeta.accentColor }}
              >
                {topCropMeta.nameId.slice(0, 2)}
              </div>
              <div>
                <div className="text-xs text-[#547062]">
                  Rekomendasi Random Forest
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold text-[#10231A]">
                    {topCropMeta.nameId}
                  </span>
                  <span className="text-xs italic text-[#5B7568]">
                    ({topCropMeta.scientificName})
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="text-right">
                <div className="text-[11px] text-[#547062]">Probabilitas</div>
                <div className="font-mono-num text-xl font-extrabold text-[#1F4D3A]">
                  {liveTop[0].percentage.toFixed(2)}%
                </div>
              </div>
              <div className="h-9 w-px bg-[#D5E1D8] hidden sm:block" />
              <div className="text-xs text-[#4C685B] hidden sm:block">
                <div>Panen: <strong>{topCropMeta.harvestDays}</strong></div>
                <div>Kebutuhan Air: <strong>{topCropMeta.waterNeed}</strong></div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Feature Importance + Recent History */}
        <div className="xl:col-span-5 flex flex-col gap-6">
          {/* Feature Importance Card */}
          <div className="rounded-2xl border border-[#DCE6DE] bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-base font-bold text-[#10231A]">
                  Kontribusi 7 Parameter Model (%)
                </h3>
                <p className="text-xs text-[#5B7568]">
                  Curah hujan (22,08%) &amp; kelembapan (22,02%) paling dominan
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('analytics')}
                className="text-xs font-semibold text-[#1F4D3A] hover:underline cursor-pointer"
              >
                Lihat Evaluasi →
              </button>
            </div>
            <div className="h-[225px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={fiData}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 4, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5ECE6" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11, fill: '#5B7568' }} unit="%" />
                  <YAxis
                    type="category"
                    dataKey="feature"
                    width={76}
                    tick={{ fontSize: 11, fill: '#10231A', fontWeight: 600 }}
                  />
                  <Tooltip
                    formatter={(val: number) => [`${val.toFixed(2)}%`, '']}
                    contentStyle={{
                      borderRadius: 12,
                      border: '1px solid #D5E2D8',
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="Random Forest" fill="#1F4D3A" radius={[0, 6, 6, 0]} barSize={10} />
                  <Bar dataKey="Decision Tree" fill="#9CB59A" radius={[0, 6, 6, 0]} barSize={10} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Recent History Card */}
          <div className="flex-1 rounded-2xl border border-[#DCE6DE] bg-white p-5 shadow-xs flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#1F4D3A]" />
                <h3 className="text-base font-bold text-[#10231A]">
                  Prediksi Terbaru
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="text-xs font-semibold text-[#1F4D3A] hover:underline cursor-pointer"
              >
                Semua Riwayat →
              </button>
            </div>

            {history.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center py-8 text-center text-xs text-[#607A6D]">
                Belum ada riwayat prediksi tersimpan.
              </div>
            ) : (
              <div className="space-y-2.5 flex-1">
                {history.slice(0, 3).map((item) => {
                  const cm = CROP_METADATA[item.topCrop];
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#E5EDE7] bg-[#F9FBF9] p-3 hover:border-[#1F4D3A]/40 transition"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-[#10231A]">
                          {item.plotName}
                        </div>
                        <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[#5B7568]">
                          <span className="font-semibold text-[#1F4D3A]">
                            {cm ? cm.nameId : item.topCrop}
                          </span>
                          <span>·</span>
                          <span className="font-mono-num">
                            {item.confidence.toFixed(1)}%
                          </span>
                          <span>·</span>
                          <span>{item.model}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onLoadIntoStudio(item.input, item.plotName)}
                        className="shrink-0 rounded-lg border border-[#CBD9CE] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#1F4D3A] hover:bg-[#1F4D3A] hover:text-white transition cursor-pointer"
                      >
                        Buka
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Quick Navigation Shortcuts */}
            <div className="mt-4 pt-3 border-t border-[#E6EEE8] grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onNavigate('catalog')}
                className="flex items-center gap-2 rounded-xl bg-[#F3F7F4] hover:bg-[#E6EFE8] px-3 py-2 text-xs font-semibold text-[#1F4D3A] transition cursor-pointer"
              >
                <BookOpen className="h-3.5 w-3.5" />
                22 Ensiklopedia
              </button>
              <button
                type="button"
                onClick={() => onNavigate('analytics')}
                className="flex items-center gap-2 rounded-xl bg-[#F3F7F4] hover:bg-[#E6EFE8] px-3 py-2 text-xs font-semibold text-[#1F4D3A] transition cursor-pointer"
              >
                <BarChart3 className="h-3.5 w-3.5" />
                Confusion Matrix
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
