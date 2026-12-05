import modelDataRaw from '../data/cropwiseModel.json';
import analyticsDataRaw from '../data/cropwiseAnalytics.json';
import { FEATURE_META } from '../data/cropMetadata';
import {
  DecisionRuleStep,
  FeatureKey,
  ModelName,
  ParameterGap,
  PredictionItem,
  SoilInput,
} from '../types';

interface SerializedTree {
  f: number[]; // feature indices (-2 = leaf)
  t: number[]; // thresholds
  l: number[]; // left children (-1 = leaf)
  r: number[]; // right children (-1 = leaf)
  v: Record<string, [number, number][]>; // leaf sparse [classIdx, prob]
}

interface ModelBundle {
  features: FeatureKey[];
  classes: string[];
  decisionTree: SerializedTree;
  randomForest: SerializedTree[];
}

export interface FeatureStat {
  count: number;
  mean: number;
  std: number;
  min: number;
  p25: number;
  p50: number;
  p75: number;
  max: number;
}

export interface CropFeatureProfile {
  mean: number;
  min: number;
  max: number;
  p25: number;
  p75: number;
  std: number;
}

export interface AnalyticsBundle {
  dataset: {
    totalRows: number;
    trainRows: number;
    testRows: number;
    numClasses: number;
    missingValues: number;
    duplicates: number;
    features: FeatureKey[];
    classes: string[];
    featureStats: Record<FeatureKey, FeatureStat>;
    histograms: Record<FeatureKey, { bin: string; range: string; count: number }[]>;
    correlationMatrix: number[][];
    cropProfiles: Record<
      string,
      { count: number } & Record<FeatureKey, CropFeatureProfile>
    >;
  };
  models: {
    defaultModel: ModelName;
    bestParams: Record<ModelName, Record<string, string | number | null>>;
    cvScores: Record<ModelName, number>;
    metrics: Record<
      ModelName,
      {
        accuracy: number;
        precision_macro: number;
        recall_macro: number;
        f1_macro: number;
        report: Record<
          string,
          { precision: number; recall: number; f1: number; support: number }
        >;
      }
    >;
    featureImportance: Record<ModelName, Record<FeatureKey, number>>;
    confusionMatrix: Record<ModelName, number[][]>;
  };
}

const modelData = modelDataRaw as unknown as ModelBundle;
export const analyticsData = analyticsDataRaw as unknown as AnalyticsBundle;

const FEATURE_ORDER: FeatureKey[] = modelData.features;
const CLASSES: string[] = modelData.classes;

function toVector(input: SoilInput): number[] {
  return FEATURE_ORDER.map((k) => Number(input[k]));
}

function traverseTree(tree: SerializedTree, vec: number[]): [number, number][] {
  let node = 0;
  const { f, t, l, r, v } = tree;
  while (l[node] !== -1) {
    if (vec[f[node]] <= t[node]) {
      node = l[node];
    } else {
      node = r[node];
    }
  }
  return v[String(node)] || [];
}

/**
 * Exact scikit-learn predict_proba implementation for both Random Forest (200 trees)
 * and Decision Tree trained from CropWise_Final (1).ipynb.
 */
export function predictCrop(
  input: SoilInput,
  model: ModelName = 'Random Forest',
  topN = 5
): PredictionItem[] {
  const vec = toVector(input);
  const probs = new Float64Array(CLASSES.length);

  if (model === 'Decision Tree') {
    const leaf = traverseTree(modelData.decisionTree, vec);
    for (const [clsIdx, p] of leaf) {
      probs[clsIdx] = p;
    }
  } else {
    const trees = modelData.randomForest;
    const nTrees = trees.length;
    for (let i = 0; i < nTrees; i++) {
      const leaf = traverseTree(trees[i], vec);
      for (let j = 0; j < leaf.length; j++) {
        probs[leaf[j][0]] += leaf[j][1];
      }
    }
    for (let c = 0; c < CLASSES.length; c++) {
      probs[c] /= nTrees;
    }
  }

  const items: PredictionItem[] = CLASSES.map((crop, idx) => ({
    crop,
    probability: probs[idx],
    percentage: Number((probs[idx] * 100).toFixed(2)),
  }));

  items.sort((a, b) => b.probability - a.probability);
  return items.slice(0, topN);
}

/**
 * Extract the exact decision rules traversed by the trained Decision Tree for Explainable AI.
 */
export function getDecisionPath(input: SoilInput): DecisionRuleStep[] {
  const vec = toVector(input);
  const tree = modelData.decisionTree;
  const steps: DecisionRuleStep[] = [];
  let node = 0;
  let depth = 1;

  while (tree.l[node] !== -1) {
    const featIdx = tree.f[node];
    const featKey = FEATURE_ORDER[featIdx];
    const threshold = tree.t[node];
    const actualValue = vec[featIdx];
    const goLeft = actualValue <= threshold;

    steps.push({
      depth,
      feature: featKey,
      operator: goLeft ? '<=' : '>',
      threshold: Number(threshold.toFixed(2)),
      actualValue: Number(actualValue.toFixed(2)),
    });

    node = goLeft ? tree.l[node] : tree.r[node];
    depth++;
  }

  return steps;
}

