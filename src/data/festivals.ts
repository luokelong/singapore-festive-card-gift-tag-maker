import type {
  FestivalId,
  LayoutMode,
  MakerFormState,
  SlotContent,
  ThemeId,
  ThemeOption,
} from '../types/print';

export const TOOL_TITLE = 'Singapore Festive Card & Gift Tag Maker';
export const TOOL_SUBTITLE =
  'Customize festivals, multi-up layouts, messages & print styles';
export const TOOL_SLUG = 'singapore-festive-card-gift-tag-maker';

export interface FestivalPreset {
  id: FestivalId;
  name: string;
  shortName: string;
  motifLabel: string;
  defaultGreeting: string;
  defaultMessage: string;
  defaultInsideMessage: string;
  defaultFrom: string;
  sampleRecipients: string[];
}

export const FESTIVAL_PRESETS: Record<FestivalId, FestivalPreset> = {
  cny: {
    id: 'cny',
    name: 'Chinese New Year',
    shortName: 'CNY',
    motifLabel: 'Lantern & Knot',
    defaultGreeting: 'Gong Xi Fa Cai',
    defaultMessage: 'Wishing you prosperity, good health & joy',
    defaultInsideMessage:
      'May the new year bring abundant blessings, harmony at home, and success in every endeavour.',
    defaultFrom: 'The Tan Family',
    sampleRecipients: [
      'Ah Ma & Ah Gong',
      'Uncle Wei Ming',
      'Auntie Mei Ling',
      'Rachel & Marcus',
      'Chloe Lim',
      'Daniel Koh',
      'Sarah & Ben',
      'Office Team',
    ],
  },
  'hari-raya': {
    id: 'hari-raya',
    name: 'Hari Raya Aidilfitri',
    shortName: 'Hari Raya',
    motifLabel: 'Ketupat & Crescent',
    defaultGreeting: 'Selamat Hari Raya',
    defaultMessage: 'Maaf Zahir & Batin · Peace & blessings',
    defaultInsideMessage:
      'Wishing you and your loved ones a joyous Aidilfitri filled with warmth, gratitude, and togetherness.',
    defaultFrom: 'Farah & Amir',
    sampleRecipients: [
      'Mak & Ayah',
      'Kak Aisyah',
      'Abang Hakim',
      'Nadia & Ryan',
      'Siti Nurhaliza',
      'Hafiz & Family',
      'Zainab',
      'Neighbours',
    ],
  },
  deepavali: {
    id: 'deepavali',
    name: 'Deepavali',
    shortName: 'Deepavali',
    motifLabel: 'Oil Lamp & Lotus',
    defaultGreeting: 'Happy Deepavali',
    defaultMessage: 'May the Festival of Lights bring joy & peace',
    defaultInsideMessage:
      'May every oil lamp brighten your home with happiness, good health, and lasting prosperity this year.',
    defaultFrom: 'Priya & Arjun',
    sampleRecipients: [
      'Amma & Appa',
      'Uncle Ravi',
      'Auntie Lakshmi',
      'Kavitha & Dev',
      'Meera Nair',
      'Vikram Raj',
      'Ananya & Sam',
      'Study Group',
    ],
  },
  christmas: {
    id: 'christmas',
    name: 'Christmas',
    shortName: 'Christmas',
    motifLabel: 'Star & Pine Sprig',
    defaultGreeting: 'Merry Christmas',
    defaultMessage: 'Warm wishes for a joyful festive season',
    defaultInsideMessage:
      'Sending cheerful holiday wishes from sunny Singapore for a restful season and a bright year ahead.',
    defaultFrom: 'Claire & Joshua',
    sampleRecipients: [
      'Mum & Dad',
      'Hannah Ng',
      'Ryan & Michelle',
      'Ethan Chua',
      'Grace Wong',
      'Lucas & Joey',
      'Ms. Evelyn',
      'Secret Santa',
    ],
  },
};

export const FESTIVAL_LIST: FestivalPreset[] = [
  FESTIVAL_PRESETS.cny,
  FESTIVAL_PRESETS['hari-raya'],
  FESTIVAL_PRESETS.deepavali,
  FESTIVAL_PRESETS.christmas,
];

