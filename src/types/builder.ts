import type { HeadingAnimationType, ItemAccessLevel } from './site';

export type BuilderElementType =
  | 'heading'
  | 'text'
  | 'image'
  | 'video'
  | 'form'
  | 'spacer'
  | 'box'
  | 'button'
  | 'inner_section';

export type TextAlign = 'right' | 'center' | 'left';

export interface BuilderHeadingElement {
  id: string;
  type: 'heading';
  text: string;
  tag: 'h1' | 'h2' | 'h3';
  align: TextAlign;
  color: string;
  fontSizePx: number;
  fontFamily?: string;
  fontWeight?: 400 | 500 | 700 | 800 | 900;
  italic?: boolean;
  underline?: boolean;
  linkUrl?: string;
  animation: 'default' | HeadingAnimationType;
}

export interface BuilderTextElement {
  id: string;
  type: 'text';
  content: string;
  align: TextAlign;
  color: string;
  fontSizePx: number;
  fontFamily?: string;
  fontWeight?: 400 | 500 | 700 | 800 | 900;
  italic?: boolean;
}

export interface BuilderImageElement {
  id: string;
  type: 'image';
  url: string;
  alt: string;
  widthPct: number;
  maxHeightPx: number;
  borderRadiusPx: number;
  align: TextAlign;
  objectFit?: 'contain' | 'cover';
  objectPosition?: 'center' | 'top' | 'bottom';
  aspectRatio?: 'auto' | '16/9' | '4/3' | '1/1' | '3/4';
  frameBg?: string;
  framePaddingPx?: number;
  borderWidthPx?: number;
  borderColor?: string;
  shadow?: boolean;
  caption?: string;
  linkUrl?: string;
}

export interface BuilderVideoElement {
  id: string;
  type: 'video';
  url: string;
  aspectRatio: '16:9' | '4:3' | '9:16';
  borderRadiusPx: number;
}

export type CustomFormFieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'tel'
  | 'email'
  | 'date'
  | 'select'
  | 'radio'
  | 'checkbox';

export interface CustomFormField {
  id: string;
  label: string;
  type: CustomFormFieldType;
  required: boolean;
  placeholder?: string;
  options?: string[];
}

export interface BuilderFormElement {
  id: string;
  type: 'form';
  eventName: string;
  heading: string;
  buttonText: string;
  showNationalId: boolean;
  showCity: boolean;
  showShirtSize: boolean;
  showNotes: boolean;
  customFields?: CustomFormField[];
}

export interface BuilderSpacerElement {
  id: string;
  type: 'spacer';
  heightPx: number;
  showDivider: boolean;
  dividerColor: string;
  dividerThicknessPx?: number;
  dividerWidthPct?: number;
  dividerStyle?: 'solid' | 'dashed' | 'dotted';
  align?: TextAlign;
}

export interface BuilderBoxElement {
  id: string;
  type: 'box';
  title: string;
  content: string;
  bgColor: string;
  bgOpacity?: number; // 0..1 (1 = full color, 0.15 = light/soft tint, 0 = transparent)
  textColor: string;
  borderColor: string;
  borderWidthPx: number;
  accentSide: 'right' | 'top' | 'none';
  accentColor: string;
  borderRadiusPx: number;
  paddingPx: number;
  minHeightPx?: number;
  shadow: boolean;
  align: TextAlign;
}

export interface BuilderButtonElement {
  id: string;
  type: 'button';
  label: string;
  url: string;
  align: TextAlign;
  bgColor: string;
  bgOpacity?: number; // 0..1 (1 = full color, 0.15 = light/soft tint, 0 = transparent)
  textColor: string;
  radiusPx: number;
  openInNewTab: boolean;
}

export interface BuilderInnerSectionElement {
  id: string;
  type: 'inner_section';
  columns: 1 | 2 | 3;
  columnWidthsPct?: number[]; // e.g. [60, 40] or [25, 50, 25]
  backgroundColor: string;
  backgroundOpacity?: number; // 0..1 (controls color intensity / lightness on white)
  borderColor: string;
  borderRadiusPx: number;
  paddingPx: number;
  gapPx: number;
  children: Exclude<BuilderElement, BuilderInnerSectionElement>[];
}

export type BuilderElement = (
  | BuilderHeadingElement
  | BuilderTextElement
  | BuilderImageElement
  | BuilderVideoElement
  | BuilderFormElement
  | BuilderSpacerElement
  | BuilderBoxElement
  | BuilderButtonElement
  | BuilderInnerSectionElement
) & {
  columnIndex?: 0 | 1 | 2;
};

export interface BuilderColumnStyle {
  bgColor?: string;
  bgOpacity?: number;
  paddingPx?: number;
}

export interface BuilderSection {
  id: string;
  name: string;
  backgroundColor: string;
  backgroundOpacity?: number; // 0..1 (controls color intensity / lightness)
  backgroundImage?: string;
  backgroundVideoUrl?: string;
  backgroundVideoOverlay?: number;
  textColor: string;
  paddingTopPx: number;
  paddingBottomPx: number;
  maxWidth: 'boxed' | 'full';
  columns: 1 | 2 | 3;
  columnWidthsPct?: number[]; // e.g. [60, 40] or [25, 50, 25]
  columnStyles?: BuilderColumnStyle[];
  gapPx: number;
  borderRadiusPx: number;
  elements: BuilderElement[];
}

export interface BuilderPage {
  id: string;
  title: string;
  slug: string; // e.g. "desert-camp-2027" -> /desert-camp-2027/  |  "__home__" appends to homepage
  heroVideoUrl?: string; // Optional full-bleed Hero video behind page title & transparent top menu
  pageBgColor?: string; // Optional full-page background color
  status: 'publish' | 'draft';
  accessLevel: ItemAccessLevel;
  categories: string[];
  sections: BuilderSection[];
  updatedAt: string;
}

export interface BuilderTemplate {
  id: string;
  name: string;
  scope: 'section' | 'page';
  description: string;
  sections: BuilderSection[];
  createdAt: string;
}
