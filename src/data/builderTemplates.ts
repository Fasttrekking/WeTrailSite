import type {
  BuilderElement,
  BuilderElementType,
  BuilderInnerSectionElement,
  BuilderSection,
  BuilderTemplate,
} from '../types/builder';

export function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function cloneSectionsWithFreshIds(sections: BuilderSection[]): BuilderSection[] {
  const cloneEl = (el: BuilderElement): BuilderElement => {
    if (el.type === 'inner_section') {
      return {
        ...el,
        id: uid('el'),
        children: el.children.map((c) => ({ ...c, id: uid('el') })),
      };
    }
    return { ...el, id: uid('el') };
  };
  return sections.map((s) => ({
    ...s,
    id: uid('sec'),
    elements: s.elements.map(cloneEl),
  }));
}

export function createDefaultElement(type: BuilderElementType): BuilderElement {
  switch (type) {
    case 'heading':
      return {
        id: uid('el'),
        type: 'heading',
        text: 'כותרת חדשה',
        tag: 'h2',
        align: 'right',
        color: '#100836',
        fontSizePx: 32,
        animation: 'default',
      };
    case 'text':
      return {
        id: uid('el'),
        type: 'text',
        content: 'הקלידי כאן את הטקסט שלך — אפשר לכתוב מספר שורות ולפרט על האירוע, המסלול או המועדון.',
        align: 'right',
        color: '#221d3b',
        fontSizePx: 16,
      };
    case 'image':
      return {
        id: uid('el'),
        type: 'image',
        url: '',
        alt: 'תמונת WeTrail',
        widthPct: 100,
        maxHeightPx: 420,
        borderRadiusPx: 2,
        align: 'center',
      };
    case 'video':
      return {
        id: uid('el'),
        type: 'video',
        url: 'https://youtu.be/O8xk9J5cTss',
        aspectRatio: '16:9',
        borderRadiusPx: 2,
      };
    case 'form':
      return {
        id: uid('el'),
        type: 'form',
        eventName: 'אירוע WeTrail חדש',
        heading: 'הרשמה והשארת פרטים',
        buttonText: 'שליחת הרשמה',
        showNationalId: true,
        showCity: true,
        showShirtSize: true,
        showNotes: true,
      };
    case 'spacer':
      return {
        id: uid('el'),
        type: 'spacer',
        heightPx: 24,
        showDivider: true,
        dividerColor: '#E27056',
        dividerThicknessPx: 4,
        dividerWidthPct: 100,
        dividerStyle: 'solid',
        align: 'right',
      };
    case 'box':
      return {
        id: uid('el'),
        type: 'box',
        title: 'קוביית הדגשה ועיצוב',
        content: 'הקלידי כאן מלל מודגש, טיפ חשוב או הערה בולטת (אפשר להשאיר ריק לשימוש כקובייה ויזואלית צבעונית).',
        bgColor: '#FDF1ED',
        textColor: '#100836',
        borderColor: '#E27056',
        borderWidthPx: 1,
        accentSide: 'right',
        accentColor: '#E27056',
        borderRadiusPx: 4,
        paddingPx: 22,
        minHeightPx: 0,
        shadow: true,
        align: 'right',
      };
    case 'button':
      return {
        id: uid('el'),
        type: 'button',
        label: 'להרשמה ותשלום ב-UPay',
        url: 'https://we-trail-app.vercel.app',
        align: 'right',
        bgColor: '#E27056',
        textColor: '#FFFFFF',
        radiusPx: 4,
        openInNewTab: true,
      };
    case 'inner_section':
      return {
        id: uid('el'),
        type: 'inner_section',
        columns: 2,
        backgroundColor: '#FDF1ED',
        borderColor: '#E27056',
        borderRadiusPx: 2,
        paddingPx: 20,
        gapPx: 16,
        children: [
          {
            id: uid('el'),
            type: 'heading',
            text: 'כותרת באזור הפנימי',
            tag: 'h3',
            align: 'right',
            color: '#100836',
            fontSizePx: 22,
            animation: 'default',
          },
          {
            id: uid('el'),
            type: 'text',
            content: 'תוכן בתוך האזור הפנימי — ניתן להוסיף כאן טקסט, תמונה, כפתור או טופס.',
            align: 'right',
            color: '#221d3b',
            fontSizePx: 15,
          },
        ],
      } as BuilderInnerSectionElement;
  }
}

export function createEmptySection(name = 'אזור חדש'): BuilderSection {
  return {
    id: uid('sec'),
    name,
    backgroundColor: '#FFFFFF',
    textColor: '#100836',
    paddingTopPx: 44,
    paddingBottomPx: 44,
    maxWidth: 'boxed',
    columns: 1,
    gapPx: 18,
    borderRadiusPx: 0,
    elements: [createDefaultElement('heading'), createDefaultElement('text')],
  };
}

