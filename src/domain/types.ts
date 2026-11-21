export type PublicationState = 'DRAFT' | 'REVIEWED' | 'PUBLISHED';

export type ServiceType = 'ASSESSMENT' | 'VACCINE' | 'IMMUNOGLOBULIN';

export type StockStatus = 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK' | 'UNKNOWN';

export type VoiceIntent =
  | 'OPEN_BITE_CARD'
  | 'FIND_CARE'
  | 'OPEN_PRACTICE'
  | 'UNKNOWN';

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface StockEvidence {
  status: StockStatus;
  updatedAt: string; // ISO date or datetime
  expiresAt: string; // ISO date or datetime
  source: string;
}

export interface Facility {
  id: string;
  dghsCode: string; // Strictly preserved as text (may contain leading zeros)
  localizedName: string;
  locality: string;
  address: string;
  coordinates: Coordinates;
  publicPhone: string;
  identitySource: string;
  publicationState: PublicationState;
  isDemo: boolean;
}

export interface PrivateFacilityRecord extends Facility {
  internalNotes?: string;
}

export interface ServiceRecord {
  id: string;
  facilityId: string;
  serviceType: ServiceType;
  evidenceSource: string;
  verificationDate: string; // YYYY-MM-DD
  reviewDueDate: string; // YYYY-MM-DD
  documentedHours: string; // Defaults to 'UNKNOWN' when unverified
  stockEvidence?: StockEvidence;
  publicationState: PublicationState;
}

export interface ApprovedContactInfo {
  emergencyLabelBn: string;
  emergencyNumber: string;
  emergencySourceUrl: string;
  emergencyDescriptionBn: string;
  healthAdviceLabelBn: string;
  healthAdviceNumber: string;
  healthAdviceSourceNoteBn: string;
  healthAdviceDescriptionBn: string;
  verifiedForLiveRelease: boolean;
}

export interface DirectorySnapshot {
  version: string;
  coverageDescription: string;
  generatedDate: string; // ISO date
  contentDate: string; // ISO date
  isDemoSnapshot: boolean;
  approvedContactInfo: ApprovedContactInfo;
  facilities: Facility[];
  services: ServiceRecord[];
}

export interface ActionStep {
  stepNumber: number;
  titleBn: string;
  detailBn: string;
}

export interface PracticeQuestion {
  id: string;
  promptBn: string;
  options: {
    id: string;
    labelBn: string;
    isCorrect: boolean;
    feedbackBn: string;
  }[];
}

export interface ReviewedContentPack {
  packId: string;
  version: string;
  contentDate: string;
  approvalStatus: 'DEMO_REVIEWED' | 'APPROVED';
  isDemo: boolean;
  provenanceNoteBn: string;
  nonDiagnosticNoticeBn: string;
  actionCardTitleBn: string;
  actionSteps: ActionStep[];
  doNotDoBn: string[];
  uncertainExposureNoteBn: string;
  audioUrl: string | null;
  audioLabelBn: string;
  audioIsDemoPlaceholder: boolean;
  preventionLessonTitleBn: string;
  preventionPointsBn: string[];
  practiceQuestions: PracticeQuestion[];
}

export type RadiusKm = 5 | 10 | 25;

export interface DirectoryQuery {
  serviceFilter: ServiceType | 'ALL';
  radiusKm: RadiusKm;
  userCoordinates: Coordinates | null;
  manualLocality: string;
  helpingAnotherArea: boolean;
  referenceDate: string; // YYYY-MM-DD
  page: number;
  pageSize: number;
}

export interface EvaluatedServiceItem {
  record: ServiceRecord;
  isExpired: boolean;
  effectiveStockStatus: StockStatus;
  stockExpired: boolean;
}

export interface FacilitySearchResult {
  facility: Facility;
  distanceKm: number | null; // Strictly null when no valid starting coordinates exist
  matchingServices: EvaluatedServiceItem[];
  allPublishedServices: EvaluatedServiceItem[];
}

export interface DirectoryQueryOutput {
  mode: 'DISTANCE' | 'LOCALITY_GROUPED';
  verifiedItems: FacilitySearchResult[];
  totalVerifiedCount: number;
  totalPages: number;
  currentPage: number;
  reconfirmationItems: FacilitySearchResult[];
  localityGroups: {
    locality: string;
    items: FacilitySearchResult[];
  }[];
}

export interface ReleaseValidationResult {
  ready: boolean;
  blockingReasons: string[];
}

export interface CsvRowError {
  rowNumber: number;
  field: string;
  message: string;
}

export interface CsvInspectionResult {
  headers: string[];
  sampleRows: Record<string, string>[];
  detectedColumns: {
    requiredFound: string[];
    missingSuggested: string[];
  };
}

export interface FacilityCsvImportResult {
  validCandidates: PrivateFacilityRecord[];
  errors: CsvRowError[];
  warnings: CsvRowError[];
}

export interface ServiceCsvImportResult {
  validServices: ServiceRecord[];
  errors: CsvRowError[];
}

export interface OfflinePackPayload {
  version: string;
  generatedDate: string;
  contentDate: string;
  snapshot: DirectorySnapshot;
  reviewedContent: ReviewedContentPack;
  audioUrl: string | null;
  audioVerified: boolean;
}

export interface OfflinePackStatus {
  hasActivePack: boolean;
  activePack: OfflinePackPayload | null;
  savedAtIso: string | null;
  lastErrorBn: string | null;
  lastSuccessBn: string | null;
}
