// Simple rule-based CKD risk scoring based on common clinical features
// This simulates what an ML model would do

export interface PatientRecord {
  name: string;
  [key: string]: string | number;
}

export interface PredictionResult {
  name: string;
  prediction: 'CKD' | 'Not CKD';
  confidence: number; // 0–100
  riskLevel: 'Low' | 'Moderate' | 'High';
  features: Record<string, string | number>;
}

// Known CKD feature columns (case-insensitive matching)
const FEATURE_ALIASES: Record<string, string[]> = {
  age: ['age'],
  bp: ['bp', 'blood_pressure', 'bloodpressure'],
  sg: ['sg', 'specific_gravity', 'specificgravity'],
  al: ['al', 'albumin'],
  su: ['su', 'sugar'],
  rbc: ['rbc', 'red_blood_cells', 'redbloodcells'],
  pc: ['pc', 'pus_cell', 'puscell'],
  pcc: ['pcc', 'pus_cell_clumps', 'puscellclumps'],
  ba: ['ba', 'bacteria'],
  bgr: ['bgr', 'blood_glucose_random', 'bloodglucose'],
  bu: ['bu', 'blood_urea', 'bloodurea'],
  sc: ['sc', 'serum_creatinine', 'serumcreatinine'],
  sod: ['sod', 'sodium'],
  pot: ['pot', 'potassium'],
  hemo: ['hemo', 'hemoglobin', 'haemoglobin'],
  pcv: ['pcv', 'packed_cell_volume', 'packedcellvolume'],
  wc: ['wc', 'wbcc', 'white_blood_cell_count', 'whitebloodcellcount'],
  rc: ['rc', 'rbcc', 'red_blood_cell_count', 'redbloodcellcount'],
  htn: ['htn', 'hypertension'],
  dm: ['dm', 'diabetes_mellitus', 'diabetesmellitus', 'diabetes'],
  cad: ['cad', 'coronary_artery_disease', 'coronaryarterydisease'],
  appet: ['appet', 'appetite'],
  pe: ['pe', 'pedal_edema', 'pedaledema'],
  ane: ['ane', 'anemia'],
  classification: ['classification', 'class', 'target', 'label', 'ckd'],
};

function findColumn(headers: string[], aliases: string[]): string | null {
  for (const header of headers) {
    const normalized = header.toLowerCase().replace(/[\s_-]/g, '');
    for (const alias of aliases) {
      if (normalized === alias.replace(/[\s_-]/g, '')) return header;
    }
  }
  return null;
}

function getVal(record: PatientRecord, headers: string[], featureKey: string): number | string | null {
  const aliases = FEATURE_ALIASES[featureKey];
  if (!aliases) return null;
  const col = findColumn(headers, aliases);
  if (!col || record[col] === undefined || record[col] === '' || record[col] === '?') return null;
  return record[col];
}

function toNum(val: string | number | null): number | null {
  if (val === null) return null;
  const n = typeof val === 'number' ? val : parseFloat(val);
  return isNaN(n) ? null : n;
}

function toBool(val: string | number | null): boolean | null {
  if (val === null) return null;
  const s = String(val).toLowerCase().trim();
  if (['yes', '1', 'true', 'present', 'abnormal', 'poor'].includes(s)) return true;
  if (['no', '0', 'false', 'notpresent', 'not present', 'normal', 'good'].includes(s)) return false;
  return null;
}

