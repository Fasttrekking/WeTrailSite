import type { BuilderElement, BuilderPage, BuilderSection } from '../types/builder';
import type { SiteDetailItem } from '../types/site';
import { uid } from '../data/builderTemplates';

export function convertSiteDetailToBuilderPage(
  detail: SiteDetailItem,
  mode: 'duplicate' | 'edit_existing',
  heroVideoUrl?: string
): BuilderPage {
  const isDup = mode === 'duplicate';
  const cleanTitle = isDup ? `${detail.title} (עותק לעריכה)` : detail.title;
  const baseSlug = (detail.slug || `page-${detail.id}`).replace(/^\/+|\/+$/g, '');
  const exactRouteSlug = (detail.routePath || '').replace(/^\/+|\/+$/g, '');
  const cleanSlug = isDup
    ? detail.postType === 'mec-events'
      ? `${baseSlug}-new-${Date.now().toString(36).slice(-3)}`
      : `${baseSlug}-copy-${Date.now().toString(36).slice(-3)}`
    : exactRouteSlug || (detail.postType === 'mec-events' ? `events/${baseSlug}` : baseSlug);

  // Section 1: Hero / Header with Title + Cover Image
  const heroElements: BuilderElement[] = [
    {
      id: uid('el'),
      type: 'heading',
      text: cleanTitle,
      tag: 'h1',
      align: 'right',
      color: '#FFFFFF',
      fontSizePx: 40,
      animation: 'slide_up',
    },
  ];

  if (detail.mec?.startDate) {
    heroElements.push({
      id: uid('el'),
      type: 'text',
      content: `📅 תאריך קודם: ${detail.mec.startDate} (עדכנו כאן לתאריך החדש)`,
      align: 'right',
      color: '#FFD9CF',
      fontSizePx: 16,
    });
  }

  const sections: BuilderSection[] = [
    {
      id: uid('sec'),
      name: 'אזור כותרת ראשית',
      backgroundColor: '#100836',
      backgroundVideoUrl: heroVideoUrl || '',
      backgroundVideoOverlay: 0.45,
      textColor: '#FFFFFF',
      paddingTopPx: 108,
      paddingBottomPx: 44,
      maxWidth: 'boxed',
      columns: 1,
      gapPx: 12,
      borderRadiusPx: 0,
      elements: heroElements,
    },
  ];

  // Section 2: Main Content (Cover Image + Editable Text + Video if any)
  const contentElements: BuilderElement[] = [];
  if (detail.featuredImage) {
    contentElements.push({
      id: uid('el'),
      type: 'image',
      url: detail.featuredImage,
      alt: detail.title,
      widthPct: 100,
      maxHeightPx: 440,
      borderRadiusPx: 2,
      align: 'center',
    });
  }

  // Split plainText cleanly into manageable editable paragraphs/chunks
  const cleanedText = (detail.plainText || '').trim();
  if (cleanedText) {
    const paragraphs = cleanedText
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);

    // Group into up to 3 clean text blocks so editing feels breezy (not 40 tiny boxes)
    if (paragraphs.length <= 4) {
      paragraphs.forEach((para) => {
        contentElements.push({
          id: uid('el'),
          type: 'text',
          content: para,
          align: 'right',
          color: '#1E1938',
          fontSizePx: 16,
        });
      });
    } else {
      const mid = Math.ceil(paragraphs.length / 2);
      contentElements.push({
        id: uid('el'),
        type: 'text',
        content: paragraphs.slice(0, mid).join('\n\n'),
        align: 'right',
        color: '#1E1938',
        fontSizePx: 16,
      });
      contentElements.push({
        id: uid('el'),
        type: 'text',
        content: paragraphs.slice(mid).join('\n\n'),
        align: 'right',
        color: '#1E1938',
        fontSizePx: 16,
      });
    }
  } else {
    contentElements.push({
      id: uid('el'),
      type: 'text',
      content: 'הוסיפי כאן את תוכן העמוד...',
      align: 'right',
      color: '#1E1938',
      fontSizePx: 16,
    });
  }

  if (detail.videos && detail.videos.length > 0) {
    contentElements.push({
      id: uid('el'),
      type: 'video',
      url: detail.videos[0],
      aspectRatio: '16:9',
      borderRadiusPx: 2,
    });
  }

  sections.push({
    id: uid('sec'),
    name: 'אזור תוכן ותמונה (ניתן לעריכה)',
    backgroundColor: '#FFFFFF',
    textColor: '#100836',
    paddingTopPx: 40,
    paddingBottomPx: 40,
    maxWidth: 'boxed',
    columns: 1,
    gapPx: 18,
    borderRadiusPx: 0,
    elements: contentElements,
  });

  // Section 3: Extracted UPay buttons (if any) + Built-in Registration Form -> Google Sheets + Email Push
  const actionElements: BuilderElement[] = [];
  if (detail.extractedLinks?.upayUrls?.length > 0) {
    detail.extractedLinks.upayUrls.forEach((upayUrl, idx) => {
      actionElements.push({
        id: uid('el'),
        type: 'button',
        label:
          detail.extractedLinks.upayUrls.length > 1
            ? `לתשלום ב-UPay (אפשרות ${idx + 1})`
            : 'להרשמה ותשלום ב-UPay',
        url: upayUrl,
        align: 'right',
        bgColor: '#E27056',
        textColor: '#FFFFFF',
        radiusPx: 4,
        openInNewTab: true,
      });
    });
  }

  actionElements.push({
    id: uid('el'),
    type: 'form',
    eventName: detail.title,
    heading: `הרשמה / השארת פרטים · ${detail.title}`,
    buttonText: 'שליחת הרשמה',
    showNationalId: true,
    showCity: true,
    showShirtSize: true,
    showNotes: true,
  });

  sections.push({
    id: uid('sec'),
    name: 'אזור הרשמה ותשלום (Google Sheets + מייל Push)',
    backgroundColor: '#FDF1ED',
    textColor: '#100836',
    paddingTopPx: 40,
    paddingBottomPx: 48,
    maxWidth: 'boxed',
    columns: 1,
    gapPx: 16,
    borderRadiusPx: 0,
    elements: actionElements,
  });

  return {
    id: uid('bp'),
    title: cleanTitle,
    slug: cleanSlug,
    status: 'publish',
    accessLevel: 'public',
    categories: (detail.categories || []).map((c) => c.label).filter((c) => c && c !== 'Uncategorized'),
    sections,
    updatedAt: new Date().toISOString(),
  };
}
