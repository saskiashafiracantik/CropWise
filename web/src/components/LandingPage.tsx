import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Cpu,
  Database,
  FileSpreadsheet,
  GitBranch,
  History,
  Layers,
  Sparkles,
  Sprout,
  Trees,
} from 'lucide-react';
import { CROP_METADATA } from '../data/cropMetadata';
import { analyticsData, predictCrop } from '../lib/mlEngine';
import { SoilInput } from '../types';
import { PlantTerrarium3D } from './PlantTerrarium3D';
import { NavTab } from './SidebarLayout';

interface LandingPageProps {
  onEnterDashboard: (targetTab?: NavTab, presetSoil?: SoilInput, presetName?: string) => void;
}

const HERO_PLANTS: {
  id: string;
  label: string;
  tag: string;
  soil: SoilInput;
}[] = [
  {
    id: 'rice',
    label: 'Padi',
    tag: 'Preset Cell 29',
    soil: { N: 79.9, P: 47.6, K: 39.9, temperature: 23.7, humidity: 82.3, ph: 6.4, rainfall: 236.2 },
  },
  {
    id: 'coffee',
    label: 'Kopi',
    tag: 'Dataran Menengah',
    soil: { N: 102, P: 28, K: 30, temperature: 25.5, humidity: 58.8, ph: 6.8, rainfall: 158.0 },
  },
  {
    id: 'apple',
    label: 'Apel',
    tag: 'Dataran Tinggi',
    soil: { N: 22, P: 134, K: 200, temperature: 22.4, humidity: 92.1, ph: 5.9, rainfall: 112.5 },
  },
  {
    id: 'coconut',
    label: 'Kelapa',
    tag: 'Pesisir Tropis',
    soil: { N: 22, P: 17, K: 31, temperature: 27.4, humidity: 94.8, ph: 6.0, rainfall: 175.6 },
  },
  {
    id: 'maize',
    label: 'Jagung',
    tag: 'Serealia',
    soil: { N: 80, P: 48, K: 20, temperature: 22.5, humidity: 65.0, ph: 6.2, rainfall: 85.0 },
  },
  {
    id: 'grapes',
    label: 'Anggur',
    tag: 'Trellis 3D',
    soil: { N: 23, P: 132, K: 200, temperature: 23.8, humidity: 81.9, ph: 6.0, rainfall: 69.6 },
  },
  {
    id: 'watermelon',
    label: 'Semangka',
    tag: 'Lahan Cerah',
    soil: { N: 99, P: 17, K: 50, temperature: 25.6, humidity: 85.2, ph: 6.5, rainfall: 50.8 },
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onEnterDashboard,
}) => {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const current = HERO_PLANTS[selectedIdx];

  const livePrediction = useMemo(
    () => predictCrop(current.soil, 'Random Forest', 2),
    [current]
  );

  const topMeta = CROP_METADATA[livePrediction[0].crop] || CROP_METADATA.rice;
  const rfAcc = (analyticsData.models.metrics['Random Forest'].accuracy * 100).toFixed(2);
  const dtAcc = (analyticsData.models.metrics['Decision Tree'].accuracy * 100).toFixed(2);

  return (
    <div className="min-h-screen bg-[#F4F7F3] text-[#10231A] flex flex-col">
      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0A1D15]/92 text-white backdrop-blur-md">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between px-5 sm:px-8 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400/20 border border-emerald-300/30">
              <Sprout className="h-5 w-5 text-emerald-300" />
            </div>
            <div>
              <div className="text-lg font-bold tracking-tight leading-none">
                CropWise
              </div>
              <div className="text-[11px] text-emerald-200/70 mt-0.5">
                Smart Crop Recommendation 3D
              </div>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-emerald-100/80">
            <a href="#eksplorasi-3d" className="hover:text-emerald-300 transition">
              Eksplorasi 3D
            </a>
            <a href="#fitur" className="hover:text-emerald-300 transition">
              Fitur Dashboard
            </a>
            <a href="#performa-ai" className="hover:text-emerald-300 transition">
              Performa Model AI
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onEnterDashboard('predict')}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-emerald-300/30 bg-emerald-400/15 hover:bg-emerald-400/25 px-3.5 py-2 text-xs font-semibold text-emerald-200 transition cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Studio Prediksi 3D
            </button>
            <button
              type="button"
              onClick={() => onEnterDashboard('overview')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 px-4 py-2 text-xs font-bold text-[#0B1F17] shadow-md transition cursor-pointer"
            >
              Buka Dashboard
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* HERO SECTION WITH LARGE INTERACTIVE 3D TERRARIUM */}
      <section
        id="eksplorasi-3d"
        className="relative overflow-hidden bg-gradient-to-br from-[#081A13] via-[#102E22] to-[#1A4735] text-white"
      >
        {/* Ambient botanical glow */}
        <div className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-emerald-400/15 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 right-0 h-[440px] w-[440px] rounded-full bg-lime-300/10 blur-3xl" />

        <div className="relative z-10 mx-auto max-w-[1400px] px-5 sm:px-8 py-10 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left Copy & CTA */}
            <div className="lg:col-span-5 space-y-6 animate-fade-up">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-300/25 bg-emerald-400/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-200">
                <Cpu className="h-3.5 w-3.5 text-emerald-300" />
                Berbasis Random Forest ({rfAcc}%) &amp; Decision Tree ({dtAcc}%)
              </div>

              <h1 className="font-display text-4xl sm:text-5xl xl:text-[56px] leading-[1.06] tracking-tight text-white">
                Temukan tanaman{' '}
                <span className="italic text-emerald-300">paling optimal</span>{' '}
                dalam simulasi 3D.
              </h1>

              <p className="text-sm sm:text-base text-emerald-100/80 leading-relaxed">
                Platform cerdas rekomendasi komoditas pertanian dari 7 parameter
                tanah &amp; iklim (<strong>N, P, K, Suhu, Kelembapan, pH, Curah Hujan</strong>).
                Ditenagai langsung oleh model hasil pelatihan{' '}
                <code className="rounded bg-white/10 px-1.5 py-0.5 text-emerald-200 text-xs">
                  CropWise_Final.ipynb
                </code>{' '}
                dengan 2.200 sampel dan 22 kelas tanaman.
              </p>

              {/* CTA Buttons */}
              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onEnterDashboard('predict', current.soil, `Simulasi 3D — ${current.label}`)}
                  className="inline-flex items-center gap-2 rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-[#0B1F17] font-bold px-6 py-3.5 text-sm shadow-lg shadow-emerald-950/30 transition cursor-pointer"
                >
                  <Sparkles className="h-4.5 w-4.5" />
                  Mulai Prediksi Studio 3D
                  <ArrowRight className="h-4.5 w-4.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onEnterDashboard('overview')}
                  className="inline-flex items-center gap-2 rounded-2xl border border-white/25 bg-white/10 hover:bg-white/20 text-white font-semibold px-5 py-3.5 text-sm backdrop-blur-md transition cursor-pointer"
                >
                  Masuk Dashboard Utama
                </button>
              </div>

              {/* Hero Metrics */}
              <div className="grid grid-cols-3 gap-4 border-t border-white/15 pt-6">
                <div>
                  <div className="font-mono-num text-2xl sm:text-3xl font-extrabold text-emerald-300">
                    {rfAcc}%
                  </div>
                  <div className="text-xs text-emerald-100/70 mt-0.5">
                    Akurasi Random Forest
                  </div>
                </div>
                <div>
                  <div className="font-mono-num text-2xl sm:text-3xl font-extrabold text-white">
                    22
                  </div>
                  <div className="text-xs text-emerald-100/70 mt-0.5">
                    Komoditas Tanaman
                  </div>
                </div>
                <div>
                  <div className="font-mono-num text-2xl sm:text-3xl font-extrabold text-white">
                    2.200
                  </div>
                  <div className="text-xs text-emerald-100/70 mt-0.5">
                    Sampel Tervalidasi
                  </div>
                </div>
              </div>
            </div>

            {/* Right: GRAND INTERACTIVE 3D TERRARIUM */}
            <div className="lg:col-span-7 space-y-4">
              <div className="rounded-3xl border border-emerald-300/20 bg-white/5 p-3 sm:p-4 shadow-2xl backdrop-blur-md">
                <PlantTerrarium3D
                  cropId={current.id}
                  soil={current.soil}
                  heightClass="h-[440px] sm:h-[520px] xl:h-[560px]"
                  heroScale
                  showControls
                  title={`Ekosistem 3D Interaktif: ${topMeta.nameId}`}
                />

                {/* Plant Switcher & Live Prediction Strip */}
                <div className="mt-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-black/25 border border-white/10 px-4 py-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {HERO_PLANTS.map((p, idx) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSelectedIdx(idx)}
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                          idx === selectedIdx
                            ? 'bg-emerald-400 text-[#0B1F17] shadow-sm'
                            : 'bg-white/10 text-emerald-100 hover:bg-white/20'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-3 shrink-0 border-t sm:border-t-0 sm:border-l border-white/10 pt-2 sm:pt-0 sm:pl-3.5">
                    <div className="text-left sm:text-right">
                      <div className="text-[10px] uppercase tracking-wider text-emerald-200/70">
                        Prediksi RF Live
                      </div>
                      <div className="text-sm font-bold text-white">
                        {topMeta.nameId}{' '}
                        <span className="font-mono-num text-emerald-300">
                          {livePrediction[0].percentage.toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURE HIGHLIGHTS SECTION */}
      <section id="fitur" className="mx-auto max-w-[1400px] w-full px-5 sm:px-8 py-14 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-[#1F4D3A]">
              <Layers className="h-3.5 w-3.5" />
              Ekosistem Fitur Lengkap
            </span>
            <h2 className="font-display text-3xl sm:text-4xl text-[#10231A] mt-2">
              Semua analisis dari notebook hingga visualisasi 3D dalam satu dashboard.
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onEnterDashboard('overview')}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1F4D3A] hover:underline cursor-pointer self-start md:self-auto"
          >
            Jelajahi Dashboard Lengkap
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[
            {
              tab: 'predict' as NavTab,
              icon: Sparkles,
              color: 'bg-emerald-100 text-[#1F4D3A]',
              title: 'Prediksi & Studio 3D Layar Lebar',
              desc: 'Atur 7 slider parameter tanah & iklim dan lihat tanaman 3D, efek hujan, matahari, embun, serta hasil AI berubah seketika.',
            },
            {
              tab: 'analytics' as NavTab,
              icon: BarChart3,
              color: 'bg-sky-100 text-sky-800',
              title: 'Evaluasi Model & Confusion Matrix 22×22',
              desc: 'Perbandingan lengkap Random Forest vs Decision Tree, Feature Importance, laporan per kelas, histogram, dan matriks korelasi 7×7.',
            },
            {
              tab: 'catalog' as NavTab,
              icon: BookOpen,
              color: 'bg-amber-100 text-amber-800',
              title: 'Ensiklopedia 22 Komoditas + Viewer 3D',
              desc: 'Telusuri rentang ideal NPK, suhu, kelembapan, pH, dan curah hujan untuk seluruh 22 tanaman beserta panduan budidayanya.',
            },
            {
              tab: 'batch' as NavTab,
              icon: FileSpreadsheet,
              color: 'bg-violet-100 text-violet-800',
              title: 'Simulasi Prediksi Massal CSV',
              desc: 'Unggah data banyak lahan sekaligus dalam format CSV, bandingkan kesepakatan RF & DT, lalu ekspor laporan hasil ke CSV.',
            },
            {
              tab: 'predict' as NavTab,
              icon: GitBranch,
              color: 'bg-rose-100 text-rose-800',
              title: 'Explainable AI & Analisis Kesenjangan Hara',
              desc: 'Lihat jalur aturan Decision Tree yang terpicu, Radar Chart profil lahan vs ideal, serta saran pemupukan & irigasi konkret.',
            },
            {
              tab: 'history' as NavTab,
              icon: History,
              color: 'bg-teal-100 text-teal-800',
              title: 'Riwayat Lahan & Profil Pengguna',
              desc: 'Simpan hasil pengujian tiap blok lahan, buka ulang langsung ke Studio 3D, dan ekspor arsip riwayat ke CSV/JSON/PDF.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.title}
                type="button"
                onClick={() => onEnterDashboard(item.tab)}
                className="group text-left rounded-2xl border border-[#DCE6DE] bg-white p-6 shadow-xs hover:border-[#1F4D3A] hover:shadow-md transition cursor-pointer flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ${item.color}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-[#10231A] group-hover:text-[#1F4D3A] transition">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#4F6B5D] leading-relaxed">
                    {item.desc}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1F4D3A]">
                  Buka halaman
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* MODEL PERFORMANCE STRIP */}
      <section id="performa-ai" className="mx-auto max-w-[1400px] w-full px-5 sm:px-8 pb-14">
        <div className="rounded-3xl bg-gradient-to-r from-[#0F2A1F] via-[#173F2F] to-[#1F533E] p-7 sm:p-10 text-white shadow-xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-3">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 border border-emerald-300/25 px-3 py-1 text-xs font-semibold text-emerald-200">
                <Database className="h-3.5 w-3.5" />
                Validasi Eksperimen 5-Fold GridSearchCV
              </div>
              <h2 className="font-display text-3xl sm:text-4xl">
                Inferensi Machine Learning{' '}
                <span className="italic text-emerald-300">eksak &amp; real-time</span>.
              </h2>
              <p className="text-sm text-emerald-100/80 leading-relaxed">
                Seluruh 200 pohon keputusan Random Forest dan pohon Decision Tree
                dari eksperimen notebook diekspor secara matematis sehingga prediksi
                berjalan instan langsung di browser tanpa delay server.
              </p>
              <div className="flex flex-wrap gap-3 pt-2 text-xs text-emerald-100">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                  Preset Padi Cell 29 = 97,00%
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                  0 Nilai Kosong · 0 Duplikat
                </span>
              </div>
            </div>

            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-emerald-300/25 bg-white/10 p-5 backdrop-blur-md">
                <div className="flex items-center justify-between text-xs font-semibold text-emerald-200">
                  <span>Random Forest ★</span>
                  <Trees className="h-4 w-4 text-emerald-300" />
                </div>
                <div className="mt-2 font-mono-num text-4xl font-extrabold text-white">
                  {rfAcc}%
                </div>
                <div className="mt-1.5 text-xs text-emerald-100/75">
                  200 Trees · max_depth=20 · F1-Macro {rfAcc}%
                </div>
              </div>

              <div className="rounded-2xl border border-white/15 bg-white/5 p-5 backdrop-blur-md">
                <div className="flex items-center justify-between text-xs font-semibold text-amber-200">
                  <span>Decision Tree</span>
                  <GitBranch className="h-4 w-4 text-amber-300" />
                </div>
                <div className="mt-2 font-mono-num text-4xl font-extrabold text-white">
                  {dtAcc}%
                </div>
                <div className="mt-1.5 text-xs text-emerald-100/75">
                  Gini · max_depth=15 · Aturan XAI transparan
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-[#DCE6DE] bg-white py-6">
        <div className="mx-auto flex max-w-[1400px] flex-col sm:flex-row items-center justify-between gap-3 px-5 sm:px-8 text-xs text-[#547062]">
          <div className="flex items-center gap-2 font-semibold text-[#10231A]">
            <Sprout className="h-4 w-4 text-[#1F4D3A]" />
            <span>CropWise — Smart Crop Recommendation Dashboard</span>
          </div>
          <div>
            Disusun untuk <strong className="text-[#1F4D3A]">Saskia Shafira</strong> · Berbasis{' '}
            <code className="font-mono-num">CropWise_Final (1).ipynb</code>
          </div>
        </div>
      </footer>
    </div>
  );
};
