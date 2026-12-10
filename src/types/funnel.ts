export type ExperienceLevel = 'none' | '6m-1y' | '1y-3y' | '3y+';
export type EnglishLevel = 'basic' | 'intermediate' | 'advanced';
export type DriverLicense = 'none' | 'B' | 'CDE';

export type StartWindow = 'next-30-60' | 'q1' | 'q2' | 'h2';
export type ContractDuration = 'short' | 'medium' | 'long';
export type VisaPreference = 'H-2B' | 'H-2A' | 'all';

export type UsRegionId = 'east-south' | 'northwest-west' | 'midwest-mountains' | 'any';

export type SkillCategoryId = 'field' | 'safety' | 'hospitality';

export type HousingLikelihood = 'Alta' | 'Moderada' | 'Variável';

export interface ProfessionOption {
  id: string;
  labelPt: string;
  labelEn: string;
  summary: string;
  keywords: string[];
}

export interface SkillOption {
  id: string;
  category: SkillCategoryId;
  labelPt: string;
  labelEn: string;
  resumeBulletEn: string;
}

export interface RegionOption {
  id: UsRegionId;
  labelPt: string;
  labelEn: string;
  climateNote: string;
  states: { code: string; name: string }[];
  highlights: string;
}

export interface FunnelState {
  currentStep: number; // 1 to 5
  viewMode: 'wizard' | 'results';
  // Step 1
  professions: string[];
  customProfession: string;
  experience: ExperienceLevel;
  englishLevel: EnglishLevel;
  driverLicense: DriverLicense;
  // Step 2
  skills: string[];
  // Step 3
  startWindow: StartWindow;
  duration: ContractDuration;
  visaPreference: VisaPreference;
  // Step 4
  regions: UsRegionId[];
  // Step 5
  housingPriority: boolean;
  transportPriority: boolean;
  overtimePriority: boolean;
  minHourlyWage: number;
}

export interface SeasonalNiche {
  id: string;
  titlePt: string;
  titleEn: string;
  dolSearchTerm: string;
  fallbackSearchTerms: string[];
  visaCode: 'H-2B' | 'H-2A';
  wageMinUsd: number;
  wageMaxUsd: number;
  typicalWageUsd: number;
  housingLikelihood: HousingLikelihood;
  housingDetailPt: string;
  overtimeCommon: boolean;
  transportCommon: boolean;
  minEnglish: EnglishLevel;
  strongRegions: Exclude<UsRegionId, 'any'>[];
  featuredStates: { code: string; name: string }[];
  primaryProfessions: string[];
  secondaryProfessions: string[];
  keySkills: string[];
  bonusSkills: string[];
  licensePreference?: DriverLicense;
  peakNotePt: string;
  coreDutiesEn: string[];
}

export interface DolSampleJob {
  caseNumber: string;
  jobTitle: string;
  jobDuties: string;
  socTitle: string;
  employerName: string;
  city: string;
  state: string;
  wageFrom: number | null;
  wageTo: number | null;
  payUnit: string;
  beginDate: string;
  endDate: string;
  jobUrl: string;
}

export interface DolVerificationResult {
  status: 'exact' | 'adjusted' | 'empty' | 'error';
  count: number;
  appliedSearch: string;
  appliedLocation: string;
  appliedStartDate: string;
  appliedJobType: VisaPreference;
  verifiedUrl: string;
  adjustmentReasonPt: string | null;
  sampleJobs: DolSampleJob[];
  checkedAtIso: string;
}

export interface NicheMatch {
  niche: SeasonalNiche;
  score: number;
  matchReasons: string[];
  recommendedStateCode: string;
  recommendedStateName: string;
  calculatedStartDate: string; // YYYY-MM-DD
  dolUrl: string;
}

export interface SimulatorConfig {
  selectedNicheId: string | null;
  hourlyWageUsd: number;
  weeklyOvertimeHours: number;
  exchangeRateBrl: number;
  mode: 'net' | 'gross';
  taxRatePercent: number;
  monthlyHousingCostUsd: number;
  employerFreeHousing: boolean;
}

export interface CandidateKitState {
  fullName: string;
  cityStateBr: string;
  email: string;
  phoneWhatsapp: string;
  customResumeText: string | null;
  customEmailText: string | null;
  checkedChecklistIds: string[];
}
