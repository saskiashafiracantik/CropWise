export type FeatureKey =
  | 'N'
  | 'P'
  | 'K'
  | 'temperature'
  | 'humidity'
  | 'ph'
  | 'rainfall';

export type ModelName = 'Random Forest' | 'Decision Tree';

export interface SoilInput {
  N: number;
  P: number;
  K: number;
  temperature: number;
  humidity: number;
  ph: number;
  rainfall: number;
}

export interface PredictionItem {
  crop: string;
  probability: number; // 0..1
  percentage: number; // 0..100
}

export interface DecisionRuleStep {
  depth: number;
  feature: FeatureKey;
  operator: '<=' | '>';
  threshold: number;
  actualValue: number;
}

export interface ParameterGap {
  feature: FeatureKey;
  label: string;
  unit: string;
  actual: number;
  idealMin: number;
  idealMax: number;
  idealMean: number;
  status: 'optimal' | 'low' | 'high';
  score: number; // 0..100
  advice: string;
}

export type PlantArchetype =
  | 'paddy'
  | 'corn'
  | 'legume'
  | 'orchard_tree'
  | 'tropical_palm'
  | 'vine_melon'
  | 'bush_crop';

export interface CropMetadata {
  id: string;
  nameId: string;
  nameEn: string;
  scientificName: string;
  category:
    | 'Serealia'
    | 'Kacang-kacangan'
    | 'Buah Tropis'
    | 'Buah Subtropis'
    | 'Melon & Merambat'
    | 'Perkebunan & Serat';
  archetype: PlantArchetype;
  accentColor: string;
  fruitColor: string;
  leafColor: string;
  harvestDays: string;
  waterNeed: 'Tinggi' | 'Sedang' | 'Rendah';
  climateZone: string;
  soilType: string;
  summary: string;
  cultivationTips: string[];
  economicNote: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  farmName: string;
  location: string;
  avatarInitials: string;
  joinedAt: string;
}

export interface PredictionHistoryItem {
  id: string;
  timestamp: string;
  plotName: string;
  model: ModelName;
  input: SoilInput;
  topCrop: string;
  confidence: number;
  top5: PredictionItem[];
}

export interface BatchRowResult {
  rowIndex: number;
  plotName: string;
  input: SoilInput;
  rfCrop: string;
  rfConfidence: number;
  dtCrop: string;
  dtConfidence: number;
  agreement: boolean;
}
