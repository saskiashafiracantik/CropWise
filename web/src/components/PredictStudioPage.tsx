import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookmarkCheck,
  CheckCircle2,
  Download,
  GitBranch,
  Info,
  Printer,
  RotateCcw,
  Shuffle,
  Sparkles,
  Sprout,
  Trees,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CROP_METADATA,
  FEATURE_META,
  PRESET_SCENARIOS,
} from '../data/cropMetadata';
import {
  analyzeParameterGaps,
  buildRadarComparison,
  getDecisionPath,
  predictCrop,
} from '../lib/mlEngine';
import {
  FeatureKey,
  ModelName,
  PredictionHistoryItem,
  SoilInput,
} from '../types';
import { PlantTerrarium3D } from './PlantTerrarium3D';

interface PredictStudioPageProps {
  soil: SoilInput;
  plotName: string;
  onChangeSoil: (next: SoilInput) => void;
  onChangePlotName: (name: string) => void;
  onSaveHistory: (item: PredictionHistoryItem) => void;
}

const FEATURES: FeatureKey[] = [
  'N',
  'P',
  'K',
  'temperature',
  'humidity',
  'ph',
  'rainfall',
];

export const PredictStudioPage: React.FC<PredictStudioPageProps> = ({
  soil,
  plotName,
  onChangeSoil,
  onChangePlotName,
  onSaveHistory,
}) => {
  const [modelMode, setModelMode] = useState<'Random Forest' | 'Decision Tree' | 'Compare'>(
    'Random Forest'
  );
  const [savedToast, setSavedToast] = useState(false);

  const rfTop5 = useMemo(() => predictCrop(soil, 'Random Forest', 5), [soil]);
  const dtTop5 = useMemo(() => predictCrop(soil, 'Decision Tree', 5), [soil]);

  const activeModel: ModelName =
    modelMode === 'Decision Tree' ? 'Decision Tree' : 'Random Forest';
  const activeTop5 = activeModel === 'Decision Tree' ? dtTop5 : rfTop5;
  const primary = activeTop5[0];
  const meta = CROP_METADATA[primary.crop] || CROP_METADATA.rice;

  const gaps = useMemo(
    () => analyzeParameterGaps(soil, primary.crop),
    [soil, primary.crop]
  );

  const radarData = useMemo(
    () => buildRadarComparison(soil, primary.crop),
    [soil, primary.crop]
  );

  const decisionPath = useMemo(() => getDecisionPath(soil), [soil]);

  const overallFitScore = useMemo(() => {
    if (!gaps.length) return 100;
    return Math.round(gaps.reduce((sum, g) => sum + g.score, 0) / gaps.length);
  }, [gaps]);

  const modelsAgree = rfTop5[0].crop === dtTop5[0].crop;

  const updateField = (key: FeatureKey, val: number) => {
    if (Number.isNaN(val)) return;
    const { min, max } = FEATURE_META[key];
    const clamped = Math.max(min, Math.min(max, val));
    onChangeSoil({ ...soil, [key]: clamped });
  };

  const handleRandomize = () => {
    const pick =
      PRESET_SCENARIOS[Math.floor(Math.random() * PRESET_SCENARIOS.length)];
    // Perturb slightly around a realistic scenario so it generates varied interesting predictions
    const jitter = (v: number, pct: number, min: number, max: number, dec = 1) => {
      const delta = (Math.random() * 2 - 1) * v * pct;
      return Number(Math.max(min, Math.min(max, v + delta)).toFixed(dec));
    };
    onChangeSoil({
      N: jitter(pick.values.N, 0.25, 0, 140, 0),
      P: jitter(pick.values.P, 0.25, 5, 145, 0),
      K: jitter(pick.values.K, 0.25, 5, 205, 0),
      temperature: jitter(pick.values.temperature, 0.12, 8, 44, 1),
      humidity: jitter(pick.values.humidity, 0.12, 14, 100, 1),
      ph: jitter(pick.values.ph, 0.1, 3.5, 9.9, 1),
      rainfall: jitter(pick.values.rainfall, 0.22, 20, 298, 1),
    });
    onChangePlotName(`Simulasi Acak #${Math.floor(100 + Math.random() * 900)}`);
  };

  const handleResetNotebook = () => {
    const nb = PRESET_SCENARIOS[0];
    onChangeSoil({ ...nb.values });
    onChangePlotName(nb.name);
  };

  const handleSave = () => {
    const record: PredictionHistoryItem = {
      id: `pred-${Date.now()}`,
      timestamp: new Date().toISOString(),
      plotName: plotName.trim() || 'Lahan Tanpa Nama',
      model: activeModel,
      input: { ...soil },
      topCrop: primary.crop,
      confidence: primary.percentage,
      top5: activeTop5,
    };
    onSaveHistory(record);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
  };

  const handleDownloadReport = () => {
    const payload = {
      generatedAt: new Date().toISOString(),
      plotName,
      modelUsed: activeModel,
      soilInput: soil,
      recommendation: {
        cropId: primary.crop,
        nameIndonesian: meta.nameId,
        scientificName: meta.scientificName,
        confidencePercent: primary.percentage,
        agronomicFitScore: overallFitScore,
      },
      top5Predictions: activeTop5,
      parameterGapAnalysis: gaps,
      decisionTreeRules: decisionPath,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cropwise-report-${primary.crop}-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const barChartData = activeTop5.map((item) => {
    const cm = CROP_METADATA[item.crop];
    const dtMatch = dtTop5.find((d) => d.crop === item.crop);
    const rfMatch = rfTop5.find((r) => r.crop === item.crop);
    return {
      name: cm ? cm.nameId : item.crop,
      cropId: item.crop,
      prob: item.percentage,
      'Random Forest': rfMatch ? rfMatch.percentage : 0,
      'Decision Tree': dtMatch ? dtMatch.percentage : 0,
      color: cm ? cm.accentColor : '#1F4D3A',
    };
  });

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Top Toolbar: Presets & Model Mode */}
      <div className="rounded-2xl border border-[#DCE6DE] bg-white p-4 shadow-xs space-y-3 no-print">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Model Mode Selector */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#547062] mr-1">
              Model AI:
            </span>
            {(
              [
                { id: 'Random Forest', label: 'Random Forest (99,55%)', icon: Trees },
                { id: 'Decision Tree', label: 'Decision Tree (98,18%)', icon: GitBranch },
                { id: 'Compare', label: 'Bandingkan Keduanya', icon: Sparkles },
              ] as const
            ).map((m) => {
              const Icon = m.icon;
              const active = modelMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setModelMode(m.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-[#1F4D3A] text-white shadow-xs'
                      : 'bg-[#EEF3EF] text-[#355445] hover:bg-[#DCE7DF]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {m.label}
                </button>
              );
            })}
          </div>

          {/* Utility Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRandomize}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD9CE] bg-white hover:bg-[#F4F7F3] px-3 py-2 text-xs font-semibold text-[#10231A] transition cursor-pointer"
            >
              <Shuffle className="h-3.5 w-3.5 text-[#1F4D3A]" />
              Acak Lahan
            </button>
            <button
              type="button"
              onClick={handleResetNotebook}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD9CE] bg-white hover:bg-[#F4F7F3] px-3 py-2 text-xs font-semibold text-[#10231A] transition cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#1F4D3A]" />
              Reset Preset Padi
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition cursor-pointer"
            >
              <BookmarkCheck className="h-3.5 w-3.5" />
              {savedToast ? 'Tersimpan!' : 'Simpan Riwayat'}
            </button>
            <button
              type="button"
              onClick={handleDownloadReport}
              title="Unduh Laporan JSON"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD9CE] bg-white hover:bg-[#F4F7F3] px-3 py-2 text-xs font-semibold text-[#10231A] transition cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              JSON
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              title="Cetak / Simpan sebagai PDF"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD9CE] bg-white hover:bg-[#F4F7F3] px-3 py-2 text-xs font-semibold text-[#10231A] transition cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              PDF
            </button>
          </div>
        </div>

        {/* Preset Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-1 border-t border-[#EDF2EE]">
          <span className="text-[11px] font-semibold text-[#5C776A] shrink-0 mr-1">
            Preset Cepat:
          </span>
          {PRESET_SCENARIOS.map((sc) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => {
                onChangeSoil({ ...sc.values });
                onChangePlotName(sc.name);
              }}
              className="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-[#D4E1D7] bg-[#F8FBF9] hover:border-[#1F4D3A] hover:bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-[#234334] transition cursor-pointer"
            >
              <span>{sc.name}</span>
              <span className="rounded-full bg-emerald-100 px-1.5 py-0.2 text-[10px] text-[#1F4D3A]">
                {sc.badge}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Main Split Studio: Left Sliders (4 cols) | Right HUGE 3D Terrarium (8 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: 7 Parameter Controls */}
        <div className="xl:col-span-4 rounded-2xl border border-[#DCE6DE] bg-white p-4 sm:p-5 shadow-xs space-y-3.5">
          <div>
            <h2 className="text-base font-bold text-[#10231A]">
              Parameter Tanah &amp; Iklim (7 Fitur)
            </h2>
            <p className="text-xs text-[#5B7568]">
              Geser slider untuk mengubah prediksi &amp; simulasi 3D secara langsung
            </p>
          </div>

          {/* Plot Name */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#547062] mb-1">
              Nama Blok / Lahan Pengujian
            </label>
            <input
              type="text"
              value={plotName}
              onChange={(e) => onChangePlotName(e.target.value)}
              placeholder="Contoh: Blok A1 — Sawah Utara"
              className="w-full rounded-xl border border-[#CBD9CE] bg-[#F9FBF9] px-3 py-2 text-xs sm:text-sm font-medium text-[#10231A] focus:border-[#1F4D3A] focus:bg-white focus:ring-2 focus:ring-[#1F4D3A]/15 outline-none transition"
            />
          </div>

          {/* 7 Interactive Feature Sliders */}
          <div className="space-y-2.5 pt-0.5">
            {FEATURES.map((key) => {
              const fm = FEATURE_META[key];
              const gap = gaps.find((g) => g.feature === key);
              return (
                <div
                  key={key}
                  className="rounded-xl border border-[#E6EEE8] bg-[#FAFDFB] px-3 py-2.5 transition hover:border-[#BDD1C3]"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: fm.color }}
                      />
                      <span className="text-xs font-bold text-[#10231A] truncate">
                        {fm.label}
                      </span>
                      {gap && (
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold shrink-0 ${
                            gap.status === 'optimal'
                              ? 'bg-emerald-100 text-emerald-800'
                              : gap.status === 'low'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {gap.status === 'optimal'
                            ? 'Optimal'
                            : gap.status === 'low'
                            ? 'Rendah'
                            : 'Tinggi'}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <input
                        type="number"
                        step={fm.step}
                        min={fm.min}
                        max={fm.max}
                        value={soil[key]}
                        onChange={(e) => updateField(key, parseFloat(e.target.value))}
                        className="w-16 rounded-lg border border-[#CBD9CE] bg-white px-1.5 py-0.5 text-right font-mono-num text-xs font-bold text-[#10231A] focus:border-[#1F4D3A] outline-none"
                      />
                      <span className="text-[10px] font-medium text-[#5B7568] w-8">
                        {fm.unit}
                      </span>
                    </div>
                  </div>

                  <input
                    type="range"
                    min={fm.min}
                    max={fm.max}
                    step={fm.step}
                    value={soil[key]}
                    onChange={(e) => updateField(key, parseFloat(e.target.value))}
                    className="crop-slider"
                  />

                  <div className="mt-1 flex items-center justify-between text-[10px] text-[#6B8477]">
                    <span>{fm.min}</span>
                    {gap && (
                      <span className="font-medium text-[#2A5944]">
                        Ideal: {gap.idealMin.toFixed(1)}–{gap.idealMax.toFixed(1)}
                      </span>
                    )}
                    <span>{fm.max}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: MASSIVE Interactive 3D Plant Studio + Primary Result Banner */}
        <div className="xl:col-span-8 space-y-5">
          {/* Large Commanding 3D Terrarium */}
          <div className="rounded-3xl border border-[#DCE6DE] bg-white p-3 sm:p-4 shadow-sm space-y-3">
            <PlantTerrarium3D
              cropId={primary.crop}
              soil={soil}
              heightClass="h-[460px] sm:h-[540px] lg:h-[600px] xl:h-[630px]"
              heroScale
              showControls
            />

            {/* Quick Live Outcome Ribbon directly attached below 3D viewport */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#F4F8F5] border border-[#DCE6DE] px-4 py-3">
              <div className="flex items-center gap-3">
                <div
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white font-bold text-base shadow-xs"
                  style={{ backgroundColor: meta.accentColor }}
                >
                  {meta.nameId.slice(0, 2)}
                </div>
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#547062]">
                    Hasil Rekomendasi #1 · {activeModel}
                  </div>
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="text-xl font-extrabold text-[#10231A]">
                      {meta.nameId}
                    </span>
                    <span className="text-xs italic text-[#5B7568]">
                      ({meta.scientificName})
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right">
                  <div className="text-[11px] text-[#547062]">Probabilitas</div>
                  <div className="font-mono-num text-2xl font-extrabold text-[#1F4D3A]">
                    {primary.percentage.toFixed(2)}%
                  </div>
                </div>
                <div className="h-9 w-px bg-[#D5E1D8]" />
                <div className="text-right">
                  <div className="text-[11px] text-[#547062]">Kecocokan</div>
                  <div className="font-mono-num text-lg font-extrabold text-emerald-700">
                    {overallFitScore}/100
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Side-by-side Model Comparison Strip (visible in Compare mode or always subtle) */}
          {modelMode === 'Compare' && (
            <div className="rounded-2xl border border-[#CBDCD0] bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-[#10231A]">
                  Perbandingan Langsung: Random Forest vs Decision Tree
                </h3>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    modelsAgree
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {modelsAgree ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" /> Kedua Model Sepakat
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="h-3.5 w-3.5" /> Hasil Berbeda — Utamakan Random Forest
                    </>
                  )}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                    Random Forest (Utama · 99,55%)
                  </div>
                  <div className="mt-1 flex items-baseline justify-between">
                    <span className="text-lg font-extrabold text-[#10231A]">
                      {CROP_METADATA[rfTop5[0].crop]?.nameId || rfTop5[0].crop}
                    </span>
                    <span className="font-mono-num text-lg font-extrabold text-[#1F4D3A]">
                      {rfTop5[0].percentage.toFixed(2)}%
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-[#4C685B]">
                    Alternatif #2: {CROP_METADATA[rfTop5[1].crop]?.nameId} ({rfTop5[1].percentage.toFixed(2)}%)
                  </div>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-amber-900">
                    Decision Tree (Pembanding · 98,18%)
                  </div>
                  <div className="mt-1 flex items-baseline justify-between">
                    <span className="text-lg font-extrabold text-[#10231A]">
                      {CROP_METADATA[dtTop5[0].crop]?.nameId || dtTop5[0].crop}
                    </span>
                    <span className="font-mono-num text-lg font-extrabold text-amber-800">
                      {dtTop5[0].percentage.toFixed(2)}%
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-[#6B5A3A]">
                    Kedalaman jalur keputusan: {decisionPath.length} aturan
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Primary Recommendation Hero Card */}
          <div className="rounded-2xl border border-[#DCE6DE] bg-white p-5 sm:p-6 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[#E8EFEA] pb-5">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#1F4D3A] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    <Sprout className="h-3 w-3 text-emerald-300" />
                    Rekomendasi #1 · {activeModel}
                  </span>
                  <span className="rounded-full bg-[#EEF3EF] px-2.5 py-0.5 text-[11px] font-semibold text-[#365445]">
                    {meta.category}
                  </span>
                </div>
                <h2 className="font-display text-3xl sm:text-4xl text-[#10231A]">
                  {meta.nameId}{' '}
                  <span className="text-lg sm:text-xl italic text-[#567164]">
                    ({meta.scientificName})
                  </span>
                </h2>
                <p className="text-sm text-[#4A6558] leading-relaxed">
                  {meta.summary}
                </p>
              </div>

              {/* Confidence & Agronomic Fit Box */}
              <div className="shrink-0 flex sm:flex-col items-center sm:items-end justify-between gap-3 rounded-2xl bg-[#F3F8F4] border border-[#DCE7DF] px-4 py-3 min-w-[165px]">
                <div className="text-left sm:text-right">
                  <div className="text-[11px] font-semibold text-[#547062]">
                    Probabilitas Model
                  </div>
                  <div className="font-mono-num text-3xl font-extrabold text-[#1F4D3A]">
                    {primary.percentage.toFixed(2)}%
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] font-semibold text-[#547062]">
                    Skor Kecocokan Lahan
                  </div>
                  <div className="font-mono-num text-sm font-bold text-emerald-700">
                    {overallFitScore} / 100
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Agronomic Specs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl bg-[#F8FBF9] border border-[#E5EEE7] p-3">
                <div className="text-[11px] text-[#5B7568]">Estimasi Panen</div>
                <div className="mt-0.5 text-xs font-bold text-[#10231A]">
                  {meta.harvestDays}
                </div>
              </div>
              <div className="rounded-xl bg-[#F8FBF9] border border-[#E5EEE7] p-3">
                <div className="text-[11px] text-[#5B7568]">Kebutuhan Air</div>
                <div className="mt-0.5 text-xs font-bold text-[#10231A]">
                  {meta.waterNeed}
                </div>
              </div>
              <div className="rounded-xl bg-[#F8FBF9] border border-[#E5EEE7] p-3">
                <div className="text-[11px] text-[#5B7568]">Zona Iklim</div>
                <div className="mt-0.5 text-xs font-bold text-[#10231A]">
                  {meta.climateZone}
                </div>
              </div>
              <div className="rounded-xl bg-[#F8FBF9] border border-[#E5EEE7] p-3">
                <div className="text-[11px] text-[#5B7568]">Tanah Ideal</div>
                <div className="mt-0.5 text-xs font-bold text-[#10231A] line-clamp-2">
                  {meta.soilType}
                </div>
              </div>
            </div>

            {/* Cultivation Tips */}
            <div className="rounded-xl bg-emerald-50/60 border border-emerald-200/70 p-4">
              <div className="text-xs font-bold uppercase tracking-wider text-[#1F4D3A] mb-2">
                Panduan Budidaya &amp; Potensi Ekonomi
              </div>
              <ul className="space-y-1.5 text-xs text-[#244335]">
                {meta.cultivationTips.map((tip, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 pt-2.5 border-t border-emerald-200/60 text-xs text-[#1F4D3A] font-medium flex items-center gap-1.5">
                <Info className="h-3.5 w-3.5 shrink-0" />
                {meta.economicNote}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Analytical Row: Top-5 Probabilities + Radar Profile */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top-5 Probability Distribution */}
        <div className="rounded-2xl border border-[#DCE6DE] bg-white p-5 shadow-xs">
          <div className="mb-3">
            <h3 className="text-base font-bold text-[#10231A]">
              Top-5 Probabilitas Rekomendasi ({modelMode === 'Compare' ? 'RF vs DT' : activeModel})
            </h3>
            <p className="text-xs text-[#5B7568]">
              Nilai langsung dari <code>predict_proba()</code> model terlatih
            </p>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={barChartData}
                layout="vertical"
                margin={{ top: 6, right: 24, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E5ECE6" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#5B7568' }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={95}
                  tick={{ fontSize: 12, fill: '#10231A', fontWeight: 600 }}
                />
                <Tooltip
                  formatter={(v: number) => [`${v.toFixed(2)}%`, 'Probabilitas']}
                  contentStyle={{ borderRadius: 12, border: '1px solid #D5E2D8', fontSize: 12 }}
                />
                {modelMode === 'Compare' ? (
                  <>
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="Random Forest" fill="#1F4D3A" radius={[0, 6, 6, 0]} barSize={12} />
                    <Bar dataKey="Decision Tree" fill="#9CB59A" radius={[0, 6, 6, 0]} barSize={12} />
                  </>
                ) : (
                  <Bar dataKey="prob" radius={[0, 8, 8, 0]} barSize={22}>
                    {barChartData.map((entry, idx) => (
                      <Cell
                        key={entry.cropId}
                        fill={idx === 0 ? '#1F4D3A' : '#8EB096'}
                      />
                    ))}
                  </Bar>
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Radar Chart: User Soil vs Ideal Crop Profile */}
        <div className="rounded-2xl border border-[#DCE6DE] bg-white p-5 shadow-xs">
          <div className="mb-3">
            <h3 className="text-base font-bold text-[#10231A]">
              Profil Lahan Anda vs Ideal {meta.nameId}
            </h3>
            <p className="text-xs text-[#5B7568]">
              Skala ternormalisasi 0–100 terhadap rentang global dataset (2.200 sampel)
            </p>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData} outerRadius="74%">
                <PolarGrid stroke="#DCE6DE" />
                <PolarAngleAxis
                  dataKey="feature"
                  tick={{ fontSize: 11, fill: '#10231A', fontWeight: 600 }}
                />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10 }} />
                <Radar
                  name={`Ideal ${meta.nameId}`}
                  dataKey="idealTanaman"
                  stroke="#9CB59A"
                  fill="#9CB59A"
                  fillOpacity={0.32}
                  strokeWidth={2}
                />
                <Radar
                  name="Lahan Anda"
                  dataKey="lahanAnda"
                  stroke="#1F4D3A"
                  fill="#1F4D3A"
                  fillOpacity={0.42}
                  strokeWidth={2.5}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: '1px solid #D5E2D8', fontSize: 12 }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Gap Analysis & Agronomic Action Table + Decision Tree XAI Path */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Fertilizer & Irrigation Gap Analysis */}
        <div className="xl:col-span-7 rounded-2xl border border-[#DCE6DE] bg-white p-5 shadow-xs">
          <h3 className="text-base font-bold text-[#10231A]">
            Analisis Kesenjangan Hara &amp; Rekomendasi Tindakan ({meta.nameId})
          </h3>
          <p className="text-xs text-[#5B7568] mb-4">
            Membandingkan nilai input Anda terhadap kuartil optimal (P25–P75) dataset {meta.nameId}
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E3ECE5] text-[11px] uppercase tracking-wider text-[#547062]">
                  <th className="py-2 pr-3">Parameter</th>
                  <th className="py-2 px-2">Input Anda</th>
                  <th className="py-2 px-2">Rentang Ideal</th>
                  <th className="py-2 px-2">Status</th>
                  <th className="py-2 pl-2">Rekomendasi Agronomis</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3EF]">
                {gaps.map((g) => (
                  <tr key={g.feature} className="hover:bg-[#F9FBF9]">
                    <td className="py-2.5 pr-3 font-bold text-[#10231A] whitespace-nowrap">
                      {g.label}
                    </td>
                    <td className="py-2.5 px-2 font-mono-num font-bold text-[#10231A] whitespace-nowrap">
                      {g.actual.toFixed(1)} {g.unit}
                    </td>
                    <td className="py-2.5 px-2 font-mono-num text-[#4D685B] whitespace-nowrap">
                      {g.idealMin.toFixed(1)}–{g.idealMax.toFixed(1)}
                    </td>
                    <td className="py-2.5 px-2 whitespace-nowrap">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          g.status === 'optimal'
                            ? 'bg-emerald-100 text-emerald-800'
                            : g.status === 'low'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {g.status === 'optimal'
                          ? 'Optimal'
                          : g.status === 'low'
                          ? 'Di Bawah Ideal'
                          : 'Di Atas Ideal'}
                      </span>
                    </td>
                    <td className="py-2.5 pl-2 text-[#456053] leading-snug">
                      {g.advice}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Explainable AI: Decision Tree Exact Rule Path */}
        <div className="xl:col-span-5 rounded-2xl border border-[#DCE6DE] bg-white p-5 shadow-xs flex flex-col">
          <div className="flex items-center gap-2 mb-1">
            <GitBranch className="h-4.5 w-4.5 text-[#1F4D3A]" />
            <h3 className="text-base font-bold text-[#10231A]">
              Jalur Keputusan Model (Explainable AI)
            </h3>
          </div>
          <p className="text-xs text-[#5B7568] mb-4">
            Aturan percabangan nyata dari <code>DecisionTreeClassifier</code> (max_depth=15, gini) untuk input Anda
          </p>

          <div className="space-y-2 flex-1">
            {decisionPath.map((step) => {
              const fm = FEATURE_META[step.feature];
              return (
                <div
                  key={step.depth}
                  className="flex items-center gap-3 rounded-xl border border-[#E5EDE7] bg-[#F8FBF9] px-3 py-2 text-xs"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1F4D3A] font-mono-num text-[11px] font-bold text-white">
                    {step.depth}
                  </span>
                  <div className="flex-1 min-w-0">
                    <span className="font-bold text-[#10231A]">{fm.label}</span>{' '}
                    <span className="font-mono-num text-[#1F4D3A] font-semibold">
                      {step.operator} {step.threshold} {fm.unit}
                    </span>
                  </div>
                  <span className="shrink-0 rounded-md bg-emerald-100 px-2 py-0.5 font-mono-num text-[11px] font-bold text-emerald-900">
                    ={step.actualValue}
                  </span>
                </div>
              );
            })}

            {/* Leaf Outcome */}
            <div className="flex items-center justify-between rounded-xl bg-[#1F4D3A] px-3.5 py-2.5 text-xs text-white">
              <span className="font-semibold">Daun Keputusan (Leaf Node):</span>
              <span className="font-bold text-emerald-300">
                {CROP_METADATA[dtTop5[0].crop]?.nameId || dtTop5[0].crop} (
                {dtTop5[0].percentage.toFixed(1)}%)
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
