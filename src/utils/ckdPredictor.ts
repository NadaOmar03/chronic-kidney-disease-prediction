export interface PatientRecord {
  name: string;
  [key: string]: string | number;
}

export interface ModelFeatureContribution {
  feature: string;
  value: string | null;
  contribution: number;
}

export interface ModelContributionSummary {
  bias: number;
  features: ModelFeatureContribution[];
}

export interface PredictionResult {
  name: string;
  prediction: 'CKD' | 'Not CKD';
  confidence: number;
  riskLevel: 'Low' | 'Moderate' | 'High';
  features: Record<string, string | number>;
  modelContributions?: ModelContributionSummary | null;
}

export interface FeatureInsight {
  key: string;
  label: string;
  value: string;
  impact: number;
  direction: 'supporting' | 'opposing';
  reason: string;
  contribution: number;
}

const FEATURE_LABELS: Record<string, string> = {
  ACR: 'Albumin-to-Creatinine Ratio',
  ACEInhibitors: 'ACE Inhibitors',
  AlcoholConsumption: 'Alcohol Consumption',
  AntidiabeticMedications: 'Antidiabetic Medications',
  BMI: 'BMI',
  BUNLevels: 'BUN Levels',
  CholesterolHDL: 'HDL Cholesterol',
  CholesterolLDL: 'LDL Cholesterol',
  CholesterolTotal: 'Total Cholesterol',
  CholesterolTriglycerides: 'Triglycerides',
  DiastolicBP: 'Diastolic BP',
  DoctorInCharge: 'Doctor In Charge',
  Edema: 'Edema',
  FastingBloodSugar: 'Fasting Blood Sugar',
  FamilyHistoryDiabetes: 'Family History of Diabetes',
  FamilyHistoryHypertension: 'Family History of Hypertension',
  FamilyHistoryKidneyDisease: 'Family History of Kidney Disease',
  GFR: 'Glomerular Filtration Rate',
  HbA1c: 'HbA1c',
  HeavyMetalsExposure: 'Heavy Metals Exposure',
  HealthLiteracy: 'Health Literacy',
  HemoglobinLevels: 'Hemoglobin Levels',
  MedicalCheckupsFrequency: 'Medical Checkups Frequency',
  MedicationAdherence: 'Medication Adherence',
  MuscleCramps: 'Muscle Cramps',
  NSAIDsUse: 'NSAIDs Use',
  NauseaVomiting: 'Nausea / Vomiting',
  OccupationalExposureChemicals: 'Chemical Exposure at Work',
  PreviousAcuteKidneyInjury: 'Previous Acute Kidney Injury',
  ProteinInUrine: 'Protein in Urine',
  QualityOfLifeScore: 'Quality of Life Score',
  SerumCreatinine: 'Serum Creatinine',
  SerumElectrolytesCalcium: 'Serum Calcium',
  SerumElectrolytesPhosphorus: 'Serum Phosphorus',
  SerumElectrolytesPotassium: 'Serum Potassium',
  SerumElectrolytesSodium: 'Serum Sodium',
  SleepQuality: 'Sleep Quality',
  SocioeconomicStatus: 'Socioeconomic Status',
  SystolicBP: 'Systolic BP',
  UrinaryTractInfections: 'Urinary Tract Infections',
};

function normalizeHeaderKey(value: string): string {
  return value.toLowerCase().replace(/[\s_-]/g, '');
}

function humanizeFeatureName(feature: string): string {
  if (FEATURE_LABELS[feature]) return FEATURE_LABELS[feature];
  return feature
    .replace(/_/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim();
}

function describeContributionDirection(prediction: PredictionResult['prediction'], contribution: number): string {
  const pushedToward = contribution >= 0 ? 'CKD' : 'Not CKD';
  if (prediction === pushedToward) {
    return `This value pushed the model toward ${pushedToward}.`;
  }
  return `This value pulled against the final ${prediction} prediction.`;
}

export function getFeatureColumns(headers: string[]): string[] {
  const normalizedExclusions = new Set(
    ['name', 'patient_name', 'patientname', 'patient', 'full_name', 'fullname', 'class', 'ckd', 'target', 'classification', 'diagnosis']
      .map(normalizeHeaderKey),
  );

  return headers.filter((header) => !normalizedExclusions.has(normalizeHeaderKey(header)));
}

export function getDisplayFeatureLabel(featureKey: string): string {
  return humanizeFeatureName(featureKey);
}

export function getPatientFeatureInsights(patient: PredictionResult): FeatureInsight[] {
  if (!patient.modelContributions?.features?.length) return [];

  const supportsPositiveClass = patient.prediction === 'CKD';

  return patient.modelContributions.features
    .filter((feature) => Math.abs(feature.contribution) > 0.0001)
    .map((feature) => {
      const isSupporting = supportsPositiveClass ? feature.contribution > 0 : feature.contribution < 0;
      return {
        key: feature.feature,
        label: getDisplayFeatureLabel(feature.feature),
        value: feature.value ?? 'Not available',
        impact: Math.abs(feature.contribution),
        direction: isSupporting ? 'supporting' : 'opposing',
        reason: describeContributionDirection(patient.prediction, feature.contribution),
        contribution: feature.contribution,
      };
    })
    .sort((a, b) => b.impact - a.impact);
}
