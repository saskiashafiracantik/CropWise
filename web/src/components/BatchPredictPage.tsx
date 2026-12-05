import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Sparkles,
  Upload,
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
import { CROP_METADATA } from '../data/cropMetadata';
import { predictCrop } from '../lib/mlEngine';
import { BatchRowResult, SoilInput } from '../types';

interface BatchPredictPageProps {
  onLoadIntoStudio: (soil: SoilInput, plotName?: string) => void;
}

const SAMPLE_CSV = `plot_name,N,P,K,temperature,humidity,ph,rainfall
Sawah Karawang Blok A,85,48,40,23.5,82.1,6.5,235.0
Dataran Tinggi Batu,22,132,200,22.4,92.3,5.9,112.0
Kebun Gayo Aceh,104,29,31,25.2,58.5,6.8,162.0
Pesisir Pangandaran,20,16,30,27.8,95.1,6.0,178.0
Lahan Kering NTT,41,69,80,18.9,16.8,7.3,79.5
Lahan Pasir Indramayu,99,18,51,25.8,85.0,6.5,51.2
Perkebunan Lampung,100,82,50,27.3,80.4,6.0,104.6
Lahan Aluvial NTB,118,46,20,24.1,79.5,6.9,80.2
Bukit Subang Utara,80,48,20,22.5,65.2,6.2,84.5
Kebun Hortikultura Garut,24,132,199,23.8,81.9,6.0,69.5`;

function parseCSV(text: string): { rows: BatchRowResult[]; error?: string } {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) {
    return { rows: [], error: 'File CSV harus memiliki baris header dan minimal 1 baris data.' };
  }

  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
  const findCol = (aliases: string[]) =>
    headers.findIndex((h) => aliases.includes(h));

  const idxN = findCol(['n', 'nitrogen']);
  const idxP = findCol(['p', 'phosphorus', 'fosfor']);
  const idxK = findCol(['k', 'potassium', 'kalium']);
  const idxT = findCol(['temperature', 'suhu', 'temp']);
  const idxH = findCol(['humidity', 'kelembapan', 'rh']);
  const idxPh = findCol(['ph']);
  const idxR = findCol(['rainfall', 'curah_hujan', 'hujan']);
  const idxName = findCol(['plot_name', 'nama_lahan', 'lahan', 'plot', 'name']);

  if ([idxN, idxP, idxK, idxT, idxH, idxPh, idxR].some((i) => i === -1)) {
    return {
      rows: [],
      error:
        'Kolom wajib tidak lengkap. Pastikan CSV memiliki kolom: N, P, K, temperature, humidity, ph, rainfall.',
    };
  }

  const results: BatchRowResult[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim());
    const soil: SoilInput = {
      N: parseFloat(cols[idxN]),
      P: parseFloat(cols[idxP]),
      K: parseFloat(cols[idxK]),
      temperature: parseFloat(cols[idxT]),
      humidity: parseFloat(cols[idxH]),
      ph: parseFloat(cols[idxPh]),
      rainfall: parseFloat(cols[idxR]),
    };
    if (Object.values(soil).some((v) => Number.isNaN(v))) continue;

    const rf = predictCrop(soil, 'Random Forest', 1)[0];
    const dt = predictCrop(soil, 'Decision Tree', 1)[0];
    results.push({
      rowIndex: i,
      plotName: idxName !== -1 && cols[idxName] ? cols[idxName] : `Lahan #${i}`,
      input: soil,
      rfCrop: rf.crop,
      rfConfidence: rf.percentage,
      dtCrop: dt.crop,
      dtConfidence: dt.percentage,
      agreement: rf.crop === dt.crop,
    });
  }

  if (results.length === 0) {
    return { rows: [], error: 'Tidak ada baris numerik valid yang dapat diproses.' };
  }
  return { rows: results };
}

