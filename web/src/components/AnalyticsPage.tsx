import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Database,
  Grid3X3,
  Info,
  Search,
  SlidersHorizontal,
  TableProperties,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CROP_METADATA, FEATURE_META } from '../data/cropMetadata';
import { analyticsData } from '../lib/mlEngine';
import { FeatureKey, ModelName } from '../types';

type SubTab = 'performance' | 'confusion' | 'report' | 'eda';

export const AnalyticsPage: React.FC = () => {
  const [subTab, setSubTab] = useState<SubTab>('performance');
  const [cmModel, setCmModel] = useState<ModelName>('Random Forest');
  const [zoomYAxis, setZoomYAxis] = useState(true);
  const [edaFeature, setEdaFeature] = useState<FeatureKey>('rainfall');
  const [reportSearch, setReportSearch] = useState('');
  const [hoveredCell, setHoveredCell] = useState<{
    actual: string;
    predicted: string;
    count: number;
  } | null>(null);

  const classes = analyticsData.dataset.classes;
  const features = analyticsData.dataset.features;
  const rfM = analyticsData.models.metrics['Random Forest'];
  const dtM = analyticsData.models.metrics['Decision Tree'];

  const comparisonChartData = [
    {
      metric: 'Accuracy',
      'Decision Tree': Number((dtM.accuracy * 100).toFixed(2)),
      'Random Forest': Number((rfM.accuracy * 100).toFixed(2)),
    },
    {
      metric: 'Precision',
      'Decision Tree': Number((dtM.precision_macro * 100).toFixed(2)),
      'Random Forest': Number((rfM.precision_macro * 100).toFixed(2)),
    },
    {
      metric: 'Recall',
      'Decision Tree': Number((dtM.recall_macro * 100).toFixed(2)),
      'Random Forest': Number((rfM.recall_macro * 100).toFixed(2)),
    },
    {
      metric: 'F1-Score',
      'Decision Tree': Number((dtM.f1_macro * 100).toFixed(2)),
      'Random Forest': Number((rfM.f1_macro * 100).toFixed(2)),
    },
  ];

  const fiChartData = useMemo(() => {
    const dtFi = analyticsData.models.featureImportance['Decision Tree'];
    const rfFi = analyticsData.models.featureImportance['Random Forest'];
    return features
      .map((f) => ({
        feature: FEATURE_META[f].label,
        'Decision Tree': dtFi[f],
        'Random Forest': rfFi[f],
      }))
      .sort((a, b) => b['Random Forest'] - a['Random Forest']);
  }, [features]);

  const activeMatrix = analyticsData.models.confusionMatrix[cmModel];

  const matrixErrors = useMemo(() => {
    const errs: { actual: string; predicted: string; count: number }[] = [];
    activeMatrix.forEach((row, i) => {
      row.forEach((val, j) => {
        if (i !== j && val > 0) {
          errs.push({ actual: classes[i], predicted: classes[j], count: val });
        }
      });
    });
    return errs;
  }, [activeMatrix, classes]);

  const filteredClasses = useMemo(() => {
    const q = reportSearch.trim().toLowerCase();
    if (!q) return classes;
    return classes.filter((c) => {
      const m = CROP_METADATA[c];
      return (
        c.toLowerCase().includes(q) ||
        m?.nameId.toLowerCase().includes(q) ||
        m?.category.toLowerCase().includes(q)
      );
    });
  }, [classes, reportSearch]);

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Sub-navigation tabs */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#DCE6DE] bg-white p-2 shadow-xs">
        {(
          [
            { id: 'performance', label: 'Performa & Feature Importance', icon: BarChart3 },
            { id: 'confusion', label: 'Confusion Matrix (22×22)', icon: Grid3X3 },
            { id: 'report', label: 'Laporan per Kelas (22)', icon: TableProperties },
            { id: 'eda', label: 'Eksplorasi Dataset & Korelasi', icon: Database },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition cursor-pointer ${
                active
                  ? 'bg-[#1F4D3A] text-white shadow-xs'
                  : 'text-[#3F5C4E] hover:bg-[#EFF4F0]'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: PERFORMANCE & FEATURE IMPORTANCE */}
      {subTab === 'performance' && (
        <div className="space-y-6">
          {/* Metrics & Best Hyperparameters Table */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            <div className="xl:col-span-7 rounded-2xl border border-[#DCE6DE] bg-white p-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div>
                  <h2 className="text-base font-bold text-[#10231A]">
                    Perbandingan Metrik Evaluasi (Data Uji 440 Sampel)
                  </h2>
                  <p className="text-xs text-[#5B7568]">
                    Replikasi Bagian 10 &amp; 11 dari <code>CropWise_Final (1).ipynb</code>
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#3C594B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={zoomYAxis}
                    onChange={(e) => setZoomYAxis(e.target.checked)}
                    className="rounded border-[#CBD9CE] text-[#1F4D3A]"
                  />
                  Zoom Y (90%–100%)
                </label>
              </div>

              <div className="h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparisonChartData} margin={{ top: 10, right: 12, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5ECE6" />
                    <XAxis dataKey="metric" tick={{ fontSize: 12, fontWeight: 600, fill: '#10231A' }} />
                    <YAxis
                      domain={zoomYAxis ? [90, 100] : [0, 100]}
                      unit="%"
                      tick={{ fontSize: 11, fill: '#5B7568' }}
                    />
                    <Tooltip
                      formatter={(v: number) => [`${v.toFixed(2)}%`, '']}
                      contentStyle={{ borderRadius: 12, border: '1px solid #D5E2D8', fontSize: 12 }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="Decision Tree" fill="#9CB59A" radius={[8, 8, 0, 0]} barSize={32} />
                    <Bar dataKey="Random Forest" fill="#1F4D3A" radius={[8, 8, 0, 0]} barSize={32} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              {zoomYAxis && (
                <p className="mt-2 text-[11px] text-[#5F7A6D] italic">
                  Catatan notebook: Sumbu Y dimulai dari 90% agar selisih performa antar model terlihat jelas.
                </p>
              )}
            </div>

            {/* Hyperparameters & Summary Table */}
            <div className="xl:col-span-5 rounded-2xl border border-[#DCE6DE] bg-white p-5 shadow-xs space-y-4">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4.5 w-4.5 text-[#1F4D3A]" />
                <h2 className="text-base font-bold text-[#10231A]">
                  Hasil GridSearchCV 5-Fold &amp; Evaluasi
                </h2>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-[#E3ECE5] text-[11px] uppercase text-[#547062]">
                      <th className="py-2">Algoritma</th>
                      <th className="py-2 text-right">Acc</th>
                      <th className="py-2 text-right">Prec</th>
                      <th className="py-2 text-right">Rec</th>
                      <th className="py-2 text-right">F1</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF3EF] font-mono-num">
                    <tr>
                      <td className="py-2.5 font-sans font-bold text-[#10231A]">
                        Decision Tree
                      </td>
                      <td className="py-2.5 text-right">{(dtM.accuracy * 100).toFixed(2)}%</td>
                      <td className="py-2.5 text-right">{(dtM.precision_macro * 100).toFixed(2)}%</td>
                      <td className="py-2.5 text-right">{(dtM.recall_macro * 100).toFixed(2)}%</td>
                      <td className="py-2.5 text-right">{(dtM.f1_macro * 100).toFixed(2)}%</td>
                    </tr>
                    <tr className="bg-emerald-50/60">
                      <td className="py-2.5 font-sans font-bold text-[#1F4D3A]">
                        Random Forest ★
                      </td>
                      <td className="py-2.5 text-right font-bold text-[#1F4D3A]">
                        {(rfM.accuracy * 100).toFixed(2)}%
                      </td>
                      <td className="py-2.5 text-right font-bold text-[#1F4D3A]">
                        {(rfM.precision_macro * 100).toFixed(2)}%
                      </td>
                      <td className="py-2.5 text-right font-bold text-[#1F4D3A]">
                        {(rfM.recall_macro * 100).toFixed(2)}%
                      </td>
                      <td className="py-2.5 text-right font-bold text-[#1F4D3A]">
                        {(rfM.f1_macro * 100).toFixed(2)}%
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Best Params Boxes */}
              <div className="space-y-2.5 pt-1">
                {(['Random Forest', 'Decision Tree'] as ModelName[]).map((m) => (
                  <div
                    key={m}
                    className="rounded-xl border border-[#E5EDE7] bg-[#F8FBF9] p-3"
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-[#10231A] mb-1.5">
                      <span>Parameter Terbaik — {m}</span>
                      <span className="font-mono-num text-[11px] text-emerald-700">
                        CV F1: {(analyticsData.models.cvScores[m] * 100).toFixed(2)}%
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {Object.entries(analyticsData.models.bestParams[m]).map(
                        ([k, v]) => (
                          <span
                            key={k}
                            className="rounded-md bg-white border border-[#D4E1D7] px-2 py-0.5 font-mono-num text-[11px] text-[#234334]"
                          >
                            {k}={String(v)}
                          </span>
                        )
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Feature Importance Full Comparison */}
          <div className="rounded-2xl border border-[#DCE6DE] bg-white p-5 shadow-xs">
            <h2 className="text-base font-bold text-[#10231A]">
              Feature Importance — Kontribusi Tiap Parameter (%)
            </h2>
            <p className="text-xs text-[#5B7568] mb-4">
              Replikasi Bagian 13 notebook: Random Forest membagi kontribusi lebih merata di semua 7 fitur dibandingkan Decision Tree tunggal
            </p>
            <div className="h-[310px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={fiChartData}
                  layout="vertical"
                  margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5ECE6" horizontal={false} />
                  <XAxis type="number" unit="%" tick={{ fontSize: 11, fill: '#5B7568' }} />
                  <YAxis
                    type="category"
                    dataKey="feature"
                    width={135}
                    tick={{ fontSize: 12, fill: '#10231A', fontWeight: 600 }}
                  />
                  <Tooltip
                    formatter={(v: number) => [`${v.toFixed(2)}%`, 'Kontribusi']}
                    contentStyle={{ borderRadius: 12, border: '1px solid #D5E2D8', fontSize: 12 }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="Random Forest" fill="#1F4D3A" radius={[0, 6, 6, 0]} barSize={13} />
                  <Bar dataKey="Decision Tree" fill="#9CB59A" radius={[0, 6, 6, 0]} barSize={13} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Notebook Conclusions (Section 16) */}
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5">
            <h3 className="text-sm font-bold text-[#1F4D3A] mb-2.5 flex items-center gap-2">
              <Info className="h-4 w-4" />
              Kesimpulan Eksperimen (Bagian 16 — CropWise_Final.ipynb)
            </h3>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs text-[#234334]">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>
                  <strong>Random Forest</strong> menjadi model utama CropWise karena memberikan metrik evaluasi tertinggi (99,55% akurasi, 99,55% F1-macro).
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>
                  <strong>Decision Tree</strong> tetap layak dipakai sebagai pembanding (98,18%) karena aturan keputusannya transparan dan mudah dijelaskan.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>
                  Hasil berlaku untuk dataset Crop Recommendation (2.200 sampel, split 80:20 stratified, 5-fold CV). Penerapan lahan nyata perlu validasi lapangan.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>
                  Model menggunakan tujuh parameter tanah &amp; iklim. Faktor eksternal seperti hama, modal, dan harga pasar perlu dipertimbangkan terpisah.
                </span>
              </li>
            </ul>
          </div>
        </div>
      )}

      {/* TAB 2: CONFUSION MATRIX (22x22) */}
      {subTab === 'confusion' && (
        <div className="rounded-2xl border border-[#DCE6DE] bg-white p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#10231A]">
                Confusion Matrix Interaktif 22×22 — {cmModel}
              </h2>
              <p className="text-xs text-[#5B7568]">
                Baris = Kelas Aktual · Kolom = Prediksi Model · Total 440 sampel uji (20 per kelas)
              </p>
            </div>
            <div className="flex items-center gap-2">
              {(['Random Forest', 'Decision Tree'] as ModelName[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setCmModel(m)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                    cmModel === m
                      ? 'bg-[#1F4D3A] text-white'
                      : 'bg-[#EEF3EF] text-[#355445] hover:bg-[#DCE7DF]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {/* Hover Info Banner */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F4F8F5] border border-[#DCE6DE] px-4 py-2.5 text-xs">
            {hoveredCell ? (
              <div>
                Aktual:{' '}
                <strong className="text-[#10231A]">
                  {CROP_METADATA[hoveredCell.actual]?.nameId} ({hoveredCell.actual})
                </strong>{' '}
                → Prediksi:{' '}
                <strong className="text-[#1F4D3A]">
                  {CROP_METADATA[hoveredCell.predicted]?.nameId} ({hoveredCell.predicted})
                </strong>{' '}
                · Jumlah: <strong className="font-mono-num">{hoveredCell.count}</strong> sampel
              </div>
            ) : (
              <span className="text-[#5B7568]">
                Arahkan kursor ke sel matriks untuk melihat detail jumlah prediksi per kelas.
              </span>
            )}
            <span className="font-mono-num font-bold text-[#1F4D3A]">
              Total Kesalahan: {matrixErrors.reduce((s, e) => s + e.count, 0)} / 440
            </span>
          </div>

          {/* 22x22 Matrix Grid */}
          <div className="overflow-x-auto pb-2">
            <table className="border-collapse text-[10px] font-mono-num">
              <thead>
                <tr>
                  <th className="p-1 text-left font-sans text-[10px] text-[#547062] sticky left-0 bg-white z-10">
                    Aktual \ Pred
                  </th>
                  {classes.map((c) => (
                    <th
                      key={c}
                      className="p-1 font-medium text-[#355445] align-bottom"
                      title={CROP_METADATA[c]?.nameId}
                    >
                      <div className="w-7 truncate -rotate-45 origin-bottom-left translate-x-2 pb-1">
                        {c.slice(0, 6)}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {activeMatrix.map((row, ri) => (
                  <tr key={classes[ri]}>
                    <td className="pr-2 py-0.5 font-sans font-semibold text-[#10231A] whitespace-nowrap sticky left-0 bg-white z-10">
                      {classes[ri]}
                    </td>
                    {row.map((val, ci) => {
                      const isDiag = ri === ci;
                      const bg =
                        val === 0
                          ? '#F6F9F6'
                          : isDiag
                          ? `rgba(31, 77, 58, ${0.2 + (val / 20) * 0.8})`
                          : '#FCA5A5';
                      const textColor =
                        val === 0
                          ? '#CBD5CE'
                          : isDiag && val >= 12
                          ? '#FFFFFF'
                          : isDiag
                          ? '#10231A'
                          : '#7F1D1D';
                      return (
                        <td
                          key={ci}
                          onMouseEnter={() =>
                            setHoveredCell({
                              actual: classes[ri],
                              predicted: classes[ci],
                              count: val,
                            })
                          }
                          onMouseLeave={() => setHoveredCell(null)}
                          style={{ backgroundColor: bg, color: textColor }}
                          className="h-7 w-7 text-center border border-white/80 font-bold cursor-default transition hover:ring-2 hover:ring-[#1F4D3A] hover:z-20 relative"
                        >
                          {val > 0 ? val : '·'}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Misclassification Breakdown */}
          <div className="rounded-xl border border-[#E5EDE7] bg-[#FAFDFB] p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#547062] mb-2">
              Rincian Misklasifikasi pada Data Uji ({cmModel})
            </h3>
            <div className="flex flex-wrap gap-2">
              {matrixErrors.map((err, i) => (
                <div
                  key={i}
                  className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs text-rose-900"
                >
                  <strong>{CROP_METADATA[err.actual]?.nameId}</strong> ({err.actual}) diprediksi{' '}
                  <strong>{CROP_METADATA[err.predicted]?.nameId}</strong> ({err.predicted}):{' '}
                  <span className="font-mono-num font-bold">{err.count} sampel</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PER-CLASS CLASSIFICATION REPORT */}
      {subTab === 'report' && (
        <div className="rounded-2xl border border-[#DCE6DE] bg-white p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#10231A]">
                Laporan Klasifikasi Lengkap (22 Kelas Tanaman)
              </h2>
              <p className="text-xs text-[#5B7568]">
                Precision, Recall, dan F1-Score setiap tanaman pada 20 sampel uji per kelas
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B8477]" />
              <input
                type="text"
                value={reportSearch}
                onChange={(e) => setReportSearch(e.target.value)}
                placeholder="Cari komoditas..."
                className="w-full rounded-xl border border-[#CBD9CE] bg-[#F8FBF9] pl-9 pr-3 py-2 text-xs text-[#10231A] outline-none focus:border-[#1F4D3A] focus:bg-white"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E3ECE5] text-[11px] uppercase tracking-wider text-[#547062]">
                  <th className="py-2.5 pr-3">Tanaman</th>
                  <th className="py-2.5 px-2">Kategori</th>
                  <th className="py-2.5 px-2 text-right">RF Precision</th>
                  <th className="py-2.5 px-2 text-right">RF Recall</th>
                  <th className="py-2.5 px-2 text-right">RF F1</th>
                  <th className="py-2.5 px-2 text-right">DT F1</th>
                  <th className="py-2.5 pl-2 text-right">Support</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3EF]">
                {filteredClasses.map((c) => {
                  const m = CROP_METADATA[c];
                  const rfR = rfM.report[c];
                  const dtR = dtM.report[c];
                  return (
                    <tr key={c} className="hover:bg-[#F7FAF7]">
                      <td className="py-2.5 pr-3">
                        <div className="font-bold text-[#10231A]">
                          {m?.nameId || c}{' '}
                          <span className="font-mono-num font-normal text-[#607A6D]">
                            ({c})
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-[#4E695C]">{m?.category}</td>
                      <td className="py-2.5 px-2 text-right font-mono-num">
                        {(rfR.precision * 100).toFixed(1)}%
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono-num">
                        {(rfR.recall * 100).toFixed(1)}%
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono-num">
                        <span
                          className={`rounded-full px-2 py-0.5 font-bold ${
                            rfR.f1 >= 0.99
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {(rfR.f1 * 100).toFixed(1)}%
                        </span>
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono-num text-[#4D685B]">
                        {(dtR.f1 * 100).toFixed(1)}%
                      </td>
                      <td className="py-2.5 pl-2 text-right font-mono-num text-[#5B7568]">
                        {rfR.support}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: DATASET EDA & CORRELATION */}
      {subTab === 'eda' && (
        <div className="space-y-6">
          {/* Distribution Histogram */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            <div className="xl:col-span-7 rounded-2xl border border-[#DCE6DE] bg-white p-5 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-[#10231A]">
                    Distribusi Parameter Dataset (2.200 Sampel)
                  </h2>
                  <p className="text-xs text-[#5B7568]">
                    Replikasi Bagian 6 notebook — Pilih parameter untuk melihat histogram
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {features.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setEdaFeature(f)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                      edaFeature === f
                        ? 'bg-[#1F4D3A] text-white'
                        : 'bg-[#EEF3EF] text-[#355445] hover:bg-[#DCE7DF]'
                    }`}
                  >
                    {FEATURE_META[f].shortLabel}
                  </button>
                ))}
              </div>

              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={analyticsData.dataset.histograms[edaFeature]}
                    margin={{ top: 8, right: 12, left: 0, bottom: 8 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5ECE6" />
                    <XAxis dataKey="bin" tick={{ fontSize: 10, fill: '#5B7568' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#5B7568' }} />
                    <Tooltip
                      labelFormatter={(_, payload) =>
                        payload?.[0]?.payload?.range
                          ? `Rentang: ${payload[0].payload.range} ${FEATURE_META[edaFeature].unit}`
                          : ''
                      }
                      formatter={(v: number) => [`${v} sampel`, 'Frekuensi']}
                      contentStyle={{ borderRadius: 12, border: '1px solid #D5E2D8', fontSize: 12 }}
                    />
                    <Bar dataKey="count" fill="#2F6B52" radius={[5, 5, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 7x7 Correlation Matrix Heatmap */}
            <div className="xl:col-span-5 rounded-2xl border border-[#DCE6DE] bg-white p-5 shadow-xs space-y-3">
              <div>
                <h2 className="text-base font-bold text-[#10231A]">
                  Matriks Korelasi Antar Fitur (7×7)
                </h2>
                <p className="text-xs text-[#5B7568]">
                  Replikasi Bagian 6 — P dan K berkorelasi positif kuat (0,74)
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-[11px] font-mono-num">
                  <thead>
                    <tr>
                      <th className="p-1" />
                      {features.map((f) => (
                        <th key={f} className="p-1 font-sans text-[10px] font-bold text-[#355445]">
                          {FEATURE_META[f].shortLabel.slice(0, 5)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {analyticsData.dataset.correlationMatrix.map((row, i) => (
                      <tr key={features[i]}>
                        <td className="pr-2 py-1 font-sans text-[11px] font-bold text-[#10231A]">
                          {FEATURE_META[features[i]].shortLabel.slice(0, 6)}
                        </td>
                        {row.map((val, j) => {
                          const intensity = Math.abs(val);
                          const bg =
                            val >= 0
                              ? `rgba(31, 77, 58, ${0.08 + intensity * 0.85})`
                              : `rgba(180, 83, 9, ${0.08 + intensity * 0.65})`;
                          const txt = intensity > 0.52 ? '#FFFFFF' : '#10231A';
                          return (
                            <td
                              key={j}
                              style={{ backgroundColor: bg, color: txt }}
                              className="p-1.5 text-center border border-white rounded-xs font-semibold"
                            >
                              {val.toFixed(2)}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Descriptive Statistics Table (Cell 6) */}
          <div className="rounded-2xl border border-[#DCE6DE] bg-white p-5 shadow-xs">
            <h2 className="text-base font-bold text-[#10231A] mb-3">
              Statistik Deskriptif 7 Parameter (Cell 6 — df.describe())
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-[#E3ECE5] text-[11px] uppercase text-[#547062]">
                    <th className="py-2 pr-3">Parameter</th>
                    <th className="py-2 px-2 text-right">Count</th>
                    <th className="py-2 px-2 text-right">Mean</th>
                    <th className="py-2 px-2 text-right">Std</th>
                    <th className="py-2 px-2 text-right">Min</th>
                    <th className="py-2 px-2 text-right">25%</th>
                    <th className="py-2 px-2 text-right">50%</th>
                    <th className="py-2 px-2 text-right">75%</th>
                    <th className="py-2 pl-2 text-right">Max</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF3EF] font-mono-num">
                  {features.map((f) => {
                    const s = analyticsData.dataset.featureStats[f];
                    return (
                      <tr key={f} className="hover:bg-[#F7FAF7]">
                        <td className="py-2.5 pr-3 font-sans font-bold text-[#10231A]">
                          {FEATURE_META[f].label} ({FEATURE_META[f].unit})
                        </td>
                        <td className="py-2.5 px-2 text-right">{s.count}</td>
                        <td className="py-2.5 px-2 text-right font-bold text-[#1F4D3A]">{s.mean}</td>
                        <td className="py-2.5 px-2 text-right">{s.std}</td>
                        <td className="py-2.5 px-2 text-right">{s.min}</td>
                        <td className="py-2.5 px-2 text-right">{s.p25}</td>
                        <td className="py-2.5 px-2 text-right">{s.p50}</td>
                        <td className="py-2.5 px-2 text-right">{s.p75}</td>
                        <td className="py-2.5 pl-2 text-right">{s.max}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
