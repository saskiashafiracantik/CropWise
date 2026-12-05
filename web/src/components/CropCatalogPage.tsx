import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Droplets,
  Search,
  Sparkles,
  Sprout,
} from 'lucide-react';
import { CROP_METADATA, FEATURE_META } from '../data/cropMetadata';
import { analyticsData } from '../lib/mlEngine';
import { FeatureKey, SoilInput } from '../types';
import { PlantTerrarium3D } from './PlantTerrarium3D';

interface CropCatalogPageProps {
  onLoadIntoStudio: (soil: SoilInput, plotName?: string) => void;
}

const CATEGORIES = [
  'Semua',
  'Serealia',
  'Kacang-kacangan',
  'Buah Tropis',
  'Buah Subtropis',
  'Melon & Merambat',
  'Perkebunan & Serat',
] as const;

const FEATURES: FeatureKey[] = [
  'N',
  'P',
  'K',
  'temperature',
  'humidity',
  'ph',
  'rainfall',
];

export const CropCatalogPage: React.FC<CropCatalogPageProps> = ({
  onLoadIntoStudio,
}) => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('Semua');
  const [selectedCropId, setSelectedCropId] = useState<string>('rice');

  const classes = analyticsData.dataset.classes;

  const filteredCrops = useMemo(() => {
    const q = search.trim().toLowerCase();
    return classes.filter((id) => {
      const m = CROP_METADATA[id];
      if (!m) return false;
      const matchCat = category === 'Semua' || m.category === category;
      const matchQ =
        !q ||
        m.nameId.toLowerCase().includes(q) ||
        m.nameEn.toLowerCase().includes(q) ||
        m.scientificName.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [classes, search, category]);

  const activeMeta = CROP_METADATA[selectedCropId] || CROP_METADATA.rice;
  const activeProfile = analyticsData.dataset.cropProfiles[selectedCropId];

  const activeIdealSoil: SoilInput = useMemo(() => {
    if (!activeProfile) {
      return { N: 80, P: 48, K: 40, temperature: 24, humidity: 82, ph: 6.4, rainfall: 236 };
    }
    return {
      N: activeProfile.N.mean,
      P: activeProfile.P.mean,
      K: activeProfile.K.mean,
      temperature: activeProfile.temperature.mean,
      humidity: activeProfile.humidity.mean,
      ph: activeProfile.ph.mean,
      rainfall: activeProfile.rainfall.mean,
    };
  }, [activeProfile]);

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Search & Filter Bar */}
      <div className="rounded-2xl border border-[#DCE6DE] bg-white p-4 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B8477]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari 22 komoditas (nama Indonesia, Inggris, Latin)..."
              className="w-full rounded-xl border border-[#CBD9CE] bg-[#F8FBF9] pl-10 pr-4 py-2 text-sm text-[#10231A] outline-none focus:border-[#1F4D3A] focus:bg-white"
            />
          </div>
          <div className="text-xs font-semibold text-[#547062]">
            Menampilkan <span className="font-mono-num text-[#1F4D3A]">{filteredCrops.length}</span> dari 22 komoditas dataset
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                category === cat
                  ? 'bg-[#1F4D3A] text-white'
                  : 'bg-[#EEF3EF] text-[#355445] hover:bg-[#DCE7DF]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split: Left Crop Cards Grid | Right Sticky 3D Crop Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Crop Grid */}
        <div className="xl:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {filteredCrops.map((id) => {
            const m = CROP_METADATA[id];
            const prof = analyticsData.dataset.cropProfiles[id];
            const selected = id === selectedCropId;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSelectedCropId(id)}
                className={`text-left rounded-2xl border p-4 transition cursor-pointer ${
                  selected
                    ? 'border-[#1F4D3A] bg-emerald-50/50 ring-2 ring-[#1F4D3A]/20 shadow-sm'
                    : 'border-[#DCE6DE] bg-white hover:border-[#1F4D3A]/50 hover:shadow-xs'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white font-bold text-sm shadow-xs"
                      style={{ backgroundColor: m.accentColor }}
                    >
                      {m.nameId.slice(0, 2)}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-[#10231A]">
                        {m.nameId}{' '}
                        <span className="font-mono-num text-[11px] font-normal text-[#607A6D]">
                          ({m.id})
                        </span>
                      </div>
                      <div className="text-[11px] italic text-[#5B7568]">
                        {m.scientificName}
                      </div>
                    </div>
                  </div>
                  <span className="rounded-full bg-[#EEF3EF] px-2 py-0.5 text-[10px] font-semibold text-[#355445] shrink-0">
                    {m.category}
                  </span>
                </div>

                <p className="mt-2.5 text-xs text-[#4D685B] line-clamp-2 leading-relaxed">
                  {m.summary}
                </p>

                {prof && (
                  <div className="mt-3 pt-2.5 border-t border-[#E8EFEA] grid grid-cols-3 gap-2 text-[11px]">
                    <div>
                      <span className="text-[#6B8477] block">NPK Rata²</span>
                      <span className="font-mono-num font-bold text-[#10231A]">
                        {Math.round(prof.N.mean)}-{Math.round(prof.P.mean)}-{Math.round(prof.K.mean)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#6B8477] block">Suhu / pH</span>
                      <span className="font-mono-num font-bold text-[#10231A]">
                        {prof.temperature.mean.toFixed(1)}° / {prof.ph.mean.toFixed(1)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#6B8477] block">Curah Hujan</span>
                      <span className="font-mono-num font-bold text-[#1F4D3A]">
                        {Math.round(prof.rainfall.mean)} mm
                      </span>
                    </div>
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Sticky 3D Inspector Panel */}
        <div className="xl:col-span-5 xl:sticky xl:top-20 rounded-2xl border border-[#DCE6DE] bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#1F4D3A]">
                <Sprout className="h-3.5 w-3.5" />
                Inspektor 3D &amp; Profil Dataset
              </div>
              <h2 className="font-display text-3xl text-[#10231A] mt-0.5">
                {activeMeta.nameId}{' '}
                <span className="text-base italic text-[#5B7568]">
                  ({activeMeta.scientificName})
                </span>
              </h2>
            </div>
            <button
              type="button"
              onClick={() =>
                onLoadIntoStudio(activeIdealSoil, `Profil Ideal — ${activeMeta.nameId}`)
              }
              className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-[#1F4D3A] hover:bg-[#16392B] px-3.5 py-2 text-xs font-semibold text-white transition cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
              Uji di Studio
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <PlantTerrarium3D
            cropId={selectedCropId}
            soil={activeIdealSoil}
            heightClass="h-[370px] sm:h-[400px]"
            heroScale
            compact
          />

          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="rounded-xl bg-[#F6FAF7] border border-[#E5EEE7] p-2.5">
              <div className="text-[10px] text-[#5B7568]">Masa Panen</div>
              <div className="font-bold text-[#10231A] mt-0.5">{activeMeta.harvestDays}</div>
            </div>
            <div className="rounded-xl bg-[#F6FAF7] border border-[#E5EEE7] p-2.5">
              <div className="text-[10px] text-[#5B7568]">Kebutuhan Air</div>
              <div className="font-bold text-[#10231A] mt-0.5 flex items-center gap-1">
                <Droplets className="h-3.5 w-3.5 text-sky-600" />
                {activeMeta.waterNeed}
              </div>
            </div>
            <div className="rounded-xl bg-[#F6FAF7] border border-[#E5EEE7] p-2.5">
              <div className="text-[10px] text-[#5B7568]">Sampel Latih</div>
              <div className="font-mono-num font-bold text-[#1F4D3A] mt-0.5">100 data</div>
            </div>
          </div>

          {/* Dataset Parameter Ranges */}
          {activeProfile && (
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[#547062]">
                Rentang Kondisi Optimal (Dataset 100 Sampel)
              </div>
              <div className="space-y-2">
                {FEATURES.map((f) => {
                  const fm = FEATURE_META[f];
                  const st = activeProfile[f];
                  const gStat = analyticsData.dataset.featureStats[f];
                  const leftPct = ((st.min - gStat.min) / (gStat.max - gStat.min)) * 100;
                  const widthPct = Math.max(
                    4,
                    ((st.max - st.min) / (gStat.max - gStat.min)) * 100
                  );
                  return (
                    <div key={f} className="text-xs">
                      <div className="flex items-center justify-between mb-0.5">
                        <span className="font-semibold text-[#10231A]">{fm.label}</span>
                        <span className="font-mono-num text-[11px] text-[#456053]">
                          {st.min.toFixed(1)} – <strong>{st.mean.toFixed(1)}</strong> – {st.max.toFixed(1)} {fm.unit}
                        </span>
                      </div>
                      <div className="relative h-2 w-full rounded-full bg-[#E6EFE8] overflow-hidden">
                        <div
                          className="absolute top-0 bottom-0 rounded-full"
                          style={{
                            left: `${Math.max(0, leftPct)}%`,
                            width: `${Math.min(100 - leftPct, widthPct)}%`,
                            backgroundColor: fm.color,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Cultivation Tips */}
          <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/70 p-3.5 space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#1F4D3A]">
              Tips Budidaya Utama
            </div>
            {activeMeta.cultivationTips.map((tip, i) => (
              <div key={i} className="flex items-start gap-2 text-xs text-[#244335]">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700 shrink-0 mt-0.5" />
                <span>{tip}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