export const BatchPredictPage: React.FC<BatchPredictPageProps> = ({
  onLoadIntoStudio,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [results, setResults] = useState<BatchRowResult[]>(() => parseCSV(SAMPLE_CSV).rows);
  const [sourceName, setSourceName] = useState<string>('contoh_10_lahan_indonesia.csv');
  const [error, setError] = useState<string | null>(null);

  const handleFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const parsed = parseCSV(text);
      if (parsed.error) {
        setError(parsed.error);
      } else {
        setError(null);
        setResults(parsed.rows);
        setSourceName(file.name);
      }
    };
    reader.readAsText(file);
  };

  const handleLoadSample = () => {
    setError(null);
    setResults(parseCSV(SAMPLE_CSV).rows);
    setSourceName('contoh_10_lahan_indonesia.csv');
  };

  const handleDownloadTemplate = () => {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'template_cropwise_batch.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportResults = () => {
    const header =
      'plot_name,N,P,K,temperature,humidity,ph,rainfall,rf_recommendation,rf_name_id,rf_confidence_pct,dt_recommendation,dt_confidence_pct,models_agree';
    const lines = results.map((r) => {
      const m = CROP_METADATA[r.rfCrop];
      return [
        `"${r.plotName.replace(/"/g, '""')}"`,
        r.input.N,
        r.input.P,
        r.input.K,
        r.input.temperature,
        r.input.humidity,
        r.input.ph,
        r.input.rainfall,
        r.rfCrop,
        m?.nameId || r.rfCrop,
        r.rfConfidence,
        r.dtCrop,
        r.dtConfidence,
        r.agreement ? 'YES' : 'NO',
      ].join(',');
    });
    const csv = [header, ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hasil_prediksi_batch_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const summary = useMemo(() => {
    const counts: Record<string, number> = {};
    let agree = 0;
    let avgConf = 0;
    results.forEach((r) => {
      counts[r.rfCrop] = (counts[r.rfCrop] || 0) + 1;
      if (r.agreement) agree++;
      avgConf += r.rfConfidence;
    });
    const chartData = Object.entries(counts)
      .map(([crop, count]) => ({
        name: CROP_METADATA[crop]?.nameId || crop,
        count,
      }))
      .sort((a, b) => b.count - a.count);

    return {
      total: results.length,
      agreeRate: results.length ? ((agree / results.length) * 100).toFixed(1) : '0',
      avgConf: results.length ? (avgConf / results.length).toFixed(1) : '0',
      uniqueCrops: Object.keys(counts).length,
      chartData,
    };
  }, [results]);

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Upload & Actions Box */}
      <div className="rounded-2xl border border-[#DCE6DE] bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-[#10231A]">
              Prediksi Massal Multi-Lahan (CSV Batch Inference)
            </h2>
            <p className="text-xs text-[#5B7568]">
              Unggah file CSV berisi banyak titik lahan (<code>N, P, K, temperature, humidity, ph, rainfall</code>) untuk menjalankan Random Forest &amp; Decision Tree sekaligus.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleLoadSample}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD9CE] bg-white hover:bg-[#F4F7F3] px-3.5 py-2 text-xs font-semibold text-[#10231A] cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#1F4D3A]" />
              Muat Contoh 10 Lahan
            </button>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD9CE] bg-white hover:bg-[#F4F7F3] px-3.5 py-2 text-xs font-semibold text-[#10231A] cursor-pointer"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#1F4D3A]" />
              Template CSV
            </button>
            <button
              type="button"
              onClick={handleExportResults}
              disabled={results.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F4D3A] hover:bg-[#16392B] px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              Ekspor Hasil CSV
            </button>
          </div>
        </div>

        {/* File Dropzone */}
        <div
          onClick={() => fileRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const f = e.dataTransfer.files?.[0];
            if (f) handleFile(f);
          }}
          className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl border-2 border-dashed border-[#BDD1C3] bg-[#F7FBF8] hover:border-[#1F4D3A] hover:bg-emerald-50/40 px-5 py-5 transition cursor-pointer"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-[#1F4D3A]">
              <Upload className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#10231A]">
                Klik untuk unggah atau seret file CSV ke sini
              </div>
              <div className="text-xs text-[#5B7568]">
                File aktif: <span className="font-mono-num font-semibold text-[#1F4D3A]">{sourceName}</span> ({results.length} baris diproses)
              </div>
            </div>
          </div>
          <span className="rounded-xl bg-white border border-[#CBD9CE] px-3.5 py-2 text-xs font-semibold text-[#1F4D3A]">
            Pilih File .CSV
          </span>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
            }}
          />
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}
      </div>

      {/* Summary KPIs + Distribution Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 grid grid-cols-2 gap-3.5">
          <div className="rounded-2xl border border-[#DCE6DE] bg-white p-4 shadow-xs">
            <div className="text-[11px] font-semibold uppercase text-[#547062]">Total Lahan</div>
            <div className="mt-1 font-mono-num text-3xl font-extrabold text-[#10231A]">
              {summary.total}
            </div>
            <div className="text-[11px] text-[#5B7568]">Baris terklasifikasi</div>
          </div>
          <div className="rounded-2xl border border-[#DCE6DE] bg-white p-4 shadow-xs">
            <div className="text-[11px] font-semibold uppercase text-[#547062]">Rata² Keyakinan</div>
            <div className="mt-1 font-mono-num text-3xl font-extrabold text-[#1F4D3A]">
              {summary.avgConf}%
            </div>
            <div className="text-[11px] text-[#5B7568]">Random Forest</div>
          </div>
          <div className="rounded-2xl border border-[#DCE6DE] bg-white p-4 shadow-xs">
            <div className="text-[11px] font-semibold uppercase text-[#547062]">Sepakat RF = DT</div>
            <div className="mt-1 font-mono-num text-3xl font-extrabold text-emerald-700">
              {summary.agreeRate}%
            </div>
            <div className="text-[11px] text-[#5B7568]">Konsistensi 2 model</div>
          </div>
          <div className="rounded-2xl border border-[#DCE6DE] bg-white p-4 shadow-xs">
            <div className="text-[11px] font-semibold uppercase text-[#547062]">Ragam Komoditas</div>
            <div className="mt-1 font-mono-num text-3xl font-extrabold text-[#10231A]">
              {summary.uniqueCrops}
            </div>
            <div className="text-[11px] text-[#5B7568]">Jenis tanaman unik</div>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-[#DCE6DE] bg-white p-5 shadow-xs">
          <h3 className="text-sm font-bold text-[#10231A] mb-3">
            Distribusi Rekomendasi Komoditas ({summary.total} Lahan)
          </h3>
          <div className="h-[190px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.chartData} margin={{ top: 5, right: 12, left: -16, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5ECE6" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#10231A' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#5B7568' }} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #D5E2D8', fontSize: 12 }} />
                <Bar dataKey="count" name="Jumlah Lahan" fill="#1F4D3A" radius={[6, 6, 0, 0]} barSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Results Table */}
      <div className="rounded-2xl border border-[#DCE6DE] bg-white p-5 shadow-xs">
        <h3 className="text-base font-bold text-[#10231A] mb-3">
          Hasil Prediksi per Lahan
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E3ECE5] text-[11px] uppercase tracking-wider text-[#547062]">
                <th className="py-2.5 pr-3">Nama Lahan</th>
                <th className="py-2.5 px-2">NPK</th>
                <th className="py-2.5 px-2">Iklim &amp; pH</th>
                <th className="py-2.5 px-2">Random Forest</th>
                <th className="py-2.5 px-2">Decision Tree</th>
                <th className="py-2.5 px-2">Status</th>
                <th className="py-2.5 pl-2 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF3EF]">
              {results.map((r) => {
                const rfMeta = CROP_METADATA[r.rfCrop];
                const dtMeta = CROP_METADATA[r.dtCrop];
                return (
                  <tr key={r.rowIndex} className="hover:bg-[#F7FAF7]">
                    <td className="py-2.5 pr-3 font-bold text-[#10231A] whitespace-nowrap">
                      {r.plotName}
                    </td>
                    <td className="py-2.5 px-2 font-mono-num text-[#456053] whitespace-nowrap">
                      {r.input.N} · {r.input.P} · {r.input.K}
                    </td>
                    <td className="py-2.5 px-2 font-mono-num text-[#456053] whitespace-nowrap">
                      {r.input.temperature}°C · {r.input.humidity}% · pH {r.input.ph} · {r.input.rainfall}mm
                    </td>
                    <td className="py-2.5 px-2 whitespace-nowrap">
                      <span className="font-bold text-[#1F4D3A]">
                        {rfMeta?.nameId || r.rfCrop}
                      </span>{' '}
                      <span className="font-mono-num text-[11px] text-[#5B7568]">
                        ({r.rfConfidence.toFixed(1)}%)
                      </span>
                    </td>
                    <td className="py-2.5 px-2 whitespace-nowrap">
                      <span className="font-semibold text-[#10231A]">
                        {dtMeta?.nameId || r.dtCrop}
                      </span>{' '}
                      <span className="font-mono-num text-[11px] text-[#5B7568]">
                        ({r.dtConfidence.toFixed(1)}%)
                      </span>
                    </td>
                    <td className="py-2.5 px-2 whitespace-nowrap">
                      {r.agreement ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                          <CheckCircle2 className="h-3 w-3" /> Sepakat
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                          Berbeda
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pl-2 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onLoadIntoStudio(r.input, r.plotName)}
                        className="rounded-lg border border-[#CBD9CE] bg-white hover:bg-[#1F4D3A] hover:text-white px-2.5 py-1 text-[11px] font-semibold text-[#1F4D3A] transition cursor-pointer"
                      >
                        Buka 3D
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