export const STARTER_TEMPLATES: BuilderTemplate[] = [
  {
    id: 'tpl-landing-camp',
    name: 'תבנית דף נחיתה מלא · מחנה / אירוע פרימיום',
    scope: 'page',
    description: 'אזור פתיחה כהה + 3 קוביות יתרונות באזור פנימי + וידאו + טופס רישום מחובר ל-Google Sheets',
    createdAt: '2026-12-23',
    sections: [
      {
        id: 'tpl-s1',
        name: 'אזור פתיחה כהה (Hero)',
        backgroundColor: '#100836',
        textColor: '#FFFFFF',
        paddingTopPx: 56,
        paddingBottomPx: 56,
        maxWidth: 'boxed',
        columns: 1,
        gapPx: 14,
        borderRadiusPx: 0,
        elements: [
          {
            id: 'tpl-e1',
            type: 'heading',
            text: 'שם המחנה / האירוע המיוחד 2027',
            tag: 'h1',
            align: 'center',
            color: '#FFFFFF',
            fontSizePx: 44,
            animation: 'slide_up',
          },
          {
            id: 'tpl-e2',
            type: 'text',
            content: 'חוויית ריצת שטח והליכה ספורטיבית Fast Trekking בליווי צוות המאמנים של WeTrail — כולל 5 אירועי שישיטרייל במתנה!',
            align: 'center',
            color: '#E3DFF5',
            fontSizePx: 18,
          },
          {
            id: 'tpl-e3',
            type: 'button',
            label: 'שריינו מקום ותשלום ב-UPay',
            url: '#registration-form',
            align: 'center',
            bgColor: '#E27056',
            textColor: '#FFFFFF',
            radiusPx: 4,
            openInNewTab: false,
          },
        ],
      },
      {
        id: 'tpl-s2',
        name: 'מה כולל האירוע (אזור פנימי 3 עמודות)',
        backgroundColor: '#FDF1ED',
        textColor: '#100836',
        paddingTopPx: 46,
        paddingBottomPx: 46,
        maxWidth: 'boxed',
        columns: 1,
        gapPx: 18,
        borderRadiusPx: 0,
        elements: [
          {
            id: 'tpl-e4',
            type: 'heading',
            text: 'מה מחכה לכם באירוע?',
            tag: 'h2',
            align: 'center',
            color: '#100836',
            fontSizePx: 32,
            animation: 'slide_up',
          },
          {
            id: 'tpl-e5',
            type: 'inner_section',
            columns: 3,
            backgroundColor: '#FFFFFF',
            borderColor: '#E27056',
            borderRadiusPx: 2,
            paddingPx: 20,
            gapPx: 16,
            children: [
              {
                id: 'tpl-c1',
                type: 'text',
                content: '🏔️ מסלולי שטח מרהיבים בחלוקה ל-3 קבוצות קצב (FASTTREKKING, אמצע וארוכה).',
                align: 'right',
                color: '#100836',
                fontSizePx: 15,
              },
              {
                id: 'tpl-c2',
                type: 'text',
                content: '🎁 5 כניסות שישיטרייל במתנה באפליקציית WeTrailApp מיד עם אישור התשלום.',
                align: 'right',
                color: '#100836',
                fontSizePx: 15,
              },
              {
                id: 'tpl-c3',
                type: 'text',
                content: '🤝 ליווי צמוד של מאמני WeTrail, אווירה קהילתית ופריסה מפנקת בסיום.',
                align: 'right',
                color: '#100836',
                fontSizePx: 15,
              },
            ],
          },
        ],
      },
      {
        id: 'tpl-s3',
        name: 'וידאו + טופס הרשמה (Google Sheets + מייל Push)',
        backgroundColor: '#FFFFFF',
        textColor: '#100836',
        paddingTopPx: 48,
        paddingBottomPx: 56,
        maxWidth: 'boxed',
        columns: 2,
        gapPx: 24,
        borderRadiusPx: 0,
        elements: [
          {
            id: 'tpl-e6',
            type: 'video',
            url: 'https://youtu.be/O8xk9J5cTss',
            aspectRatio: '16:9',
            borderRadiusPx: 2,
          },
          {
            id: 'tpl-e7',
            type: 'form',
            eventName: 'אירוע פרימיום WeTrail',
            heading: 'הרשמה לאירוע',
            buttonText: 'שליחת הרשמה',
            showNationalId: true,
            showCity: true,
            showShirtSize: true,
            showNotes: true,
          },
        ],
      },
    ],
  },
  {
    id: 'tpl-sec-image-text',
    name: 'אזור תמונה + טקסט וכפתור (2 עמודות)',
    scope: 'section',
    description: 'פריסה קלאסית ב-2 עמודות: תמונה בצד אחד וכותרת + טקסט + כפתור בצד השני',
    createdAt: '2026-12-23',
    sections: [
      {
        id: 'tpl-it-1',
        name: 'אזור תמונה וטקסט',
        backgroundColor: '#FFFFFF',
        textColor: '#100836',
        paddingTopPx: 44,
        paddingBottomPx: 44,
        maxWidth: 'boxed',
        columns: 2,
        gapPx: 24,
        borderRadiusPx: 0,
        elements: [
          {
            id: 'tpl-it-img',
            type: 'image',
            url: 'https://www.wetrail.co.il/wp-content/uploads/2022/07/לוגו-אופקי-רקע-שקוף-מלבן.png',
            alt: 'WeTrail',
            widthPct: 100,
            maxHeightPx: 360,
            borderRadiusPx: 2,
            align: 'center',
          },
          {
            id: 'tpl-it-inner',
            type: 'inner_section',
            columns: 1,
            backgroundColor: '#FDF1ED',
            borderColor: '#E27056',
            borderRadiusPx: 2,
            paddingPx: 22,
            gapPx: 12,
            children: [
              {
                id: 'tpl-it-h',
                type: 'heading',
                text: 'כותרת מרכזית לאזור',
                tag: 'h2',
                align: 'right',
                color: '#100836',
                fontSizePx: 28,
                animation: 'slide_up',
              },
              {
                id: 'tpl-it-p',
                type: 'text',
                content: 'כתבי כאן פסקה שמסבירה על הפעילות, המסלול או ההטבה למנויי המועדון.',
                align: 'right',
                color: '#221d3b',
                fontSizePx: 16,
              },
              {
                id: 'tpl-it-btn',
                type: 'button',
                label: 'לפרטים והרשמה',
                url: '/2joinus/',
                align: 'right',
                bgColor: '#E27056',
                textColor: '#FFFFFF',
                radiusPx: 4,
                openInNewTab: false,
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'tpl-sec-pricing',
    name: 'אזור מחירים ותשלום UPay (חבר מועדון / אורח)',
    scope: 'section',
    description: 'שני כרטיסי תשלום ברורים עם כפתורי UPay לחבר מועדון ולאורח',
    createdAt: '2026-12-23',
    sections: [
      {
        id: 'tpl-pr-1',
        name: 'אזור מחירים UPay',
        backgroundColor: '#F3EFFA',
        textColor: '#100836',
        paddingTopPx: 48,
        paddingBottomPx: 48,
        maxWidth: 'boxed',
        columns: 2,
        gapPx: 20,
        borderRadiusPx: 0,
        elements: [
          {
            id: 'tpl-pr-mem',
            type: 'inner_section',
            columns: 1,
            backgroundColor: '#100836',
            borderColor: '#E27056',
            borderRadiusPx: 2,
            paddingPx: 24,
            gapPx: 12,
            children: [
              {
                id: 'tpl-pr-mh',
                type: 'heading',
                text: 'מחיר מיוחד לחברי מועדון WeTrail',
                tag: 'h3',
                align: 'right',
                color: '#FFFFFF',
                fontSizePx: 22,
                animation: 'slide_up',
              },
              {
                id: 'tpl-pr-mp',
                type: 'text',
                content: '₪350 · כולל ליווי מאמנים וגישה מלאה באפליקציית WeTrailApp.',
                align: 'right',
                color: '#E3DFF5',
                fontSizePx: 16,
              },
              {
                id: 'tpl-pr-mb',
                type: 'button',
                label: 'לתשלום מחיר מנוי ב-UPay',
                url: 'https://app.upay.co.il/',
                align: 'right',
                bgColor: '#E27056',
                textColor: '#FFFFFF',
                radiusPx: 4,
                openInNewTab: true,
              },
            ],
          },
          {
            id: 'tpl-pr-reg',
            type: 'inner_section',
            columns: 1,
            backgroundColor: '#FFFFFF',
            borderColor: '#D6CEE8',
            borderRadiusPx: 2,
            paddingPx: 24,
            gapPx: 12,
            children: [
              {
                id: 'tpl-pr-rh',
                type: 'heading',
                text: 'מחיר רגיל לאורחים',
                tag: 'h3',
                align: 'right',
                color: '#100836',
                fontSizePx: 22,
                animation: 'slide_up',
              },
              {
                id: 'tpl-pr-rp',
                type: 'text',
                content: '₪450 · כולל 5 אירועי שישיטרייל במתנה להכרות עם המועדון!',
                align: 'right',
                color: '#4B476A',
                fontSizePx: 16,
              },
              {
                id: 'tpl-pr-rb',
                type: 'button',
                label: 'לתשלום מחיר רגיל ב-UPay',
                url: 'https://app.upay.co.il/',
                align: 'right',
                bgColor: '#100836',
                textColor: '#FFFFFF',
                radiusPx: 4,
                openInNewTab: true,
              },
            ],
          },
        ],
      },
    ],
  },
];