export interface LayoutOption {
  id: LayoutMode;
  name: string;
  shortLabel: string;
  slotCount: number;
  gridSpec: string;
}

export const LAYOUT_OPTIONS: LayoutOption[] = [
  {
    id: 'tags-8up',
    name: '8-Up Gift Tags',
    shortLabel: '8-Up Tags',
    slotCount: 8,
    gridSpec: '2 × 4 grid',
  },
  {
    id: 'flat-4up',
    name: '4-Up Flat Cards',
    shortLabel: '4-Up Flat',
    slotCount: 4,
    gridSpec: '2 × 2 grid',
  },
  {
    id: 'folded-2up',
    name: '2-Up Folded Cards',
    shortLabel: '2-Up Folded',
    slotCount: 2,
    gridSpec: '1 × 2 side-fold',
  },
];

export const LAYOUT_BY_ID: Record<LayoutMode, LayoutOption> = {
  'tags-8up': LAYOUT_OPTIONS[0],
  'flat-4up': LAYOUT_OPTIONS[1],
  'folded-2up': LAYOUT_OPTIONS[2],
};

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'ink-saver',
    name: 'Ink Saver',
    description: 'Crisp black & white line art ideal for colored cardstock',
    isPro: false,
    swatchClasses: ['bg-[#FFFFFF]', 'bg-[#111111]', 'bg-[#64748B]'],
  },
  {
    id: 'crimson-gold',
    name: 'Crimson & Gold',
    description: 'Auspicious crimson, imperial gold & classic serif accents',
    isPro: true,
    swatchClasses: ['bg-[#FFFDF9]', 'bg-[#9F1239]', 'bg-[#B4822C]'],
  },
  {
    id: 'peranakan-pastel',
    name: 'Peranakan Pastel',
    description: 'Heritage Straits teal, nyonya rose & porcelain cream',
    isPro: true,
    swatchClasses: ['bg-[#FCF8F2]', 'bg-[#0F766E]', 'bg-[#BE4B68]'],
  },
  {
    id: 'tropical-botanical',
    name: 'Tropical Botanical',
    description: 'Garden City emerald, warm ochre gold & botanical mist',
    isPro: true,
    swatchClasses: ['bg-[#F7FAF7]', 'bg-[#166534]', 'bg-[#A16207]'],
  },
];

export interface ThemeVectorPalette {
  pageFill: string;
  cardFill: string;
  borderStroke: string;
  borderWidth: number;
  innerAccentStroke: string | null;
  emblemPrimary: string;
  emblemSecondary: string;
  emblemDetail: string;
  headingFill: string;
  bodyFill: string;
  labelFill: string;
  lineRuleStroke: string;
  cutGuideStroke: string;
  foldGuideStroke: string;
  mutedMetaFill: string;
  headingFont: string;
  bodyFont: string;
  metaFont: string;
  cornerStyle: 'none' | 'double-bracket' | 'peranakan-tile' | 'botanical-arc';
}

