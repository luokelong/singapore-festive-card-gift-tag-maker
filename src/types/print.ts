export type PaperSize = 'letter' | 'a4';

export interface PaperConfig {
  id: PaperSize;
  shortLabel: string;
  label: string;
  widthPt: number;
  heightPt: number;
  marginPt: number;
}

export type ThemeId =
  | 'ink-saver'
  | 'crimson-gold'
  | 'peranakan-pastel'
  | 'tropical-botanical';

export interface ThemeOption {
  id: ThemeId;
  name: string;
  description: string;
  isPro: boolean;
  swatchClasses: [string, string, string];
}

export type FestivalId = 'cny' | 'hari-raya' | 'deepavali' | 'christmas';

export type LayoutMode = 'tags-8up' | 'flat-4up' | 'folded-2up';

export type PersonalizeMode = 'same' | 'per-slot';

export interface SlotContent {
  festival: FestivalId;
  greeting: string;
  message: string;
  to: string;
  from: string;
  insideMessage: string;
}

export interface MakerFormState extends Record<string, unknown> {
  paperSize: PaperSize;
  festival: FestivalId;
  layoutMode: LayoutMode;
  personalizeMode: PersonalizeMode;
  shared: SlotContent;
  slots: SlotContent[];
  showCutGuides: boolean;
  showPunchHoles: boolean;
  includeInsidePage: boolean;
  themeId: ThemeId;
}

export type HostTier = 'free' | 'pro';

export interface HostContext {
  tier: HostTier;
  remainingQuota: number;
}

export interface ExportMeta {
  pageSize: PaperSize;
  widthPt: number;
  heightPt: number;
  filename: string;
  isProTheme: boolean;
  requestId?: string;
}

export interface ExportPayload extends ExportMeta {
  requestId: string;
  svgs: string[];
}

export type ExportMode = 'ios' | 'android' | 'iframe' | 'standalone';

export interface ExportResult {
  mode: ExportMode;
  requestId: string;
  pageCount: number;
  totalBytes: number;
  payload: ExportPayload;
}

export type ExportCompleteStatus = 'success' | 'error' | 'cancelled';

export interface ExportCompleteEvent {
  requestId?: string;
  status: ExportCompleteStatus;
  message?: string;
}

export interface ToastNotice {
  id: number;
  title: string;
  detail: string;
  tone: 'success' | 'info' | 'error';
}