/**
 * Compare user's 7 soil/climate inputs against a target crop's dataset profile
 * to produce actionable agronomic recommendations.
 */
export function analyzeParameterGaps(
  input: SoilInput,
  cropId: string
): ParameterGap[] {
  const profile = analyticsData.dataset.cropProfiles[cropId];
  if (!profile) return [];

  const adviceLow: Record<FeatureKey, string> = {
    N: 'Tambahkan pupuk Nitrogen (Urea/ZA) atau kompos hijau untuk mendorong pertumbuhan vegetatif.',
    P: 'Berikan pupuk Fosfor (SP-36/TSP) di awal tanam untuk memperkuat sistem perakaran.',
    K: 'Aplikasikan pupuk Kalium (KCl/ZK) guna meningkatkan kualitas buah dan ketahanan tanaman.',
    temperature: 'Suhu lebih sejuk dari ideal; pertimbangkan mulsa gelap atau penyesuaian musim tanam.',
    humidity: 'Udara terlalu kering; terapkan irigasi sprinkler/embun atau tanam pohon penaung.',
    ph: 'Tanah terlalu asam; lakukan pengapuran dengan dolomit/kapur pertanian secara bertahap.',
    rainfall: 'Curah hujan kurang mencukupi; siapkan irigasi tambahan (tetes atau alur).',
  };

  const adviceHigh: Record<FeatureKey, string> = {
    N: 'Nitrogen berlebih berisiko memicu daun terlalu rimbun & rebah; kurangi dosis pupuk N.',
    P: 'Kadar Fosfor sangat tinggi; tunda penambahan pupuk P agar tidak menghambat serapan Zn/Fe.',
    K: 'Kalium di atas rentang ideal; seimbangkan dengan Magnesium dan Kalsium tanah.',
    temperature: 'Suhu cukup panas; gunakan mulsa jerami dan paranet/naungan untuk menekan stres panas.',
    humidity: 'Kelembapan tinggi meningkatkan risiko jamur; atur jarak tanam lega untuk sirkulasi udara.',
    ph: 'Tanah terlalu basa; tambahkan belerang pertanian atau kompos organik untuk menurunkan pH.',
    rainfall: 'Curah hujan tinggi; pastikan saluran drainase dan bedengan tinggi agar akar tidak tergenang.',
  };

  return FEATURE_ORDER.map((feature) => {
    const meta = FEATURE_META[feature];
    const stat = profile[feature];
    const actual = input[feature];
    const idealMin = stat.p25;
    const idealMax = stat.p75;
    const idealMean = stat.mean;

    let status: 'optimal' | 'low' | 'high' = 'optimal';
    let score = 100;
    let advice = 'Sudah berada dalam rentang optimal dataset untuk komoditas ini.';

    if (actual < idealMin) {
      status = 'low';
      const span = Math.max(stat.mean - stat.min, 1);
      const dist = idealMin - actual;
      score = Math.max(15, Math.round(100 - (dist / span) * 65));
      advice = adviceLow[feature];
    } else if (actual > idealMax) {
      status = 'high';
      const span = Math.max(stat.max - stat.mean, 1);
      const dist = actual - idealMax;
      score = Math.max(15, Math.round(100 - (dist / span) * 65));
      advice = adviceHigh[feature];
    } else {
      // Inside IQR [p25, p75]
      const halfIqr = Math.max((idealMax - idealMin) / 2, 0.1);
      const distCenter = Math.abs(actual - idealMean);
      score = Math.min(100, Math.round(92 + (1 - Math.min(distCenter / halfIqr, 1)) * 8));
    }

    return {
      feature,
      label: meta.label,
      unit: meta.unit,
      actual,
      idealMin,
      idealMax,
      idealMean,
      status,
      score,
      advice,
    };
  });
}

/**
 * Normalize values to 0-100 scale relative to the global dataset min-max for Radar Chart.
 */
export function buildRadarComparison(input: SoilInput, cropId: string) {
  const profile = analyticsData.dataset.cropProfiles[cropId];
  const stats = analyticsData.dataset.featureStats;

  return FEATURE_ORDER.map((f) => {
    const gMin = stats[f].min;
    const gMax = stats[f].max;
    const norm = (v: number) =>
      Math.max(0, Math.min(100, Math.round(((v - gMin) / (gMax - gMin)) * 100)));

    return {
      feature: FEATURE_META[f].shortLabel,
      fullLabel: FEATURE_META[f].label,
      lahanAnda: norm(input[f]),
      idealTanaman: profile ? norm(profile[f].mean) : 50,
      actualRaw: input[f],
      idealRaw: profile ? profile[f].mean : 0,
      unit: FEATURE_META[f].unit,
    };
  });
}