export const THEME_PALETTES: Record<ThemeId, ThemeVectorPalette> = {
  'ink-saver': {
    pageFill: '#FFFFFF',
    cardFill: '#FFFFFF',
    borderStroke: '#1E293B',
    borderWidth: 0.9,
    innerAccentStroke: null,
    emblemPrimary: '#111111',
    emblemSecondary: '#475569',
    emblemDetail: '#FFFFFF',
    headingFill: '#111111',
    bodyFill: '#334155',
    labelFill: '#475569',
    lineRuleStroke: '#94A3B8',
    cutGuideStroke: '#94A3B8',
    foldGuideStroke: '#64748B',
    mutedMetaFill: '#64748B',
    headingFont: '"Helvetica", Arial, sans-serif',
    bodyFont: '"Helvetica", Arial, sans-serif',
    metaFont: '"Courier", monospace',
    cornerStyle: 'none',
  },
  'crimson-gold': {
    pageFill: '#FFFFFF',
    cardFill: '#FFFDF9',
    borderStroke: '#9F1239',
    borderWidth: 1.15,
    innerAccentStroke: '#B4822C',
    emblemPrimary: '#9F1239',
    emblemSecondary: '#B4822C',
    emblemDetail: '#FFFDF9',
    headingFill: '#881337',
    bodyFill: '#4C2B33',
    labelFill: '#9F1239',
    lineRuleStroke: '#D8BE8C',
    cutGuideStroke: '#C8A98E',
    foldGuideStroke: '#B4822C',
    mutedMetaFill: '#7C5A5E',
    headingFont: '"Times", Georgia, serif',
    bodyFont: '"Helvetica", Arial, sans-serif',
    metaFont: '"Times", Georgia, serif',
    cornerStyle: 'double-bracket',
  },
  'peranakan-pastel': {
    pageFill: '#FFFFFF',
    cardFill: '#FCF8F2',
    borderStroke: '#0F766E',
    borderWidth: 1.1,
    innerAccentStroke: '#BE4B68',
    emblemPrimary: '#0F766E',
    emblemSecondary: '#BE4B68',
    emblemDetail: '#FCF8F2',
    headingFill: '#115E59',
    bodyFill: '#3F4F4D',
    labelFill: '#BE4B68',
    lineRuleStroke: '#C9BDB4',
    cutGuideStroke: '#9AB8B3',
    foldGuideStroke: '#0F766E',
    mutedMetaFill: '#5B706D',
    headingFont: '"Times", Georgia, serif',
    bodyFont: '"Helvetica", Arial, sans-serif',
    metaFont: '"Helvetica", Arial, sans-serif',
    cornerStyle: 'peranakan-tile',
  },
  'tropical-botanical': {
    pageFill: '#FFFFFF',
    cardFill: '#F7FAF7',
    borderStroke: '#166534',
    borderWidth: 1.1,
    innerAccentStroke: '#A16207',
    emblemPrimary: '#166534',
    emblemSecondary: '#A16207',
    emblemDetail: '#F7FAF7',
    headingFill: '#14532D',
    bodyFill: '#37483D',
    labelFill: '#A16207',
    lineRuleStroke: '#B6C9BA',
    cutGuideStroke: '#9AB3A1',
    foldGuideStroke: '#166534',
    mutedMetaFill: '#546B5C',
    headingFont: '"Times", Georgia, serif',
    bodyFont: '"Helvetica", Arial, sans-serif',
    metaFont: '"Helvetica", Arial, sans-serif',
    cornerStyle: 'botanical-arc',
  },
};

export function createDefaultSlot(
  festival: FestivalId,
  recipient = ''
): SlotContent {
  const preset = FESTIVAL_PRESETS[festival];
  return {
    festival,
    greeting: preset.defaultGreeting,
    message: preset.defaultMessage,
    to: recipient,
    from: preset.defaultFrom,
    insideMessage: preset.defaultInsideMessage,
  };
}

export function createDefaultSlots(festival: FestivalId): SlotContent[] {
  const preset = FESTIVAL_PRESETS[festival];
  return Array.from({ length: 8 }, (_, idx) =>
    createDefaultSlot(festival, preset.sampleRecipients[idx] ?? '')
  );
}

export const DEFAULT_FORM_STATE: MakerFormState = {
  paperSize: 'a4',
  festival: 'cny',
  layoutMode: 'tags-8up',
  personalizeMode: 'same',
  shared: createDefaultSlot('cny', ''),
  slots: createDefaultSlots('cny'),
  showCutGuides: true,
  showPunchHoles: true,
  includeInsidePage: false,
  themeId: 'ink-saver',
};

export const VALID_FESTIVAL_IDS = new Set<FestivalId>(
  FESTIVAL_LIST.map((item) => item.id)
);
export const VALID_LAYOUT_MODES = new Set<LayoutMode>(
  LAYOUT_OPTIONS.map((item) => item.id)
);
export const VALID_THEME_IDS = new Set<ThemeId>(
  THEME_OPTIONS.map((item) => item.id)
);

export const FIELD_LIMITS = {
  greeting: 42,
  message: 90,
  to: 32,
  from: 32,
  insideMessage: 150,
} as const;

export function isPresetDefaultCopy(slot: SlotContent): boolean {
  return FESTIVAL_LIST.some(
    (preset) =>
      slot.greeting.trim() === preset.defaultGreeting &&
      slot.message.trim() === preset.defaultMessage
  );
}