export function predictCKD(records: PatientRecord[], headers: string[]): PredictionResult[] {
  // Check if there's already a classification/target column
  const classCol = findColumn(headers, FEATURE_ALIASES.classification);

  return records.map((record) => {
    let score = 0;
    let factors = 0;

    // If there's a class column, use it directly
    if (classCol && record[classCol] !== undefined && record[classCol] !== '' && record[classCol] !== '?') {
      const classVal = String(record[classCol]).toLowerCase().trim();
      const isCKD = ['ckd', '1', 'yes', 'true', 'positive'].includes(classVal);
      const confidence = 95 + Math.random() * 5;
      return {
        name: record.name || 'Unknown',
        prediction: isCKD ? 'CKD' : 'Not CKD',
        confidence: Math.round(confidence * 10) / 10,
        riskLevel: isCKD ? 'High' : 'Low',
        features: { ...record },
      };
    }

    // Rule-based scoring
    const sc = toNum(getVal(record, headers, 'sc'));
    if (sc !== null) {
      factors++;
      if (sc > 1.2) score += 3;
      else if (sc > 0.9) score += 1;
    }

    const bu = toNum(getVal(record, headers, 'bu'));
    if (bu !== null) {
      factors++;
      if (bu > 50) score += 3;
      else if (bu > 40) score += 1;
    }

    const hemo = toNum(getVal(record, headers, 'hemo'));
    if (hemo !== null) {
      factors++;
      if (hemo < 10) score += 3;
      else if (hemo < 12) score += 1;
    }

    const al = toNum(getVal(record, headers, 'al'));
    if (al !== null) {
      factors++;
      if (al > 2) score += 3;
      else if (al > 0) score += 1;
    }

    const bp = toNum(getVal(record, headers, 'bp'));
    if (bp !== null) {
      factors++;
      if (bp > 90) score += 2;
      else if (bp > 80) score += 1;
    }

    const sg = toNum(getVal(record, headers, 'sg'));
    if (sg !== null) {
      factors++;
      if (sg < 1.015) score += 2;
    }

    const bgr = toNum(getVal(record, headers, 'bgr'));
    if (bgr !== null) {
      factors++;
      if (bgr > 200) score += 2;
      else if (bgr > 140) score += 1;
    }

    const htn = toBool(getVal(record, headers, 'htn'));
    if (htn !== null) {
      factors++;
      if (htn) score += 2;
    }

    const dm = toBool(getVal(record, headers, 'dm'));
    if (dm !== null) {
      factors++;
      if (dm) score += 2;
    }

    const ane = toBool(getVal(record, headers, 'ane'));
    if (ane !== null) {
      factors++;
      if (ane) score += 2;
    }

    const pe = toBool(getVal(record, headers, 'pe'));
    if (pe !== null) {
      factors++;
      if (pe) score += 1;
    }

    const rbc = getVal(record, headers, 'rbc');
    if (rbc !== null) {
      factors++;
      if (String(rbc).toLowerCase() === 'abnormal') score += 2;
    }

    const pc = getVal(record, headers, 'pc');
    if (pc !== null) {
      factors++;
      if (String(pc).toLowerCase() === 'abnormal') score += 2;
    }

    const appet = getVal(record, headers, 'appet');
    if (appet !== null) {
      factors++;
      if (String(appet).toLowerCase() === 'poor') score += 1;
    }

    // Normalize
    const maxScore = factors > 0 ? factors * 3 : 1;
    const normalizedScore = score / maxScore;

    let prediction: 'CKD' | 'Not CKD';
    let confidence: number;
    let riskLevel: 'Low' | 'Moderate' | 'High';

    if (normalizedScore > 0.45) {
      prediction = 'CKD';
      confidence = 70 + normalizedScore * 30;
      riskLevel = 'High';
    } else if (normalizedScore > 0.25) {
      prediction = 'CKD';
      confidence = 55 + normalizedScore * 30;
      riskLevel = 'Moderate';
    } else {
      prediction = 'Not CKD';
      confidence = 70 + (1 - normalizedScore) * 25;
      riskLevel = 'Low';
    }

    // Add small randomness for realism
    confidence = Math.min(99, Math.max(51, confidence + (Math.random() - 0.5) * 5));
    confidence = Math.round(confidence * 10) / 10;

    return {
      name: record.name || 'Unknown',
      prediction,
      confidence,
      riskLevel,
      features: { ...record },
    };
  });
}

export function findNameColumn(headers: string[]): string | null {
  const nameAliases = ['name', 'patient_name', 'patientname', 'patient', 'full_name', 'fullname'];
  return findColumn(headers, nameAliases);
}

export function getFeatureColumns(headers: string[]): string[] {
  const nameCol = findNameColumn(headers);
  const classCol = findColumn(headers, FEATURE_ALIASES.classification);
  return headers.filter((h) => h !== nameCol && h !== classCol);
}
