import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  BookmarkPlus,
  Columns,
  Copy,
  Eye,
  FilePlus2,
  Files,
  FormInput,
  Heading,
  Image as ImageIcon,
  LayoutTemplate,
  Minus,
  MousePointerClick,
  Plus,
  Save,
  Search,
  Square,
  Trash2,
  Type,
  Video,
} from 'lucide-react';
import rawIndex from '../data/siteIndex.json';
import type {
  BuilderElement,
  BuilderElementType,
  BuilderInnerSectionElement,
  BuilderPage,
  BuilderSection,
  BuilderTemplate,
  CustomFormField,
  CustomFormFieldType,
  TextAlign,
} from '../types/builder';
import type { HeadingAnimationType, ItemAccessLevel, SiteDesignConfig, SiteDetailItem, SiteIndexItem } from '../types/site';
import {
  cloneSectionsWithFreshIds,
  createDefaultElement,
  createEmptySection,
  uid,
} from '../data/builderTemplates';
import { convertSiteDetailToBuilderPage } from '../utils/convertItemToBuilder';
import { BuilderRenderer } from './BuilderRenderer';
import { supabase } from '../services/supabase';

const siteIndex = rawIndex as SiteIndexItem[];

interface Props {
  draft: SiteDesignConfig;
  setDraft: React.Dispatch<React.SetStateAction<SiteDesignConfig>>;
  onSaveAll: () => Promise<void>;
  saving: boolean;
  showToast: (msg: string) => void;
  externalSelectedPageId?: string | null;
  onClearExternalPageId?: () => void;
}

const HEBREW_FONT_OPTIONS = [
  { value: '', label: 'Heebo (ברירת מחדל)' },
  { value: 'Assistant', label: 'Assistant (אלגנטי)' },
  { value: 'Rubik', label: 'Rubik (ספורטיבי)' },
  { value: 'Secular One', label: 'Secular One (כותרת עוצמתית)' },
  { value: 'Frank Ruhl Libre', label: 'Frank Ruhl Libre (קלאסי)' },
  { value: 'Varela Round', label: 'Varela Round (רך ועגול)' },
];

const FONT_WEIGHT_OPTIONS: { value: 400 | 500 | 700 | 800 | 900; label: string }[] = [
  { value: 400, label: 'רגיל (400)' },
  { value: 500, label: 'בינוני (500)' },
  { value: 700, label: 'מודגש · Bold (700)' },
  { value: 800, label: 'מודגש חזק (800)' },
  { value: 900, label: 'עבה מאוד (900)' },
];

const ELEMENT_PALETTE: { type: BuilderElementType; label: string; icon: React.FC<{ size?: number }> }[] = [
  { type: 'heading', label: 'כותרת', icon: Heading },
  { type: 'text', label: 'טקסט', icon: Type },
  { type: 'image', label: 'תמונה', icon: ImageIcon },
  { type: 'video', label: 'וידאו', icon: Video },
  { type: 'form', label: 'טופס רישום', icon: FormInput },
  { type: 'button', label: 'כפתור / UPay', icon: MousePointerClick },
  { type: 'box', label: 'קוביית עיצוב / הדגשה', icon: Square },
  { type: 'spacer', label: 'קו הפרדה / רווח', icon: Minus },
  { type: 'inner_section', label: 'אזור פנימי', icon: Columns },
];

function compressUploadedImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 1280;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(String(reader.result));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => resolve(String(reader.result));
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export const PageBuilderPanel: React.FC<Props> = ({
  draft,
  setDraft,
  onSaveAll,
  saving,
  showToast,
  externalSelectedPageId,
  onClearExternalPageId,
}) => {
  const pages = draft.builderPages || [];
  const [activePageId, setActivePageId] = useState<string>(pages[0]?.id || 'bp-home');
  const [showTemplatesDrawer, setShowTemplatesDrawer] = useState(false);
  const [showExistingPicker, setShowExistingPicker] = useState(false);
  const [existingSearch, setExistingSearch] = useState('');
  const [existingType, setExistingType] = useState<'all' | 'post' | 'page' | 'mec-events' | 'e-landing-page'>('all');
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [showLivePreview, setShowLivePreview] = useState(true);
  const [expandedElId, setExpandedElId] = useState<string | null>(null);
  const [newPageTitle, setNewPageTitle] = useState('');
  const [newPageSlug, setNewPageSlug] = useState('');
  const [showNewPageForm, setShowNewPageForm] = useState(false);
  const [showAppSyncForm, setShowAppSyncForm] = useState(false);
  const [syncDate, setSyncDate] = useState('');
  const [syncPriceReg, setSyncPriceReg] = useState('');
  const [syncPriceMem, setSyncPriceMem] = useState('');
  const [syncGifts, setSyncGifts] = useState('5');
  const [syncFeatured, setSyncFeatured] = useState(true);
  const [syncBusy, setSyncBusy] = useState(false);

  // Inline word-link helper state for Text blocks
  const textAreaRefs = useRef<Record<string, HTMLTextAreaElement | null>>({});
  const [linkHelperElId, setLinkHelperElId] = useState<string | null>(null);
  const [linkWord, setLinkWord] = useState('');
  const [linkHref, setLinkHref] = useState('');
  const [linkSelectionRange, setLinkSelectionRange] = useState<{ start: number; end: number } | null>(null);

  React.useEffect(() => {
    if (externalSelectedPageId) {
      setActivePageId(externalSelectedPageId);
      const target = pages.find((p) => p.id === externalSelectedPageId);
      const firstEl = target?.sections?.[0]?.elements?.[0];
      if (firstEl) setExpandedElId(firstEl.id);
      onClearExternalPageId?.();
    }
  }, [externalSelectedPageId, onClearExternalPageId, pages]);

  const activePage = pages.find((p) => p.id === activePageId) || pages[0];

  const handleDuplicateFromExisting = async (
    item: SiteIndexItem,
    mode: 'duplicate' | 'edit_existing'
  ) => {
    setDuplicatingId(item.id);
    try {
      const res = await fetch(`/content/${item.contentFile}`);
      const detail = (await res.json()) as SiteDetailItem;
      const newPage = convertSiteDetailToBuilderPage(detail, mode);

      setDraft((prev) => {
        // If editing an existing URL that's already in builderPages, switch to it instead of duplicating
        const existingMatch =
          mode === 'edit_existing'
            ? prev.builderPages.find((p) => p.slug === newPage.slug)
            : undefined;
        if (existingMatch) {
          setActivePageId(existingMatch.id);
          return prev;
        }
        setActivePageId(newPage.id);
        return { ...prev, builderPages: [...prev.builderPages, newPage] };
      });
      setShowExistingPicker(false);
      showToast(
        mode === 'duplicate'
          ? `שוכפל "${item.title}" לעריכה! שני כותרת/URL ולחצי שמירה ופרסום.`
          : `נפתח "${item.title}" לעריכה ישירה בכתובת המקורית שלו!`
      );
    } catch {
      showToast('שגיאה בטעינת תוכן העמוד לשכפול');
    } finally {
      setDuplicatingId(null);
    }
  };

  const filteredExisting = React.useMemo(() => {
    const q = existingSearch.trim().toLowerCase();
    return siteIndex
      .filter((i) => (existingType === 'all' ? true : i.postType === existingType))
      .filter((i) => {
        if (!q) return true;
        return (
          i.title.toLowerCase().includes(q) ||
          i.slug.toLowerCase().includes(q) ||
          i.summary.toLowerCase().includes(q)
        );
      })
      .slice(0, 60);
  }, [existingSearch, existingType]);

  const updateActivePage = (updater: (page: BuilderPage) => BuilderPage) => {
    if (!activePage) return;
    setDraft((prev) => ({
      ...prev,
      builderPages: prev.builderPages.map((p) =>
        p.id === activePage.id ? { ...updater(p), updatedAt: new Date().toISOString() } : p
      ),
    }));
  };

  const handleCreateNewPage = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newPageTitle.trim();
    if (!title) return;
    const rawSlug = (newPageSlug.trim() || title)
      .toLowerCase()
      .replace(/^\/+|\/+$/g, '')
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9\u0590-\u05ff_-]/gi, '');
    if (!rawSlug || rawSlug === '__home__' || rawSlug === 'studio') {
      showToast('נא לבחור כתובת URL תקינה לעמוד');
      return;
    }
    const created: BuilderPage = {
      id: uid('bp'),
      title,
      slug: rawSlug,
      status: 'publish',
      accessLevel: 'public',
      categories: ['פתוח לכולם'],
      sections: [createEmptySection('אזור פתיחה')],
      updatedAt: new Date().toISOString(),
    };
    setDraft((prev) => ({ ...prev, builderPages: [...prev.builderPages, created] }));
    setActivePageId(created.id);
    setNewPageTitle('');
    setNewPageSlug('');
    setShowNewPageForm(false);
    showToast(`נוצר עמוד חדש: /${rawSlug}/ — אל תשכחי ללחוץ שמירה!`);
  };

  const handleDeleteActivePage = () => {
    if (!activePage || activePage.slug === '__home__') return;
    setDraft((prev) => ({
      ...prev,
      builderPages: prev.builderPages.filter((p) => p.id !== activePage.id),
    }));
    setActivePageId('bp-home');
    showToast('העמוד נמחק (לחצי שמירה לעדכון קבוע)');
  };

  const handleSaveAsTemplate = (scope: 'section' | 'page', sections: BuilderSection[], defaultName: string) => {
    const name = window.prompt(
      scope === 'page' ? 'שם התבנית לשמירת העמוד לשימוש חוזר:' : 'שם התבנית לשמירת האזור לשימוש חוזר:',
      defaultName
    );
    if (!name || !name.trim()) return;
    const tpl: BuilderTemplate = {
      id: uid('tpl'),
      name: name.trim(),
      scope,
      description: scope === 'page' ? `תבנית עמוד (${sections.length} אזורים)` : 'תבנית אזור מעוצב',
      sections: cloneSectionsWithFreshIds(sections),
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setDraft((prev) => ({ ...prev, savedTemplates: [tpl, ...(prev.savedTemplates || [])] }));
    showToast(`התבנית "${tpl.name}" נשמרה לשימוש חוזר!`);
  };

  const handleImportTemplate = (tpl: BuilderTemplate, mode: 'append' | 'replace') => {
    const cloned = cloneSectionsWithFreshIds(tpl.sections);
    updateActivePage((p) => ({
      ...p,
      sections: mode === 'replace' ? cloned : [...p.sections, ...cloned],
    }));
    setShowTemplatesDrawer(false);
    showToast(`יובאה התבנית "${tpl.name}"!`);
  };

  const updateSection = (secId: string, patch: Partial<BuilderSection>) => {
    updateActivePage((p) => ({
      ...p,
      sections: p.sections.map((s) => (s.id === secId ? { ...s, ...patch } : s)),
    }));
  };

  const moveSection = (index: number, dir: -1 | 1) => {
    updateActivePage((p) => {
      const next = [...p.sections];
      const target = index + dir;
      if (target < 0 || target >= next.length) return p;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...p, sections: next };
    });
  };

  const updateElementInSection = (
    secId: string,
    elId: string,
    updater: (el: BuilderElement) => BuilderElement
  ) => {
    updateActivePage((p) => ({
      ...p,
      sections: p.sections.map((s) =>
        s.id === secId ? { ...s, elements: s.elements.map((e) => (e.id === elId ? updater(e) : e)) } : s
      ),
    }));
  };

  const deleteElementInSection = (secId: string, elId: string) => {
    updateActivePage((p) => ({
      ...p,
      sections: p.sections.map((s) =>
        s.id === secId ? { ...s, elements: s.elements.filter((e) => e.id !== elId) } : s
      ),
    }));
  };

  const moveElementInSection = (secId: string, idx: number, dir: -1 | 1) => {
    updateActivePage((p) => ({
      ...p,
      sections: p.sections.map((s) => {
        if (s.id !== secId) return s;
        const arr = [...s.elements];
        const target = idx + dir;
        if (target < 0 || target >= arr.length) return s;
        [arr[idx], arr[target]] = [arr[target], arr[idx]];
        return { ...s, elements: arr };
      }),
    }));
  };

  const renderElementEditor = (
    el: BuilderElement,
    onChange: (next: BuilderElement) => void,
    isChild = false
  ) => {
    switch (el.type) {
      case 'heading':
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <input
              className="wts-input"
              placeholder="טקסט הכותרת"
              value={el.text}
              onChange={(e) => onChange({ ...el, text: e.target.value })}
            />
            <div className="wts-grid-4">
              <select
                className="wts-input"
                value={el.tag}
                onChange={(e) => onChange({ ...el, tag: e.target.value as 'h1' | 'h2' | 'h3' })}
              >
                <option value="h1">כותרת ראשית (H1)</option>
                <option value="h2">כותרת משנית (H2)</option>
                <option value="h3">כותרת קטנה (H3)</option>
              </select>
              <select
                className="wts-input"
                title="בחירת פונט (גופן)"
                value={el.fontFamily || ''}
                onChange={(e) => onChange({ ...el, fontFamily: e.target.value })}
              >
                {HEBREW_FONT_OPTIONS.map((f) => (
                  <option key={f.value || 'def'} value={f.value}>
                    פונט: {f.label}
                  </option>
                ))}
              </select>
              <select
                className="wts-input"
                title="עובי / הדגש כתב"
                value={el.fontWeight ?? 900}
                onChange={(e) =>
                  onChange({
                    ...el,
                    fontWeight: Number(e.target.value) as 400 | 500 | 700 | 800 | 900,
                  })
                }
              >
                {FONT_WEIGHT_OPTIONS.map((w) => (
                  <option key={w.value} value={w.value}>
                    הדגש: {w.label}
                  </option>
                ))}
              </select>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <input
                  type="number"
                  min={16}
                  max={84}
                  className="wts-input"
                  value={el.fontSizePx}
                  onChange={(e) => onChange({ ...el, fontSizePx: Number(e.target.value) || 28 })}
                  title="גודל פונט"
                />
                <input
                  type="color"
                  value={el.color}
                  onChange={(e) => onChange({ ...el, color: e.target.value })}
                  style={{ width: 42, height: 38, border: 0 }}
                  title="צבע כותרת"
                />
              </div>
            </div>
            <div className="wts-grid-4" style={{ alignItems: 'center' }}>
              <select
                className="wts-input"
                value={el.align}
                onChange={(e) => onChange({ ...el, align: e.target.value as TextAlign })}
              >
                <option value="right">יישור לימין</option>
                <option value="center">יישור למרכז</option>
                <option value="left">יישור לשמאל</option>
              </select>
              <select
                className="wts-input"
                value={el.animation}
                onChange={(e) =>
                  onChange({ ...el, animation: e.target.value as 'default' | HeadingAnimationType })
                }
              >
                <option value="default">גלישה (ברירת מחדל)</option>
                <option value="slide_up">גלישה מלמטה</option>
                <option value="slide_right">גלישה מהצד</option>
                <option value="fade">הופעה רכה</option>
                <option value="none">ללא גלישה</option>
              </select>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className={`wts-pill ${el.italic ? 'active' : ''}`}
                  style={{ fontStyle: 'italic', padding: '5px 10px' }}
                  onClick={() => onChange({ ...el, italic: !el.italic })}
                >
                  I נטוי
                </button>
                <button
                  type="button"
                  className={`wts-pill ${el.underline ? 'active' : ''}`}
                  style={{ textDecoration: 'underline', padding: '5px 10px' }}
                  onClick={() => onChange({ ...el, underline: !el.underline })}
                >
                  U קו תחתון
                </button>
              </div>
              <input
                className="wts-input"
                dir="ltr"
                placeholder="קישור על הכותרת (אופציונלי)"
                value={el.linkUrl || ''}
                onChange={(e) => onChange({ ...el, linkUrl: e.target.value })}
              />
            </div>
          </div>
        );

      case 'text': {
        const wrapSelection = (before: string, after: string, fallbackWord: string) => {
          const ta = textAreaRefs.current[el.id];
          const start = ta ? ta.selectionStart : el.content.length;
          const end = ta ? ta.selectionEnd : el.content.length;
          const selected = el.content.slice(start, end) || fallbackWord;
          const nextText =
            el.content.slice(0, start) + before + selected + after + el.content.slice(end);
          onChange({ ...el, content: nextText });
        };

        const openWordLinkHelper = () => {
          const ta = textAreaRefs.current[el.id];
          const start = ta ? ta.selectionStart : el.content.length;
          const end = ta ? ta.selectionEnd : el.content.length;
          const selected = el.content.slice(start, end).trim();
          setLinkSelectionRange({ start, end });
          setLinkWord(selected);
          setLinkHref('');
          setLinkHelperElId(el.id);
        };

        const applyWordLink = () => {
          const w = linkWord.trim();
          const u = linkHref.trim();
          if (!w || !u) return;
          const range = linkSelectionRange || { start: el.content.length, end: el.content.length };
          const snippet = `[${w}](${u})`;
          const nextText =
            el.content.slice(0, range.start) + snippet + el.content.slice(range.end);
          onChange({ ...el, content: nextText });
          setLinkHelperElId(null);
          setLinkWord('');
          setLinkHref('');
        };

        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {/* Rich Formatting Toolbar: Bold word, Underline word, Link on word */}
            <div
              style={{
                display: 'flex',
                gap: 6,
                flexWrap: 'wrap',
                alignItems: 'center',
                padding: '6px 8px',
                background: '#f5f2fb',
                border: '1px solid var(--wts-border)',
              }}
            >
              <span style={{ fontSize: 12, fontWeight: 700, color: '#4b476a' }}>
                סמני מילה בטקסט ולחצי:
              </span>
              <button
                type="button"
                className="wts-pill"
                style={{ fontWeight: 900, padding: '3px 10px', fontSize: 12.5 }}
                onClick={() => wrapSelection('**', '**', 'מילה מודגשת')}
                title="הדגשת מילה נבחרת (Bold)"
              >
                B הדגש מילה
              </button>
              <button
                type="button"
                className="wts-pill"
                style={{ textDecoration: 'underline', padding: '3px 10px', fontSize: 12.5 }}
                onClick={() => wrapSelection('__', '__', 'טקסט עם קו תחתון')}
                title="קו תחתון על מילה נבחרת"
              >
                U קו תחתון
              </button>
              <button
                type="button"
                className="wts-pill"
                style={{ padding: '3px 10px', fontSize: 12.5, color: '#e27056', borderColor: '#e27056' }}
                onClick={openWordLinkHelper}
                title="הוספת קישור לחיץ על מילה"
              >
                🔗 הוספת קישור על מילה
              </button>
            </div>

            {linkHelperElId === el.id ? (
              <div
                style={{
                  display: 'flex',
                  gap: 6,
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  padding: 10,
                  background: '#fdf1ed',
                  border: '1.5px solid #e27056',
                }}
              >
                <input
                  className="wts-input"
                  style={{ flex: '1 1 150px' }}
                  placeholder="המילה שתופיע כקישור (למשל: לחצו כאן)"
                  value={linkWord}
                  onChange={(e) => setLinkWord(e.target.value)}
                />
                <input
                  className="wts-input"
                  dir="ltr"
                  style={{ flex: '1 1 200px' }}
                  placeholder="כתובת הקישור (למשל https://... או /about/)"
                  value={linkHref}
                  onChange={(e) => setLinkHref(e.target.value)}
                />
                <button type="button" className="wts-btn" style={{ padding: '7px 12px', fontSize: 12.5 }} onClick={applyWordLink}>
                  הוסף קישור
                </button>
                <button type="button" className="wts-pill" onClick={() => setLinkHelperElId(null)}>
                  ביטול
                </button>
              </div>
            ) : null}

            <textarea
              ref={(node) => {
                textAreaRefs.current[el.id] = node;
              }}
              className="wts-input"
              rows={4}
              value={el.content}
              onChange={(e) => onChange({ ...el, content: e.target.value })}
            />
            <div className="wts-grid-4">
              <select
                className="wts-input"
                title="בחירת פונט (גופן)"
                value={el.fontFamily || ''}
                onChange={(e) => onChange({ ...el, fontFamily: e.target.value })}
              >
                {HEBREW_FONT_OPTIONS.map((f) => (
                  <option key={f.value || 'def'} value={f.value}>
                    פונט: {f.label}
                  </option>
                ))}
              </select>
              <select
                className="wts-input"
                title="עובי / הדגש כתב"
                value={el.fontWeight ?? 400}
                onChange={(e) =>
                  onChange({
                    ...el,
                    fontWeight: Number(e.target.value) as 400 | 500 | 700 | 800 | 900,
                  })
                }
              >
                {FONT_WEIGHT_OPTIONS.map((w) => (
                  <option key={w.value} value={w.value}>
                    הדגש: {w.label}
                  </option>
                ))}
              </select>
              <select
                className="wts-input"
                value={el.align}
                onChange={(e) => onChange({ ...el, align: e.target.value as TextAlign })}
              >
                <option value="right">יישור לימין</option>
                <option value="center">יישור למרכז</option>
                <option value="left">יישור לשמאל</option>
              </select>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <input
                  type="number"
                  min={12}
                  max={36}
                  className="wts-input"
                  value={el.fontSizePx}
                  onChange={(e) => onChange({ ...el, fontSizePx: Number(e.target.value) || 16 })}
                  title="גודל פונט"
                />
                <input
                  type="color"
                  value={el.color}
                  onChange={(e) => onChange({ ...el, color: e.target.value })}
                  style={{ width: 42, height: 38, border: 0 }}
                  title="צבע טקסט"
                />
              </div>
            </div>
          </div>
        );
      }

      case 'image':
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <input
                className="wts-input"
                dir="ltr"
                style={{ flex: '1 1 220px' }}
                placeholder="קישור לתמונה (https://...) או העלי קובץ מהמכשיר"
                value={el.url}
                onChange={(e) => onChange({ ...el, url: e.target.value })}
              />
              <label className="wts-btn wts-btn--dark-outline" style={{ padding: '8px 14px', fontSize: 13 }}>
                העלאת תמונה
                <input
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const dataUrl = await compressUploadedImage(f);
                    onChange({ ...el, url: dataUrl });
                    showToast('התמונה נטענה בהצלחה!');
                  }}
                />
              </label>
            </div>
            {/* Aspect Ratio + Fit + Focus (Prevents Distortion & Head Cropping!) */}
            <div className="wts-grid-3">
              <div>
                <label className="wts-label" style={{ marginTop: 0 }}>פרופורציית התיבה</label>
                <select
                  className="wts-input"
                  value={el.aspectRatio || 'auto'}
                  onChange={(e) =>
                    onChange({
                      ...el,
                      aspectRatio: e.target.value as 'auto' | '16/9' | '4/3' | '1/1' | '3/4',
                    })
                  }
                >
                  <option value="auto">טבעי (לפי התמונה המקורית — בלי עיוות)</option>
                  <option value="16/9">רחב (16:9)</option>
                  <option value="4/3">קלאסי (4:3)</option>
                  <option value="1/1">ריבוע (1:1)</option>
                  <option value="3/4">אנכי / פורטרט (3:4)</option>
                </select>
              </div>
              <div>
                <label className="wts-label" style={{ marginTop: 0 }}>התאמת התמונה לתיבה</label>
                <select
                  className="wts-input"
                  value={el.objectFit || ((el.aspectRatio || 'auto') === 'auto' ? 'contain' : 'cover')}
                  onChange={(e) =>
                    onChange({ ...el, objectFit: e.target.value as 'contain' | 'cover' })
                  }
                >
                  <option value="contain">הצג את כל התמונה בשלמותה (בלי חיתוך)</option>
                  <option value="cover">מלא את כל התיבה (חיתוך נקי)</option>
                </select>
              </div>
              <div>
                <label className="wts-label" style={{ marginTop: 0 }}>מוקד התמונה (בחיתוך)</label>
                <select
                  className="wts-input"
                  value={el.objectPosition || 'center'}
                  onChange={(e) =>
                    onChange({ ...el, objectPosition: e.target.value as 'center' | 'top' | 'bottom' })
                  }
                >
                  <option value="center">מרכז</option>
                  <option value="top">למעלה (מעולה לפורטרטים — לא חותך ראשים)</option>
                  <option value="bottom">למטה</option>
                </select>
              </div>
            </div>

            <div className="wts-grid-4">
              <div>
                <label className="wts-label" style={{ marginTop: 0 }}>רוחב תיבה: {el.widthPct}%</label>
                <input
                  type="range"
                  min={20}
                  max={100}
                  value={el.widthPct}
                  onChange={(e) => onChange({ ...el, widthPct: Number(e.target.value) })}
                  style={{ width: '100%' }}
                />
              </div>
              <div>
                <label className="wts-label" style={{ marginTop: 0 }}>גובה מקסימלי: {el.maxHeightPx}px</label>
                <input
                  type="range"
                  min={120}
                  max={760}
                  step={20}
                  value={el.maxHeightPx}
                  onChange={(e) => onChange({ ...el, maxHeightPx: Number(e.target.value) })}
                  style={{ width: '100%' }}
                />
              </div>
              <div>
                <label className="wts-label" style={{ marginTop: 0 }}>עיגול פינות: {el.borderRadiusPx}px</label>
                <input
                  type="range"
                  min={0}
                  max={32}
                  value={el.borderRadiusPx}
                  onChange={(e) => onChange({ ...el, borderRadiusPx: Number(e.target.value) })}
                  style={{ width: '100%' }}
                />
              </div>
              <div>
                <label className="wts-label" style={{ marginTop: 0 }}>יישור</label>
                <select
                  className="wts-input"
                  value={el.align}
                  onChange={(e) => onChange({ ...el, align: e.target.value as TextAlign })}
                >
                  <option value="right">ימין</option>
                  <option value="center">מרכז</option>
                  <option value="left">שמאל</option>
                </select>
              </div>
            </div>

            {/* Frame & Box Design Controls (Border, Frame Color, Padding, Shadow) */}
            <div className="wts-grid-4" style={{ alignItems: 'center' }}>
              <div>
                <label className="wts-label" style={{ marginTop: 0 }}>
                  עובי מסגרת: {el.borderWidthPx ?? 0}px
                </label>
                <input
                  type="range"
                  min={0}
                  max={10}
                  value={el.borderWidthPx ?? 0}
                  onChange={(e) => onChange({ ...el, borderWidthPx: Number(e.target.value) })}
                  style={{ width: '100%' }}
                />
              </div>
              <div>
                <label className="wts-label" style={{ marginTop: 0 }}>צבע מסגרת</label>
                <input
                  type="color"
                  value={el.borderColor || '#E27056'}
                  onChange={(e) => onChange({ ...el, borderColor: e.target.value })}
                  style={{ width: '100%', height: 36, border: 0, cursor: 'pointer' }}
                />
              </div>
              <div>
                <label className="wts-label" style={{ marginTop: 0 }}>
                  ריווח פנימי למסגרת: {el.framePaddingPx ?? 0}px
                </label>
                <input
                  type="range"
                  min={0}
                  max={28}
                  step={2}
                  value={el.framePaddingPx ?? 0}
                  onChange={(e) => onChange({ ...el, framePaddingPx: Number(e.target.value) })}
                  style={{ width: '100%' }}
                />
              </div>
              <div>
                <label className="wts-label" style={{ marginTop: 0 }}>צבע רקע מסגרת</label>
                <input
                  type="color"
                  value={el.frameBg || '#FFFFFF'}
                  onChange={(e) => onChange({ ...el, frameBg: e.target.value })}
                  style={{ width: '100%', height: 36, border: 0, cursor: 'pointer' }}
                />
              </div>
            </div>

            <div className="wts-grid-3" style={{ alignItems: 'center' }}>
              <input
                className="wts-input"
                placeholder="כיתוב מתחת לתמונה (אופציונלי)"
                value={el.caption || ''}
                onChange={(e) => onChange({ ...el, caption: e.target.value })}
              />
              <input
                className="wts-input"
                dir="ltr"
                placeholder="קישור בלחיצה על התמונה (אופציונלי)"
                value={el.linkUrl || ''}
                onChange={(e) => onChange({ ...el, linkUrl: e.target.value })}
              />
              <label style={{ fontSize: 13.5, fontWeight: 700 }}>
                <input
                  type="checkbox"
                  checked={Boolean(el.shadow)}
                  onChange={(e) => onChange({ ...el, shadow: e.target.checked })}
                />{' '}
                הוסף צל לתיבת התמונה
              </label>
            </div>
          </div>
        );

      case 'video':
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <input
              className="wts-input"
              dir="ltr"
              placeholder="קישור YouTube או Vimeo (למשל https://youtu.be/...)"
              value={el.url}
              onChange={(e) => onChange({ ...el, url: e.target.value })}
            />
            <div className="wts-grid-2">
              <select
                className="wts-input"
                value={el.aspectRatio}
                onChange={(e) =>
                  onChange({ ...el, aspectRatio: e.target.value as '16:9' | '4:3' | '9:16' })
                }
              >
                <option value="16:9">מסך רחב (16:9)</option>
                <option value="4:3">קלאסי (4:3)</option>
                <option value="9:16">אנכי לרילס / מובייל (9:16)</option>
              </select>
              <div>
                <label className="wts-label" style={{ marginTop: 0 }}>
                  עיגול פינות: {el.borderRadiusPx}px
                </label>
                <input
                  type="range"
                  min={0}
                  max={24}
                  value={el.borderRadiusPx}
                  onChange={(e) => onChange({ ...el, borderRadiusPx: Number(e.target.value) })}
                  style={{ width: '100%' }}
                />
              </div>
            </div>
          </div>
        );

      case 'form': {
        const customFields = el.customFields || [];
        const updateCustomFields = (nextFields: CustomFormField[]) =>
          onChange({ ...el, customFields: nextFields });

        const addCustomField = () => {
          updateCustomFields([
            ...customFields,
            {
              id: uid('cf'),
              label: 'שדה חדש',
              type: 'text',
              required: false,
              placeholder: '',
              options: ['אפשרות 1', 'אפשרות 2'],
            },
          ]);
        };

        const patchCustomField = (idx: number, patch: Partial<CustomFormField>) => {
          updateCustomFields(
            customFields.map((f, i) => (i === idx ? { ...f, ...patch } : f))
          );
        };

        const moveCustomField = (idx: number, dir: -1 | 1) => {
          const target = idx + dir;
          if (target < 0 || target >= customFields.length) return;
          const copy = [...customFields];
          const [moved] = copy.splice(idx, 1);
          copy.splice(target, 0, moved);
          updateCustomFields(copy);
        };

        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="wts-grid-3">
              <div>
                <label className="wts-label">שם האירוע (ייפתח גיליון בשם זה ב-Google Sheets!)</label>
                <input
                  className="wts-input"
                  value={el.eventName}
                  onChange={(e) => onChange({ ...el, eventName: e.target.value })}
                />
              </div>
              <div>
                <label className="wts-label">כותרת מעל הטופס</label>
                <input
                  className="wts-input"
                  value={el.heading}
                  onChange={(e) => onChange({ ...el, heading: e.target.value })}
                />
              </div>
              <div>
                <label className="wts-label">טקסט כפתור השליחה</label>
                <input
                  className="wts-input"
                  value={el.buttonText}
                  onChange={(e) => onChange({ ...el, buttonText: e.target.value })}
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: 13.5 }}>
              <span style={{ fontWeight: 800, color: '#100836' }}>שדות קבועים בטופס:</span>
              <label>
                <input
                  type="checkbox"
                  checked={el.showNationalId}
                  onChange={(e) => onChange({ ...el, showNationalId: e.target.checked })}
                />{' '}
                תעודת זהות
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={el.showCity}
                  onChange={(e) => onChange({ ...el, showCity: e.target.checked })}
                />{' '}
                עיר
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={el.showShirtSize}
                  onChange={(e) => onChange({ ...el, showShirtSize: e.target.checked })}
                />{' '}
                מידת חולצה
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={el.showNotes}
                  onChange={(e) => onChange({ ...el, showNotes: e.target.checked })}
                />{' '}
                הערות
              </label>
            </div>

            {/* DYNAMIC CUSTOM FORM FIELDS BUILDER */}
            <div
              style={{
                borderTop: '1px solid var(--wts-border)',
                paddingTop: 10,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <strong style={{ fontSize: 13.5, color: '#100836' }}>
                  שדות נוספים מותאמים אישית ({customFields.length}) — כל שדה הופך אוטומטית לעמודה ב-Google Sheets!
                </strong>
                <button
                  type="button"
                  className="wts-btn"
                  style={{ padding: '6px 12px', fontSize: 12.5 }}
                  onClick={addCustomField}
                >
                  <Plus size={14} /> הוספת שדה חדש לטופס
                </button>
              </div>

              {customFields.map((cf, cfIdx) => (
                <div
                  key={cf.id}
                  style={{
                    background: '#fff',
                    border: '1px solid var(--wts-border)',
                    padding: 10,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                    <input
                      className="wts-input"
                      style={{ flex: '1 1 180px' }}
                      placeholder="שם השדה (למשל: קבוצת מרחק / העדפת לינה)"
                      value={cf.label}
                      onChange={(e) => patchCustomField(cfIdx, { label: e.target.value })}
                    />
                    <select
                      className="wts-input"
                      style={{ width: 'auto', minWidth: 170 }}
                      value={cf.type}
                      onChange={(e) =>
                        patchCustomField(cfIdx, {
                          type: e.target.value as CustomFormFieldType,
                        })
                      }
                    >
                      <option value="text">טקסט קצר (Text)</option>
                      <option value="textarea">טקסט ארוך / פסקה (Textarea)</option>
                      <option value="number">מספר (Number)</option>
                      <option value="tel">טלפון (Tel)</option>
                      <option value="email">אימייל (Email)</option>
                      <option value="date">תאריך (Date)</option>
                      <option value="select">רשימה נפתחת (Select)</option>
                      <option value="radio">בחירה אחת (Radio)</option>
                      <option value="checkbox">תיבת סימון / אישור (Checkbox)</option>
                    </select>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 13, fontWeight: 700 }}>
                      <input
                        type="checkbox"
                        checked={cf.required}
                        onChange={(e) => patchCustomField(cfIdx, { required: e.target.checked })}
                      />
                      חובה
                    </label>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button
                        type="button"
                        className="wts-pill"
                        style={{ padding: '4px 7px' }}
                        title="הזז למעלה"
                        onClick={() => moveCustomField(cfIdx, -1)}
                      >
                        <ArrowUp size={12} />
                      </button>
                      <button
                        type="button"
                        className="wts-pill"
                        style={{ padding: '4px 7px' }}
                        title="הזז למטה"
                        onClick={() => moveCustomField(cfIdx, 1)}
                      >
                        <ArrowDown size={12} />
                      </button>
                      <button
                        type="button"
                        className="wts-pill"
                        style={{ padding: '4px 7px', color: '#b42318' }}
                        title="מחיקת שדה"
                        onClick={() =>
                          updateCustomFields(customFields.filter((_, i) => i !== cfIdx))
                        }
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>

                  {cf.type === 'select' || cf.type === 'radio' ? (
                    <input
                      className="wts-input"
                      placeholder="אפשרויות בחירה מופרדות בפסיק (למשל: 10 ק״מ, 18 ק״מ, Fast Trekking)"
                      value={(cf.options || []).join(', ')}
                      onChange={(e) =>
                        patchCustomField(cfIdx, {
                          options: e.target.value
                            .split(',')
                            .map((x) => x.trim())
                            .filter(Boolean),
                        })
                      }
                    />
                  ) : cf.type !== 'checkbox' && cf.type !== 'date' ? (
                    <input
                      className="wts-input"
                      placeholder="טקסט עזר בתוך השדה (Placeholder · אופציונלי)"
                      value={cf.placeholder || ''}
                      onChange={(e) => patchCustomField(cfIdx, { placeholder: e.target.value })}
                    />
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        );
      }

      case 'spacer':
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="wts-grid-3" style={{ alignItems: 'center' }}>
              <label style={{ fontSize: 14, fontWeight: 700 }}>
                <input
                  type="checkbox"
                  checked={el.showDivider}
                  onChange={(e) => onChange({ ...el, showDivider: e.target.checked })}
                />{' '}
                הצג קו ויזואלי
              </label>
              <div>
                <label className="wts-label" style={{ marginTop: 0 }}>
                  גובה הרווח: {el.heightPx}px
                </label>
                <input
                  type="range"
                  min={4}
                  max={160}
                  value={el.heightPx}
                  onChange={(e) => onChange({ ...el, heightPx: Number(e.target.value) })}
                  style={{ width: '100%' }}
                />
              </div>
              <div>
                <label className="wts-label" style={{ marginTop: 0 }}>
                  צבע הקו
                </label>
                <input
                  type="color"
                  value={el.dividerColor}
                  onChange={(e) => onChange({ ...el, dividerColor: e.target.value })}
                  style={{ width: '100%', height: 36, border: 0, cursor: 'pointer' }}
                />
              </div>
            </div>
            {el.showDivider ? (
              <div className="wts-grid-4">
                <div>
                  <label className="wts-label" style={{ marginTop: 0 }}>
                    עובי הקו (הדגשה): {el.dividerThicknessPx ?? 3}px
                  </label>
                  <input
                    type="range"
                    min={1}
                    max={14}
                    value={el.dividerThicknessPx ?? 3}
                    onChange={(e) => onChange({ ...el, dividerThicknessPx: Number(e.target.value) })}
                    style={{ width: '100%' }}
                  />
                </div>
                <div>
                  <label className="wts-label" style={{ marginTop: 0 }}>
                    רוחב הקו: {el.dividerWidthPct ?? 100}%
                  </label>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    step={5}
                    value={el.dividerWidthPct ?? 100}
                    onChange={(e) => onChange({ ...el, dividerWidthPct: Number(e.target.value) })}
                    style={{ width: '100%' }}
                  />
                </div>
                <div>
                  <label className="wts-label" style={{ marginTop: 0 }}>סגנון הקו</label>
                  <select
                    className="wts-input"
                    value={el.dividerStyle ?? 'solid'}
                    onChange={(e) =>
                      onChange({
                        ...el,
                        dividerStyle: e.target.value as 'solid' | 'dashed' | 'dotted',
                      })
                    }
                  >
                    <option value="solid">קו רציף</option>
                    <option value="dashed">קו מקווקו</option>
                    <option value="dotted">קו מנוקד</option>
                  </select>
                </div>
                <div>
                  <label className="wts-label" style={{ marginTop: 0 }}>יישור הקו</label>
                  <select
                    className="wts-input"
                    value={el.align ?? 'right'}
                    onChange={(e) => onChange({ ...el, align: e.target.value as TextAlign })}
                  >
                    <option value="right">ימין</option>
                    <option value="center">מרכז</option>
                    <option value="left">שמאל</option>
                  </select>
                </div>
              </div>
            ) : null}
          </div>
        );

      case 'box':
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <input
              className="wts-input"
              placeholder="כותרת הקובייה (אופציונלי — אפשר להשאיר ריק)"
              value={el.title}
              onChange={(e) => onChange({ ...el, title: e.target.value })}
            />
            <textarea
              className="wts-input"
              rows={3}
              placeholder="תוכן בתוך הקובייה (אופציונלי — תומך גם ב-**מודגש** וב-[קישור](https://...))"
              value={el.content}
              onChange={(e) => onChange({ ...el, content: e.target.value })}
            />
            <div className="wts-grid-4">
              <div>
                <label className="wts-label" style={{ marginTop: 0 }}>
                  צבע רקע ({Math.round((el.bgOpacity ?? 1) * 100)}%)
                </label>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <input
                    type="color"
                    value={el.bgColor}
                    onChange={(e) => onChange({ ...el, bgColor: e.target.value })}
                    style={{ width: 42, height: 36, border: 0, cursor: 'pointer' }}
                  />
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={el.bgOpacity ?? 1}
                    onChange={(e) => onChange({ ...el, bgOpacity: Number(e.target.value) })}
                    style={{ flex: 1 }}
                    title="בהירות / שקיפות צבע הרקע"
                  />
                </div>
              </div>
              <div>
                <label className="wts-label" style={{ marginTop: 0 }}>צבע טקסט</label>
                <input
                  type="color"
                  value={el.textColor}
                  onChange={(e) => onChange({ ...el, textColor: e.target.value })}
                  style={{ width: '100%', height: 36, border: 0, cursor: 'pointer' }}
                />
              </div>
              <div>
                <label className="wts-label" style={{ marginTop: 0 }}>צבע מסגרת</label>
                <input
                  type="color"
                  value={el.borderColor}
                  onChange={(e) => onChange({ ...el, borderColor: e.target.value })}
                  style={{ width: '100%', height: 36, border: 0, cursor: 'pointer' }}
                />
              </div>
              <div>
                <label className="wts-label" style={{ marginTop: 0 }}>צבע פס הדגשה</label>
                <input
                  type="color"
                  value={el.accentColor}
                  onChange={(e) => onChange({ ...el, accentColor: e.target.value })}
                  style={{ width: '100%', height: 36, border: 0, cursor: 'pointer' }}
                />
              </div>
            </div>
            <div className="wts-grid-4">
              <div>
                <label className="wts-label" style={{ marginTop: 0 }}>פס הדגשה</label>
                <select
                  className="wts-input"
                  value={el.accentSide}
                  onChange={(e) =>
                    onChange({ ...el, accentSide: e.target.value as 'right' | 'top' | 'none' })
                  }
                >
                  <option value="right">פס הדגשה מימין</option>
                  <option value="top">פס הדגשה למעלה</option>
                  <option value="none">ללא פס הדגשה</option>
                </select>
              </div>
              <div>
                <label className="wts-label" style={{ marginTop: 0 }}>
                  עובי מסגרת: {el.borderWidthPx}px
                </label>
                <input
                  type="range"
                  min={0}
                  max={8}
                  value={el.borderWidthPx}
                  onChange={(e) => onChange({ ...el, borderWidthPx: Number(e.target.value) })}
                  style={{ width: '100%' }}
                />
              </div>
              <div>
                <label className="wts-label" style={{ marginTop: 0 }}>
                  עיגול פינות: {el.borderRadiusPx}px
                </label>
                <input
                  type="range"
                  min={0}
                  max={24}
                  value={el.borderRadiusPx}
                  onChange={(e) => onChange({ ...el, borderRadiusPx: Number(e.target.value) })}
                  style={{ width: '100%' }}
                />
              </div>
              <div>
                <label className="wts-label" style={{ marginTop: 0 }}>
                  ריווח פנימי: {el.paddingPx}px
                </label>
                <input
                  type="range"
                  min={8}
                  max={48}
                  step={2}
                  value={el.paddingPx}
                  onChange={(e) => onChange({ ...el, paddingPx: Number(e.target.value) })}
                  style={{ width: '100%' }}
                />
              </div>
            </div>
            <div className="wts-grid-3" style={{ alignItems: 'center' }}>
              <select
                className="wts-input"
                value={el.align}
                onChange={(e) => onChange({ ...el, align: e.target.value as TextAlign })}
              >
                <option value="right">יישור לימין</option>
                <option value="center">יישור למרכז</option>
                <option value="left">יישור לשמאל</option>
              </select>
              <div>
                <label className="wts-label" style={{ marginTop: 0 }}>
                  גובה מינימלי: {el.minHeightPx || 0}px
                </label>
                <input
                  type="range"
                  min={0}
                  max={260}
                  step={10}
                  value={el.minHeightPx || 0}
                  onChange={(e) => onChange({ ...el, minHeightPx: Number(e.target.value) })}
                  style={{ width: '100%' }}
                />
              </div>
              <label style={{ fontSize: 13.5, fontWeight: 700 }}>
                <input
                  type="checkbox"
                  checked={el.shadow}
                  onChange={(e) => onChange({ ...el, shadow: e.target.checked })}
                />{' '}
                הוסף צל להדגשה
              </label>
            </div>
          </div>
        );

      case 'button':
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="wts-grid-2">
              <input
                className="wts-input"
                placeholder="טקסט הכפתור"
                value={el.label}
                onChange={(e) => onChange({ ...el, label: e.target.value })}
              />
              <input
                className="wts-input"
                dir="ltr"
                placeholder="קישור יעד (UPay או /2joinus/)"
                value={el.url}
                onChange={(e) => onChange({ ...el, url: e.target.value })}
              />
            </div>
            <div className="wts-grid-4">
              <select
                className="wts-input"
                value={el.align}
                onChange={(e) => onChange({ ...el, align: e.target.value as TextAlign })}
              >
                <option value="right">יישור לימין</option>
                <option value="center">יישור למרכז</option>
                <option value="left">יישור לשמאל</option>
              </select>
              <div>
                <label className="wts-label" style={{ marginTop: 0 }}>
                  פינות: {el.radiusPx}px
                </label>
                <input
                  type="range"
                  min={0}
                  max={32}
                  value={el.radiusPx}
                  onChange={(e) => onChange({ ...el, radiusPx: Number(e.target.value) })}
                  style={{ width: '100%' }}
                />
              </div>
              <input
                type="color"
                value={el.bgColor}
                onChange={(e) => onChange({ ...el, bgColor: e.target.value })}
                style={{ width: '100%', height: 36, border: 0 }}
                title="צבע רקע"
              />
              <input
                type="color"
                value={el.textColor}
                onChange={(e) => onChange({ ...el, textColor: e.target.value })}
                style={{ width: '100%', height: 36, border: 0 }}
                title="צבע טקסט"
              />
            </div>
          </div>
        );

      case 'inner_section': {
        if (isChild) return null;
        const inner = el as BuilderInnerSectionElement;
        const bgPct = Math.round((inner.backgroundOpacity ?? 1) * 100);
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="wts-grid-4">
              <div>
                <label className="wts-label" style={{ marginTop: 0 }}>עמודות באזור הפנימי</label>
                <select
                  className="wts-input"
                  value={inner.columns}
                  onChange={(e) => {
                    const nextCols = Number(e.target.value) as 1 | 2 | 3;
                    onChange({
                      ...inner,
                      columns: nextCols,
                      columnWidthsPct:
                        nextCols === 2 ? [50, 50] : nextCols === 3 ? [33, 34, 33] : undefined,
                    });
                  }}
                >
                  <option value={1}>עמודה 1</option>
                  <option value={2}>2 עמודות</option>
                  <option value={3}>3 עמודות</option>
                </select>
              </div>
              <div>
                <label className="wts-label" style={{ marginTop: 0 }}>צבע רקע אזור פנימי</label>
                <input
                  type="color"
                  value={inner.backgroundColor}
                  onChange={(e) => onChange({ ...inner, backgroundColor: e.target.value })}
                  style={{ width: '100%', height: 38, border: 0, cursor: 'pointer' }}
                />
              </div>
              <div>
                <label className="wts-label" style={{ marginTop: 0 }}>
                  בהירות / שקיפות רקע: {bgPct}%
                </label>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={inner.backgroundOpacity ?? 1}
                  onChange={(e) =>
                    onChange({ ...inner, backgroundOpacity: Number(e.target.value) })
                  }
                  style={{ width: '100%' }}
                />
              </div>
              <div>
                <label className="wts-label" style={{ marginTop: 0 }}>צבע מסגרת</label>
                <input
                  type="color"
                  value={inner.borderColor}
                  onChange={(e) => onChange({ ...inner, borderColor: e.target.value })}
                  style={{ width: '100%', height: 38, border: 0, cursor: 'pointer' }}
                />
              </div>
            </div>
            <div className="wts-grid-2">
              <div>
                <label className="wts-label" style={{ marginTop: 0 }}>
                  עיגול פינות: {inner.borderRadiusPx}px
                </label>
                <input
                  type="range"
                  min={0}
                  max={24}
                  value={inner.borderRadiusPx}
                  onChange={(e) => onChange({ ...inner, borderRadiusPx: Number(e.target.value) })}
                  style={{ width: '100%' }}
                />
              </div>
              <div>
                <label className="wts-label" style={{ marginTop: 0 }}>
                  ריווח פנימי (Padding): {inner.paddingPx}px
                </label>
                <input
                  type="range"
                  min={0}
                  max={48}
                  step={2}
                  value={inner.paddingPx}
                  onChange={(e) => onChange({ ...inner, paddingPx: Number(e.target.value) })}
                  style={{ width: '100%' }}
                />
              </div>
            </div>

            {/* Inner Section Custom Column Widths */}
            {inner.columns > 1 ? (
              <div
                style={{
                  padding: '8px 10px',
                  background: '#f5f2fb',
                  border: '1px solid var(--wts-border)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                {inner.columns === 2 ? (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: 12.5, color: '#100836' }}>
                        חלוקת רוחב עמודות: עמודה 1 ({inner.columnWidthsPct?.[0] ?? 50}%) · עמודה 2 ({inner.columnWidthsPct?.[1] ?? 50}%)
                      </strong>
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                        {[
                          [50, 50],
                          [60, 40],
                          [40, 60],
                          [70, 30],
                          [30, 70],
                        ].map(([a, b]) => (
                          <button
                            key={`${a}-${b}`}
                            type="button"
                            className="wts-pill"
                            style={{ fontSize: 11, padding: '2px 7px' }}
                            onClick={() => onChange({ ...inner, columnWidthsPct: [a, b] })}
                          >
                            {a}/{b}
                          </button>
                        ))}
                      </div>
                    </div>
                    <input
                      type="range"
                      min={15}
                      max={85}
                      step={1}
                      value={inner.columnWidthsPct?.[0] ?? 50}
                      onChange={(e) => {
                        const c1 = Number(e.target.value);
                        onChange({ ...inner, columnWidthsPct: [c1, 100 - c1] });
                      }}
                      style={{ width: '100%' }}
                    />
                  </>
                ) : (
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                    <strong style={{ fontSize: 12.5, color: '#100836' }}>רוחב עמודות (%):</strong>
                    {[0, 1, 2].map((i) => (
                      <input
                        key={i}
                        type="number"
                        min={10}
                        max={80}
                        className="wts-input"
                        style={{ width: 68, padding: '4px 6px' }}
                        value={inner.columnWidthsPct?.[i] ?? (i === 1 ? 34 : 33)}
                        onChange={(e) => {
                          const base = inner.columnWidthsPct?.length === 3 ? [...inner.columnWidthsPct] : [33, 34, 33];
                          base[i] = Math.max(10, Math.min(80, Number(e.target.value) || 33));
                          onChange({ ...inner, columnWidthsPct: base });
                        }}
                      />
                    ))}
                    {[
                      [33, 34, 33],
                      [50, 25, 25],
                      [25, 50, 25],
                      [25, 25, 50],
                    ].map((preset) => (
                      <button
                        key={preset.join('-')}
                        type="button"
                        className="wts-pill"
                        style={{ fontSize: 11, padding: '2px 7px' }}
                        onClick={() => onChange({ ...inner, columnWidthsPct: preset })}
                      >
                        {preset.join('/')}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : null}

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {ELEMENT_PALETTE.filter((p) => p.type !== 'inner_section').map((p) => (
                <button
                  key={p.type}
                  type="button"
                  className="wts-pill"
                  style={{ padding: '4px 10px', fontSize: 12 }}
                  onClick={() => {
                    const child = createDefaultElement(p.type) as Exclude<
                      BuilderElement,
                      BuilderInnerSectionElement
                    >;
                    onChange({ ...inner, children: [...inner.children, child] });
                  }}
                >
                  + {p.label}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingRight: 12, borderRight: '3px solid #e27056' }}>
              {inner.children.map((child, cIdx) => (
                <div key={child.id} style={{ padding: 10, background: '#fff', border: '1px solid var(--wts-border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 12.5 }}>
                    <strong>
                      {cIdx + 1}. {ELEMENT_PALETTE.find((p) => p.type === child.type)?.label}
                    </strong>
                    <button
                      type="button"
                      className="wts-pill"
                      style={{ padding: '2px 8px', fontSize: 11 }}
                      onClick={() =>
                        onChange({
                          ...inner,
                          children: inner.children.filter((x) => x.id !== child.id),
                        })
                      }
                    >
                      הסר
                    </button>
                  </div>
                  {renderElementEditor(
                    child,
                    (updated) =>
                      onChange({
                        ...inner,
                        children: inner.children.map((x) =>
                          x.id === child.id
                            ? (updated as Exclude<BuilderElement, BuilderInnerSectionElement>)
                            : x
                        ),
                      }),
                    true
                  )}
                </div>
              ))}
            </div>
          </div>
        );
      }
    }
  };

  return (
    <div>
      {/* TOP BAR: Page Selector + New Page + Templates + Save */}
      <div className="wts-card" style={{ padding: 16, marginBottom: 16, background: '#fdf1ed' }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', flex: '1 1 320px' }}>
            <select
              className="wts-input"
              style={{ width: 'auto', minWidth: 240, fontWeight: 700 }}
              value={activePage?.id || ''}
              onChange={(e) => setActivePageId(e.target.value)}
            >
              {pages.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.slug === '__home__' ? '🏠 דף הבית (אזורים נוספים)' : `📄 ${p.title} (/${p.slug}/)`}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="wts-btn"
              onClick={() => {
                setShowExistingPicker((v) => !v);
                setShowTemplatesDrawer(false);
              }}
            >
              <Files size={15} /> שכפול / עריכה מעמוד או פוסט קיים ({siteIndex.length})
            </button>
            <button
              type="button"
              className="wts-btn wts-btn--dark-outline"
              onClick={() => setShowNewPageForm((v) => !v)}
            >
              <FilePlus2 size={15} /> עמוד ריק חדש
            </button>
            <button
              type="button"
              className="wts-btn wts-btn--dark-outline"
              onClick={() => {
                setShowTemplatesDrawer((v) => !v);
                setShowExistingPicker(false);
              }}
            >
              <LayoutTemplate size={15} /> ייבוא מתבנית שמורה ({draft.savedTemplates.length})
            </button>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="wts-pill"
              onClick={() => setShowLivePreview((v) => !v)}
            >
              <Eye size={14} style={{ verticalAlign: 'middle' }} />{' '}
              {showLivePreview ? 'הסתר תצוגה חיה' : 'הצג תצוגה חיה'}
            </button>
            {activePage && activePage.sections.length > 0 ? (
              <button
                type="button"
                className="wts-pill"
                onClick={() => handleSaveAsTemplate('page', activePage.sections, activePage.title)}
              >
                <BookmarkPlus size={14} style={{ verticalAlign: 'middle' }} /> שמור עמוד כתבנית
              </button>
            ) : null}
            <button type="button" className="wts-btn" onClick={onSaveAll} disabled={saving}>
              <Save size={15} /> {saving ? 'שומר...' : 'שמירה ופרסום'}
            </button>
          </div>
        </div>

        {/* Create New Page Mini-Form */}
        {showNewPageForm ? (
          <form
            onSubmit={handleCreateNewPage}
            style={{
              marginTop: 14,
              paddingTop: 14,
              borderTop: '1px solid rgba(16,8,54,0.15)',
              display: 'flex',
              gap: 10,
              flexWrap: 'wrap',
              alignItems: 'flex-end',
            }}
          >
            <div style={{ flex: '1 1 200px' }}>
              <label className="wts-label" style={{ marginTop: 0 }}>
                שם העמוד / דף הנחיתה
              </label>
              <input
                className="wts-input"
                required
                placeholder="למשל: מסע מדבר אביב 2027"
                value={newPageTitle}
                onChange={(e) => setNewPageTitle(e.target.value)}
              />
            </div>
            <div style={{ flex: '1 1 180px' }}>
              <label className="wts-label" style={{ marginTop: 0 }}>
                כתובת URL (באנגלית או עברית)
              </label>
              <input
                className="wts-input"
                dir="ltr"
                placeholder="desert-spring-2027"
                value={newPageSlug}
                onChange={(e) => setNewPageSlug(e.target.value)}
              />
            </div>
            <button type="submit" className="wts-btn">
              יצירת עמוד
            </button>
          </form>
        ) : null}

        {/* Active Custom Page Settings (slug, status, access level, live link) */}
        {activePage && activePage.slug !== '__home__' ? (
          <div
            style={{
              marginTop: 12,
              paddingTop: 12,
              borderTop: '1px solid rgba(16,8,54,0.12)',
              display: 'flex',
              gap: 10,
              flexWrap: 'wrap',
              alignItems: 'center',
            }}
          >
            <input
              className="wts-input"
              style={{ width: 220 }}
              placeholder="כותרת העמוד"
              value={activePage.title}
              onChange={(e) => updateActivePage((p) => ({ ...p, title: e.target.value }))}
            />
            <input
              className="wts-input"
              dir="ltr"
              style={{ width: 200 }}
              placeholder="url-slug"
              title="כתובת ה-URL של העמוד"
              value={activePage.slug}
              onChange={(e) =>
                updateActivePage((p) => ({
                  ...p,
                  slug: e.target.value.replace(/^\/+|\/+$/g, '').replace(/\s+/g, '-'),
                }))
              }
            />
            <select
              className="wts-input"
              style={{ width: 'auto' }}
              value={activePage.accessLevel}
              onChange={(e) =>
                updateActivePage((p) => ({ ...p, accessLevel: e.target.value as ItemAccessLevel }))
              }
            >
              <option value="public">🌐 פתוח לכולם</option>
              <option value="members_only">🔐 למנויים פעילים בלבד</option>
              <option value="admin_only">⛔ לאדמין בלבד</option>
            </select>
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 12.5,
                fontWeight: 700,
                color: '#100836',
                padding: '4px 10px',
                border: '1px solid var(--wts-border)',
                background: '#fff',
              }}
              title="צבע רקע כללי של העמוד"
            >
              <span>🎨 צבע רקע העמוד:</span>
              <input
                type="color"
                value={activePage.pageBgColor || '#FFFFFF'}
                onChange={(e) =>
                  updateActivePage((p) => ({ ...p, pageBgColor: e.target.value }))
                }
                style={{ width: 28, height: 24, border: 0, cursor: 'pointer', padding: 0 }}
              />
            </label>
            <Link to={`/${activePage.slug}/`} className="wts-pill" style={{ fontWeight: 700 }}>
              פתיחת העמוד החי: /{activePage.slug}/ ↗
            </Link>
            <button
              type="button"
              className="wts-btn"
              style={{ padding: '6px 12px', fontSize: 12.5 }}
              onClick={() => setShowAppSyncForm((v) => !v)}
            >
              🚀 פרסם דף נחיתה זה גם ב-WeTrailApp
            </button>
            <button
              type="button"
              className="wts-pill"
              style={{ color: '#b42318' }}
              onClick={handleDeleteActivePage}
            >
              <Trash2 size={13} style={{ verticalAlign: 'middle' }} /> מחיקת עמוד
            </button>

            {/* 1-Click Sync Landing Page to WeTrailApp (appears in App Calendar & Featured General Info!) */}
            {showAppSyncForm ? (
              <div
                style={{
                  width: '100%',
                  marginTop: 6,
                  padding: 12,
                  background: '#100836',
                  color: '#fff',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ fontWeight: 800, fontSize: 14 }}>
                  🚀 פרסום דף הנחיתה "{activePage.title}" גם באפליקציית WeTrailApp (כולל לוח אירועים ומידע כללי):
                </div>
                <div className="wts-grid-4">
                  <div>
                    <label className="wts-label" style={{ color: '#ffd9cf', marginTop: 0 }}>
                      תאריך ושעת האירוע *
                    </label>
                    <input
                      type="datetime-local"
                      dir="ltr"
                      className="wts-input"
                      value={syncDate}
                      onChange={(e) => setSyncDate(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="wts-label" style={{ color: '#ffd9cf', marginTop: 0 }}>
                      מחיר רגיל (₪)
                    </label>
                    <input
                      type="number"
                      className="wts-input"
                      placeholder="למשל 450"
                      value={syncPriceReg}
                      onChange={(e) => setSyncPriceReg(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="wts-label" style={{ color: '#ffd9cf', marginTop: 0 }}>
                      מחיר מנוי (₪)
                    </label>
                    <input
                      type="number"
                      className="wts-input"
                      placeholder="למשל 350"
                      value={syncPriceMem}
                      onChange={(e) => setSyncPriceMem(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="wts-label" style={{ color: '#ffd9cf', marginTop: 0 }}>
                      מתנות שישיטרייל
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={30}
                      className="wts-input"
                      value={syncGifts}
                      onChange={(e) => setSyncGifts(e.target.value)}
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                  <label style={{ fontSize: 13, fontWeight: 700 }}>
                    <input
                      type="checkbox"
                      checked={syncFeatured}
                      onChange={(e) => setSyncFeatured(e.target.checked)}
                    />{' '}
                    ⭐ הדגש בצבע בולט בראש עמוד "מידע כללי" באפליקציה
                  </label>
                  <button
                    type="button"
                    className="wts-btn"
                    disabled={syncBusy || !syncDate}
                    onClick={async () => {
                      if (!supabase) {
                        showToast('יש לחבר Supabase כדי לסנכרן לאפליקציה.');
                        return;
                      }
                      setSyncBusy(true);
                      try {
                        const startIso = new Date(syncDate).toISOString();
                        const endIso = new Date(new Date(syncDate).getTime() + 4 * 3600000).toISOString();
                        const landingFullUrl = `${window.location.origin}/${activePage.slug}/`;
                        const firstImg = activePage.sections
                          .flatMap((s) => s.elements)
                          .find((e) => e.type === 'image' && e.url);
                        const firstText = activePage.sections
                          .flatMap((s) => s.elements)
                          .find((e) => e.type === 'text' && e.content);

                        const { error } = await supabase.from('classes').insert({
                          kind: 'premium_event',
                          title: activePage.title,
                          description:
                            firstText && firstText.type === 'text'
                              ? firstText.content.slice(0, 320)
                              : activePage.title,
                          starts_at: startIso,
                          ends_at: endIso,
                          capacity: 50,
                          status: 'scheduled',
                          cover_image_url:
                            firstImg && firstImg.type === 'image' ? firstImg.url : null,
                          gpx_files: { files: [], eventTypeSlug: 'other_events' },
                          registration_mode: 'external',
                          landing_url: landingFullUrl,
                          pricing_mode: 'paid_for_all',
                          price_regular: syncPriceReg ? Number(syncPriceReg) : null,
                          price_member: syncPriceMem ? Number(syncPriceMem) : null,
                          grants_shishitrail_count: Math.max(0, Number(syncGifts) || 0),
                          featured: syncFeatured,
                          publish_to_app: true,
                          publish_to_website: true,
                        });
                        if (error) {
                          showToast(`שגיאה בסנכרון לאפליקציה: ${error.message}`);
                        } else {
                          showToast(`דף הנחיתה "${activePage.title}" פורסם בהצלחה גם ב-WeTrailApp!`);
                          setShowAppSyncForm(false);
                        }
                      } finally {
                        setSyncBusy(false);
                      }
                    }}
                  >
                    {syncBusy ? 'מפרסם...' : 'פרסם עכשיו גם באפליקציה'}
                  </button>
                  <button
                    type="button"
                    className="wts-btn wts-btn--outline"
                    style={{ padding: '6px 12px', fontSize: 12.5 }}
                    onClick={() => setShowAppSyncForm(false)}
                  >
                    ביטול
                  </button>
                </div>
              </div>
            ) : null}

            {/* Direct Page Hero Background Video bar (always keeps title + "חזרה לדף הבית" on top of video!) */}
            <div
              style={{
                width: '100%',
                marginTop: 6,
                padding: '10px 12px',
                background: '#f5f2fb',
                border: '1px solid var(--wts-border)',
                display: 'flex',
                gap: 8,
                flexWrap: 'wrap',
                alignItems: 'center',
              }}
            >
              <span style={{ fontWeight: 800, fontSize: 13, color: '#100836', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Video size={14} color="#e27056" /> וידאו רקע לחלק העליון של העמוד (מאחורי שם העמוד ו״חזרה לדף הבית״):
              </span>
              <input
                className="wts-input"
                dir="ltr"
                style={{ flex: '1 1 240px', padding: '6px 10px' }}
                placeholder="קישור YouTube או MP4 לרקע העליון של העמוד"
                value={activePage.heroVideoUrl || activePage.sections[0]?.backgroundVideoUrl || ''}
                onChange={(e) => {
                  const val = e.target.value;
                  updateActivePage((p) => ({
                    ...p,
                    heroVideoUrl: val,
                    sections:
                      p.sections.length > 0 && p.sections[0].name.includes('כותרת')
                        ? [{ ...p.sections[0], backgroundVideoUrl: val }, ...p.sections.slice(1)]
                        : p.sections,
                  }));
                }}
              />
              <button
                type="button"
                className="wts-pill"
                style={{ fontSize: 12, padding: '5px 10px' }}
                onClick={() => {
                  const val = draft.hero.videoUrl;
                  updateActivePage((p) => ({
                    ...p,
                    heroVideoUrl: val,
                    sections:
                      p.sections.length > 0 && p.sections[0].name.includes('כותרת')
                        ? [{ ...p.sections[0], backgroundVideoUrl: val }, ...p.sections.slice(1)]
                        : p.sections,
                  }));
                }}
              >
                השתמש בוידאו של דף הבית
              </button>
              {activePage.heroVideoUrl || activePage.sections[0]?.backgroundVideoUrl ? (
                <button
                  type="button"
                  className="wts-pill"
                  style={{ fontSize: 12, padding: '5px 10px', color: '#b42318' }}
                  onClick={() =>
                    updateActivePage((p) => ({
                      ...p,
                      heroVideoUrl: '',
                      sections:
                        p.sections.length > 0 && p.sections[0].name.includes('כותרת')
                          ? [{ ...p.sections[0], backgroundVideoUrl: '' }, ...p.sections.slice(1)]
                          : p.sections,
                    }))
                  }
                >
                  הסר וידאו
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>

      {/* EXISTING PAGES / POSTS / EVENTS PICKER (1-Click Duplicate or Edit Existing!) */}
      {showExistingPicker ? (
        <div
          className="wts-card"
          style={{ padding: 18, marginBottom: 18, borderColor: '#100836', borderWidth: 2 }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <div>
              <h3 style={{ margin: 0, color: '#100836' }}>
                📂 כל העמודים, הפוסטים ואירועי העבר שלך ({siteIndex.length}) — לשכפול או עריכה מיידית
              </h3>
              <div className="wts-card-meta">
                בחרי כל פוסט, דף נחיתה או אירוע מהעבר ← לחצי <strong>"שכפל לעריכה"</strong> כדי ליצור
                עותק חדש עם כל הטקסט והתמונות (כמו שאילן עובד!), או <strong>"ערוך עמוד קיים"</strong> כדי
                לעדכן את אותה כתובת URL.
              </div>
            </div>
            <button type="button" className="wts-pill" onClick={() => setShowExistingPicker(false)}>
              סגירה
            </button>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginBottom: 10 }}>
            <div style={{ position: 'relative', flex: '1 1 260px' }}>
              <Search size={16} style={{ position: 'absolute', right: 12, top: 12, color: '#4b476a' }} />
              <input
                className="wts-input"
                style={{ paddingRight: 36 }}
                placeholder="חיפוש מהיר (למשל: שטובאי, רמון, אורן, דולומיטים, אודות)..."
                value={existingSearch}
                onChange={(e) => setExistingSearch(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {(
                [
                  ['all', `הכול (${siteIndex.length})`],
                  ['post', `פוסטים ומחנות (${siteIndex.filter((i) => i.postType === 'post').length})`],
                  ['page', `עמודים (${siteIndex.filter((i) => i.postType === 'page').length})`],
                  ['mec-events', `אירועים (${siteIndex.filter((i) => i.postType === 'mec-events').length})`],
                  ['e-landing-page', `דפי נחיתה (${siteIndex.filter((i) => i.postType === 'e-landing-page').length})`],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  className={`wts-pill ${existingType === k ? 'active' : ''}`}
                  style={{ padding: '5px 10px', fontSize: 12.5 }}
                  onClick={() => setExistingType(k)}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div style={{ maxHeight: 420, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
            {filteredExisting.map((item) => (
              <div
                key={item.id}
                style={{
                  padding: 12,
                  border: '1px solid var(--wts-border)',
                  background: '#fafafa',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ flex: '1 1 260px' }}>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 3 }}>
                    <span className="wts-chip wts-chip--navy">
                      {item.postType === 'post'
                        ? 'פוסט / מחנה'
                        : item.postType === 'mec-events'
                          ? 'אירוע'
                          : item.postType === 'e-landing-page'
                            ? 'דף נחיתה'
                            : 'עמוד'}
                    </span>
                    {item.status !== 'publish' ? <span className="wts-chip">{item.status}</span> : null}
                  </div>
                  <strong style={{ color: '#100836', fontSize: 15.5 }}>{item.title}</strong>
                  <div className="wts-card-meta">
                    {item.mecStartDate || item.postDate.slice(0, 10)} · <span dir="ltr">{item.routePath}</span>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="wts-btn"
                    style={{ padding: '7px 12px', fontSize: 12.5 }}
                    disabled={duplicatingId === item.id}
                    onClick={() => handleDuplicateFromExisting(item, 'duplicate')}
                  >
                    <Copy size={13} /> {duplicatingId === item.id ? 'משכפל...' : 'שכפל לעריכה (עותק חדש)'}
                  </button>
                  <button
                    type="button"
                    className="wts-btn wts-btn--dark-outline"
                    style={{ padding: '7px 12px', fontSize: 12.5 }}
                    disabled={duplicatingId === item.id}
                    onClick={() => handleDuplicateFromExisting(item, 'edit_existing')}
                  >
                    ערוך עמוד קיים
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* SAVED TEMPLATES DRAWER (Import / Delete reusable templates) */}
      {showTemplatesDrawer ? (
        <div
          className="wts-card"
          style={{ padding: 18, marginBottom: 18, borderColor: '#e27056', borderWidth: 2 }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h3 style={{ margin: 0, color: '#100836' }}>
              📥 ספריית התבניות השמורות שלך ({draft.savedTemplates.length})
            </h3>
            <button type="button" className="wts-pill" onClick={() => setShowTemplatesDrawer(false)}>
              סגירה
            </button>
          </div>
          <div className="wts-grid-3">
            {draft.savedTemplates.map((tpl) => (
              <div key={tpl.id} className="wts-card" style={{ padding: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                  <span className="wts-chip wts-chip--navy">
                    {tpl.scope === 'page' ? 'תבנית עמוד שלם' : 'תבנית אזור'}
                  </span>
                  <button
                    type="button"
                    style={{ background: 'none', border: 0, color: '#b42318', cursor: 'pointer' }}
                    title="מחיקת תבנית"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        savedTemplates: prev.savedTemplates.filter((x) => x.id !== tpl.id),
                      }))
                    }
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <strong style={{ marginTop: 8, fontSize: 16, color: '#100836' }}>{tpl.name}</strong>
                <div className="wts-card-meta" style={{ margin: '4px 0 12px', flex: 1 }}>
                  {tpl.description}
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="wts-btn"
                    style={{ padding: '7px 12px', fontSize: 12.5, flex: 1 }}
                    onClick={() => handleImportTemplate(tpl, 'append')}
                  >
                    + הוסף לעמוד
                  </button>
                  {tpl.scope === 'page' ? (
                    <button
                      type="button"
                      className="wts-btn wts-btn--dark-outline"
                      style={{ padding: '7px 12px', fontSize: 12.5 }}
                      onClick={() => handleImportTemplate(tpl, 'replace')}
                    >
                      החלף עמוד
                    </button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* SECTIONS EDITOR STACK */}
      {activePage ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {activePage.sections.length === 0 ? (
            <div className="wts-card" style={{ padding: 28, textAlign: 'center' }}>
              <p className="wts-card-meta" style={{ marginTop: 0 }}>
                עדיין אין אזורים מותאמים בעמוד זה. הוסיפי אזור חדש או ייבאי תבנית מוכנה בלחיצה!
              </p>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="wts-btn"
                  onClick={() =>
                    updateActivePage((p) => ({
                      ...p,
                      sections: [...p.sections, createEmptySection('אזור 1')],
                    }))
                  }
                >
                  <Plus size={16} /> הוספת אזור חדש
                </button>
                <button
                  type="button"
                  className="wts-btn wts-btn--dark-outline"
                  onClick={() => setShowTemplatesDrawer(true)}
                >
                  <LayoutTemplate size={16} /> ייבוא מתבנית שמורה
                </button>
              </div>
            </div>
          ) : null}

          {activePage.sections.map((sec, sIdx) => (
            <div key={sec.id} className="wts-card" style={{ padding: 16, borderColor: '#100836' }}>
              {/* Section Header & Controls */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                  flexWrap: 'wrap',
                  paddingBottom: 12,
                  borderBottom: '1px solid var(--wts-border)',
                }}
              >
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flex: '1 1 220px' }}>
                  <span className="wts-chip wts-chip--navy">אזור {sIdx + 1}</span>
                  <input
                    className="wts-input"
                    style={{ maxWidth: 260, padding: '6px 10px', fontWeight: 700 }}
                    value={sec.name}
                    onChange={(e) => updateSection(sec.id, { name: e.target.value })}
                  />
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button type="button" className="wts-pill" title="הזז למעלה" onClick={() => moveSection(sIdx, -1)}>
                    <ArrowUp size={14} />
                  </button>
                  <button type="button" className="wts-pill" title="הזז למטה" onClick={() => moveSection(sIdx, 1)}>
                    <ArrowDown size={14} />
                  </button>
                  <button
                    type="button"
                    className="wts-pill"
                    title="שכפול אזור"
                    onClick={() =>
                      updateActivePage((p) => ({
                        ...p,
                        sections: [
                          ...p.sections.slice(0, sIdx + 1),
                          ...cloneSectionsWithFreshIds([sec]),
                          ...p.sections.slice(sIdx + 1),
                        ],
                      }))
                    }
                  >
                    <Copy size={14} /> שכפל
                  </button>
                  <button
                    type="button"
                    className="wts-pill"
                    title="שמור אזור כתבנית לשימוש חוזר"
                    onClick={() => handleSaveAsTemplate('section', [sec], sec.name)}
                  >
                    <BookmarkPlus size={14} /> שמור כתבנית
                  </button>
                  <button
                    type="button"
                    className="wts-pill"
                    style={{ color: '#b42318' }}
                    onClick={() =>
                      updateActivePage((p) => ({
                        ...p,
                        sections: p.sections.filter((x) => x.id !== sec.id),
                      }))
                    }
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              {/* Section Visual Settings (Background, Columns, Width, Padding) */}
              <div className="wts-grid-4" style={{ marginTop: 10 }}>
                <div>
                  <label className="wts-label">
                    צבע רקע אזור ({Math.round((sec.backgroundOpacity ?? 1) * 100)}%)
                  </label>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <input
                      type="color"
                      value={sec.backgroundColor}
                      onChange={(e) => updateSection(sec.id, { backgroundColor: e.target.value })}
                      style={{ width: 42, height: 36, border: 0, cursor: 'pointer' }}
                    />
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={sec.backgroundOpacity ?? 1}
                      onChange={(e) =>
                        updateSection(sec.id, { backgroundOpacity: Number(e.target.value) })
                      }
                      style={{ flex: 1 }}
                      title="בהירות / שקיפות צבע הרקע"
                    />
                  </div>
                </div>
                <div>
                  <label className="wts-label">עמודות באזור</label>
                  <select
                    className="wts-input"
                    value={sec.columns}
                    onChange={(e) => {
                      const nextCols = Number(e.target.value) as 1 | 2 | 3;
                      updateSection(sec.id, {
                        columns: nextCols,
                        columnWidthsPct:
                          nextCols === 2 ? [50, 50] : nextCols === 3 ? [33, 34, 33] : undefined,
                      });
                    }}
                  >
                    <option value={1}>עמודה 1</option>
                    <option value={2}>2 עמודות</option>
                    <option value={3}>3 עמודות</option>
                  </select>
                </div>
                <div>
                  <label className="wts-label">רוחב תוכן</label>
                  <select
                    className="wts-input"
                    value={sec.maxWidth}
                    onChange={(e) =>
                      updateSection(sec.id, { maxWidth: e.target.value as 'boxed' | 'full' })
                    }
                  >
                    <option value="boxed">מרוכז (Boxed)</option>
                    <option value="full">רוחב מלא (Full)</option>
                  </select>
                </div>
                <div>
                  <label className="wts-label">ריווח עליון/תחתון: {sec.paddingTopPx}px</label>
                  <input
                    type="range"
                    min={0}
                    max={120}
                    step={4}
                    value={sec.paddingTopPx}
                    onChange={(e) =>
                      updateSection(sec.id, {
                        paddingTopPx: Number(e.target.value),
                        paddingBottomPx: Number(e.target.value),
                      })
                    }
                    style={{ width: '100%' }}
                  />
                </div>
              </div>

              {/* Custom Column Widths / Space Split Controls (for 2 or 3 columns!) */}
              {sec.columns > 1 ? (
                <div
                  style={{
                    marginTop: 10,
                    padding: '10px 12px',
                    background: '#fdf1ed',
                    border: '1px solid rgba(226,112,86,0.45)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  {sec.columns === 2 ? (
                    <>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: 13, color: '#100836' }}>
                          📐 חלוקת רוחב העמודות: עמודה 1 (ימין) {sec.columnWidthsPct?.[0] ?? 50}% · עמודה 2 (שמאל) {sec.columnWidthsPct?.[1] ?? 50}%
                        </strong>
                        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                          {[
                            [50, 50],
                            [60, 40],
                            [40, 60],
                            [66, 34],
                            [34, 66],
                            [75, 25],
                            [25, 75],
                          ].map(([a, b]) => {
                            const active =
                              (sec.columnWidthsPct?.[0] ?? 50) === a &&
                              (sec.columnWidthsPct?.[1] ?? 50) === b;
                            return (
                              <button
                                key={`${a}-${b}`}
                                type="button"
                                className={`wts-pill ${active ? 'active' : ''}`}
                                style={{ fontSize: 11.5, padding: '3px 8px' }}
                                onClick={() => updateSection(sec.id, { columnWidthsPct: [a, b] })}
                              >
                                {a}% / {b}%
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <div className="wts-grid-2" style={{ alignItems: 'center' }}>
                        <div>
                          <input
                            type="range"
                            min={15}
                            max={85}
                            step={1}
                            value={sec.columnWidthsPct?.[0] ?? 50}
                            onChange={(e) => {
                              const c1 = Number(e.target.value);
                              updateSection(sec.id, { columnWidthsPct: [c1, 100 - c1] });
                            }}
                            style={{ width: '100%' }}
                          />
                          {/* Visual proportion bar */}
                          <div style={{ display: 'flex', gap: 4, height: 8, marginTop: 4 }}>
                            <div
                              style={{
                                width: `${sec.columnWidthsPct?.[0] ?? 50}%`,
                                background: '#100836',
                                borderRadius: 2,
                              }}
                            />
                            <div
                              style={{
                                width: `${sec.columnWidthsPct?.[1] ?? 50}%`,
                                background: '#E27056',
                                borderRadius: 2,
                              }}
                            />
                          </div>
                        </div>
                        <div>
                          <label className="wts-label" style={{ marginTop: 0 }}>
                            רווח בין העמודות: {sec.gapPx}px
                          </label>
                          <input
                            type="range"
                            min={0}
                            max={64}
                            step={4}
                            value={sec.gapPx}
                            onChange={(e) => updateSection(sec.id, { gapPx: Number(e.target.value) })}
                            style={{ width: '100%' }}
                          />
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: 13, color: '#100836' }}>
                          📐 חלוקת רוחב 3 העמודות (באחוזים / יחס):
                        </strong>
                        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                          {[
                            [33, 34, 33],
                            [50, 25, 25],
                            [25, 50, 25],
                            [25, 25, 50],
                            [40, 30, 30],
                          ].map((preset) => (
                            <button
                              key={preset.join('-')}
                              type="button"
                              className="wts-pill"
                              style={{ fontSize: 11.5, padding: '3px 8px' }}
                              onClick={() => updateSection(sec.id, { columnWidthsPct: preset })}
                            >
                              {preset.join(' / ')}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="wts-grid-4" style={{ alignItems: 'center' }}>
                        {[0, 1, 2].map((i) => (
                          <div key={i}>
                            <label className="wts-label" style={{ marginTop: 0 }}>
                              עמודה {i + 1} (%)
                            </label>
                            <input
                              type="number"
                              min={10}
                              max={80}
                              className="wts-input"
                              value={sec.columnWidthsPct?.[i] ?? (i === 1 ? 34 : 33)}
                              onChange={(e) => {
                                const base =
                                  sec.columnWidthsPct?.length === 3
                                    ? [...sec.columnWidthsPct]
                                    : [33, 34, 33];
                                base[i] = Math.max(10, Math.min(80, Number(e.target.value) || 33));
                                updateSection(sec.id, { columnWidthsPct: base });
                              }}
                            />
                          </div>
                        ))}
                        <div>
                          <label className="wts-label" style={{ marginTop: 0 }}>
                            רווח בין עמודות: {sec.gapPx}px
                          </label>
                          <input
                            type="range"
                            min={0}
                            max={64}
                            step={4}
                            value={sec.gapPx}
                            onChange={(e) => updateSection(sec.id, { gapPx: Number(e.target.value) })}
                            style={{ width: '100%' }}
                          />
                        </div>
                      </div>
                    </>
                  )}
                </div>
              ) : null}

              {/* Section Background Image (Optional) */}
              <div
                style={{
                  marginTop: 8,
                  display: 'flex',
                  gap: 8,
                  flexWrap: 'wrap',
                  alignItems: 'center',
                }}
              >
                <span style={{ fontSize: 12.5, fontWeight: 700, color: '#100836' }}>
                  🖼️ תמונת רקע לאזור (אופציונלי):
                </span>
                <input
                  className="wts-input"
                  dir="ltr"
                  style={{ flex: '1 1 220px', padding: '5px 10px' }}
                  placeholder="קישור לתמונת רקע או העלאה מהמכשיר"
                  value={sec.backgroundImage || ''}
                  onChange={(e) => updateSection(sec.id, { backgroundImage: e.target.value })}
                />
                <label className="wts-pill" style={{ fontSize: 12, padding: '5px 10px', cursor: 'pointer' }}>
                  העלאת תמונת רקע
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const dataUrl = await compressUploadedImage(f);
                      updateSection(sec.id, { backgroundImage: dataUrl });
                      showToast('תמונת הרקע לאזור נטענה!');
                    }}
                  />
                </label>
                {sec.backgroundImage ? (
                  <button
                    type="button"
                    className="wts-pill"
                    style={{ fontSize: 12, padding: '4px 9px', color: '#b42318' }}
                    onClick={() => updateSection(sec.id, { backgroundImage: '' })}
                  >
                    הסר תמונה
                  </button>
                ) : null}
              </div>

              {/* Section Background Video (Available on EVERY section of EVERY page!) */}
              <div
                style={{
                  marginTop: 10,
                  padding: '10px 12px',
                  background: '#f5f2fb',
                  border: '1px solid var(--wts-border)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                  <label className="wts-label" style={{ margin: 0, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <Video size={14} color="#e27056" /> וידאו YouTube ברקע האזור (מכסה 100% — כמו בדף הבית)
                  </label>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="wts-pill"
                      style={{ fontSize: 12, padding: '4px 10px' }}
                      onClick={() =>
                        updateSection(sec.id, {
                          backgroundVideoUrl: draft.hero.videoUrl,
                          backgroundVideoOverlay: sec.backgroundVideoOverlay ?? 0.45,
                          textColor: '#FFFFFF',
                        })
                      }
                    >
                      השתמש בוידאו של דף הבית
                    </button>
                    {sec.backgroundVideoUrl ? (
                      <button
                        type="button"
                        className="wts-pill"
                        style={{ fontSize: 12, padding: '4px 10px', color: '#b42318' }}
                        onClick={() => updateSection(sec.id, { backgroundVideoUrl: '' })}
                      >
                        הסר וידאו
                      </button>
                    ) : null}
                  </div>
                </div>
                <div className="wts-grid-2" style={{ alignItems: 'center' }}>
                  <input
                    className="wts-input"
                    dir="ltr"
                    placeholder="קישור YouTube לרקע האזור (למשל https://youtu.be/...)"
                    value={sec.backgroundVideoUrl || ''}
                    onChange={(e) =>
                      updateSection(sec.id, { backgroundVideoUrl: e.target.value })
                    }
                  />
                  {sec.backgroundVideoUrl ? (
                    <div>
                      <label className="wts-label" style={{ marginTop: 0 }}>
                        כהות שכבת רקע על הוידאו: {Math.round((sec.backgroundVideoOverlay ?? 0.45) * 100)}%
                      </label>
                      <input
                        type="range"
                        min={0.1}
                        max={0.85}
                        step={0.05}
                        value={sec.backgroundVideoOverlay ?? 0.45}
                        onChange={(e) =>
                          updateSection(sec.id, { backgroundVideoOverlay: Number(e.target.value) })
                        }
                        style={{ width: '100%' }}
                      />
                    </div>
                  ) : (
                    <div className="wts-card-meta" style={{ fontSize: 12.5 }}>
                      אפשר להדביק כאן כל קישור YouTube — הוא יתנגן ברקע האזור על 100% מהשטח.
                    </div>
                  )}
                </div>
              </div>

              {/* Elements Inside Section (Single Column OR Visual Side-by-Side 2/3 Columns like Elementor!) */}
              {sec.columns > 1 ? (
                <div
                  className={`wts-grid-cols-${sec.columns}`}
                  style={{ marginTop: 14, gap: 12, alignItems: 'start' }}
                >
                  {Array.from({ length: sec.columns }, (_, colIdx) => {
                    const colNum = colIdx as 0 | 1 | 2;
                    const colLabel =
                      sec.columns === 2
                        ? colIdx === 0
                          ? 'עמודה 1 (ימין)'
                          : 'עמודה 2 (שמאל)'
                        : colIdx === 0
                          ? 'עמודה 1 (ימין)'
                          : colIdx === 1
                            ? 'עמודה 2 (אמצע)'
                            : 'עמודה 3 (שמאל)';

                    const colEntries = sec.elements
                      .map((el, eIdx) => ({ el, eIdx }))
                      .filter(({ el, eIdx }) => {
                        const assigned =
                          el.columnIndex !== undefined
                            ? Math.min(el.columnIndex, sec.columns - 1)
                            : eIdx % sec.columns;
                        return assigned === colIdx;
                      });

                    return (
                      <div
                        key={`sec-col-${colIdx}`}
                        style={{
                          border: '1.5px dashed rgba(16, 8, 54, 0.35)',
                          background: '#faf8fd',
                          padding: 12,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 8,
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 6,
                            flexWrap: 'wrap',
                            paddingBottom: 6,
                            borderBottom: '1px solid var(--wts-border)',
                          }}
                        >
                          <strong style={{ fontSize: 13.5, color: '#100836' }}>{colLabel}</strong>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <label
                              style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11.5, fontWeight: 700, color: '#4b476a' }}
                              title="צבע רקע לעמודה זו"
                            >
                              <span>רקע:</span>
                              <input
                                type="color"
                                value={sec.columnStyles?.[colIdx]?.bgColor || '#FFFFFF'}
                                onChange={(e) => {
                                  const nextStyles = Array.from({ length: sec.columns }, (_, i) => ({
                                    ...(sec.columnStyles?.[i] || {}),
                                  }));
                                  nextStyles[colIdx] = {
                                    ...nextStyles[colIdx],
                                    bgColor: e.target.value,
                                    bgOpacity: nextStyles[colIdx].bgOpacity ?? 1,
                                  };
                                  updateSection(sec.id, { columnStyles: nextStyles });
                                }}
                                style={{ width: 24, height: 22, border: 0, cursor: 'pointer', padding: 0 }}
                              />
                            </label>
                            {sec.columnStyles?.[colIdx]?.bgColor ? (
                              <>
                                <input
                                  type="range"
                                  min={0}
                                  max={1}
                                  step={0.05}
                                  value={sec.columnStyles?.[colIdx]?.bgOpacity ?? 1}
                                  onChange={(e) => {
                                    const nextStyles = Array.from({ length: sec.columns }, (_, i) => ({
                                      ...(sec.columnStyles?.[i] || {}),
                                    }));
                                    nextStyles[colIdx] = {
                                      ...nextStyles[colIdx],
                                      bgOpacity: Number(e.target.value),
                                    };
                                    updateSection(sec.id, { columnStyles: nextStyles });
                                  }}
                                  style={{ width: 56 }}
                                  title={`בהירות רקע עמודה: ${Math.round(
                                    (sec.columnStyles?.[colIdx]?.bgOpacity ?? 1) * 100
                                  )}%`}
                                />
                                <button
                                  type="button"
                                  className="wts-pill"
                                  style={{ fontSize: 10.5, padding: '1px 6px', color: '#b42318' }}
                                  onClick={() => {
                                    const nextStyles = Array.from({ length: sec.columns }, (_, i) => ({
                                      ...(sec.columnStyles?.[i] || {}),
                                    }));
                                    nextStyles[colIdx] = {};
                                    updateSection(sec.id, { columnStyles: nextStyles });
                                  }}
                                  title="נקה צבע רקע עמודה"
                                >
                                  ✕
                                </button>
                              </>
                            ) : null}
                            <span className="wts-chip" style={{ fontSize: 11.5 }}>
                              {colEntries.length} אלמנטים
                            </span>
                          </div>
                        </div>

                        {colEntries.length === 0 ? (
                          <div className="wts-card-meta" style={{ fontSize: 12.5, textAlign: 'center', padding: '10px 4px' }}>
                            עמודה ריקה — הוסיפי למטה כל אלמנט (תמונה, טקסט, כותרת, וידאו, טופס...)
                          </div>
                        ) : null}

                        {colEntries.map(({ el, eIdx }) => {
                          const meta = ELEMENT_PALETTE.find((p) => p.type === el.type);
                          const isOpen = expandedElId === el.id;
                          return (
                            <div
                              key={el.id}
                              style={{
                                border: '1px solid var(--wts-border)',
                                background: isOpen ? '#fdf1ed' : '#ffffff',
                                padding: 10,
                              }}
                            >
                              <div
                                style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  gap: 6,
                                  flexWrap: 'wrap',
                                }}
                              >
                                <button
                                  type="button"
                                  onClick={() => setExpandedElId(isOpen ? null : el.id)}
                                  style={{
                                    background: 'none',
                                    border: 0,
                                    fontFamily: 'inherit',
                                    fontWeight: 800,
                                    fontSize: 13.5,
                                    color: '#100836',
                                    cursor: 'pointer',
                                    textAlign: 'right',
                                    flex: 1,
                                  }}
                                >
                                  {isOpen ? '▼' : '◀'} {meta?.label}:{' '}
                                  <span style={{ fontWeight: 500, color: '#4b476a' }}>
                                    {el.type === 'heading'
                                      ? el.text
                                      : el.type === 'text'
                                        ? el.content.slice(0, 32)
                                        : el.type === 'form'
                                          ? el.eventName
                                          : el.type === 'button'
                                            ? el.label
                                            : el.type === 'spacer'
                                              ? `קו ${el.dividerThicknessPx ?? 3}px (${el.dividerWidthPct ?? 100}%)`
                                              : el.type === 'box'
                                                ? el.title || 'קוביית עיצוב'
                                                : el.type === 'inner_section'
                                                ? `${el.columns} עמודות`
                                                : el.url
                                                  ? 'מוגדר'
                                                  : 'ללא קישור'}
                                  </span>
                                </button>
                                <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                                  <select
                                    title="העבר לעמודה אחרת"
                                    value={colNum}
                                    onChange={(e) => {
                                      const nextCol = Number(e.target.value) as 0 | 1 | 2;
                                      updateElementInSection(sec.id, el.id, (cur) => ({
                                        ...cur,
                                        columnIndex: nextCol,
                                      }));
                                    }}
                                    style={{
                                      fontSize: 11.5,
                                      padding: '2px 5px',
                                      border: '1px solid var(--wts-border)',
                                      fontFamily: 'inherit',
                                    }}
                                  >
                                    {Array.from({ length: sec.columns }, (_, cOpt) => (
                                      <option key={cOpt} value={cOpt}>
                                        עמודה {cOpt + 1}
                                      </option>
                                    ))}
                                  </select>
                                  <button
                                    type="button"
                                    className="wts-pill"
                                    style={{ padding: '2px 6px' }}
                                    onClick={() => moveElementInSection(sec.id, eIdx, -1)}
                                  >
                                    <ArrowUp size={11} />
                                  </button>
                                  <button
                                    type="button"
                                    className="wts-pill"
                                    style={{ padding: '2px 6px' }}
                                    onClick={() => moveElementInSection(sec.id, eIdx, 1)}
                                  >
                                    <ArrowDown size={11} />
                                  </button>
                                  <button
                                    type="button"
                                    className="wts-pill"
                                    style={{ padding: '2px 6px', color: '#b42318' }}
                                    onClick={() => deleteElementInSection(sec.id, el.id)}
                                  >
                                    <Trash2 size={11} />
                                  </button>
                                </div>
                              </div>

                              {isOpen ? (
                                <div style={{ marginTop: 10 }}>
                                  {renderElementEditor(el, (nextEl) =>
                                    updateElementInSection(sec.id, el.id, () => ({
                                      ...nextEl,
                                      columnIndex: colNum,
                                    }))
                                  )}
                                </div>
                              ) : null}
                            </div>
                          );
                        })}

                        {/* Per-Column Add Element Palette */}
                        <div
                          style={{
                            marginTop: 6,
                            paddingTop: 8,
                            borderTop: '1px dashed rgba(16,8,54,0.2)',
                            display: 'flex',
                            gap: 5,
                            flexWrap: 'wrap',
                            alignItems: 'center',
                          }}
                        >
                          <span style={{ fontSize: 11.5, fontWeight: 800, color: '#4b476a', width: '100%' }}>
                            + הוספת אלמנט ל{colLabel}:
                          </span>
                          {ELEMENT_PALETTE.map((item) => {
                            const Icon = item.icon;
                            return (
                              <button
                                key={item.type}
                                type="button"
                                className="wts-pill"
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 4,
                                  fontSize: 11.5,
                                  padding: '4px 8px',
                                }}
                                onClick={() => {
                                  const created: BuilderElement = {
                                    ...createDefaultElement(item.type),
                                    columnIndex: colNum,
                                  };
                                  // Lock existing elements' columnIndex so adding to one column never shifts others!
                                  const normalizedExisting = sec.elements.map((ex, idx) => ({
                                    ...ex,
                                    columnIndex: (ex.columnIndex !== undefined
                                      ? Math.min(ex.columnIndex, sec.columns - 1)
                                      : idx % sec.columns) as 0 | 1 | 2,
                                  }));
                                  updateSection(sec.id, {
                                    elements: [...normalizedExisting, created],
                                  });
                                  setExpandedElId(created.id);
                                }}
                              >
                                <Icon size={12} /> {item.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <>
                  <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {sec.elements.map((el, eIdx) => {
                      const meta = ELEMENT_PALETTE.find((p) => p.type === el.type);
                      const isOpen = expandedElId === el.id;
                      return (
                        <div
                          key={el.id}
                          style={{
                            border: '1px solid var(--wts-border)',
                            background: isOpen ? '#fdf1ed' : '#fafafa',
                            padding: 10,
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: 8,
                              flexWrap: 'wrap',
                            }}
                          >
                            <button
                              type="button"
                              onClick={() => setExpandedElId(isOpen ? null : el.id)}
                              style={{
                                background: 'none',
                                border: 0,
                                fontFamily: 'inherit',
                                fontWeight: 800,
                                fontSize: 14,
                                color: '#100836',
                                cursor: 'pointer',
                                textAlign: 'right',
                                flex: 1,
                              }}
                            >
                              {isOpen ? '▼' : '◀'} {meta?.label}:{' '}
                              <span style={{ fontWeight: 500, color: '#4b476a' }}>
                                {el.type === 'heading'
                                  ? el.text
                                  : el.type === 'text'
                                    ? el.content.slice(0, 40)
                                    : el.type === 'form'
                                      ? el.eventName
                                      : el.type === 'button'
                                        ? el.label
                                        : el.type === 'spacer'
                                          ? `קו ${el.dividerThicknessPx ?? 3}px (${el.dividerWidthPct ?? 100}%)`
                                          : el.type === 'box'
                                            ? el.title || 'קוביית עיצוב'
                                            : el.type === 'inner_section'
                                            ? `${el.columns} עמודות (${el.children.length} אלמנטים)`
                                            : el.url || 'ללא קישור'}
                              </span>
                            </button>
                            <div style={{ display: 'flex', gap: 4 }}>
                              <button
                                type="button"
                                className="wts-pill"
                                style={{ padding: '3px 7px' }}
                                onClick={() => moveElementInSection(sec.id, eIdx, -1)}
                              >
                                <ArrowUp size={12} />
                              </button>
                              <button
                                type="button"
                                className="wts-pill"
                                style={{ padding: '3px 7px' }}
                                onClick={() => moveElementInSection(sec.id, eIdx, 1)}
                              >
                                <ArrowDown size={12} />
                              </button>
                              <button
                                type="button"
                                className="wts-pill"
                                style={{ padding: '3px 7px', color: '#b42318' }}
                                onClick={() => deleteElementInSection(sec.id, el.id)}
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </div>

                          {isOpen ? (
                            <div style={{ marginTop: 10 }}>
                              {renderElementEditor(el, (nextEl) =>
                                updateElementInSection(sec.id, el.id, () => nextEl)
                              )}
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>

                  {/* Add Element Palette Toolbar (Single Column) */}
                  <div
                    style={{
                      marginTop: 12,
                      paddingTop: 12,
                      borderTop: '1px dashed rgba(16,8,54,0.2)',
                      display: 'flex',
                      gap: 6,
                      flexWrap: 'wrap',
                      alignItems: 'center',
                    }}
                  >
                    <span style={{ fontSize: 12.5, fontWeight: 800, color: '#4b476a', marginLeft: 4 }}>
                      הוספת אלמנט לאזור:
                    </span>
                    {ELEMENT_PALETTE.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.type}
                          type="button"
                          className="wts-pill"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12.5, padding: '5px 10px' }}
                          onClick={() => {
                            const created = createDefaultElement(item.type);
                            updateSection(sec.id, { elements: [...sec.elements, created] });
                            setExpandedElId(created.id);
                          }}
                        >
                          <Icon size={13} /> + {item.label}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          ))}

          {/* Bottom Add New Section Bar */}
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="wts-btn"
              onClick={() =>
                updateActivePage((p) => ({
                  ...p,
                  sections: [...p.sections, createEmptySection(`אזור ${p.sections.length + 1}`)],
                }))
              }
            >
              <Plus size={16} /> הוספת אזור חדש
            </button>
            <button
              type="button"
              className="wts-btn wts-btn--dark-outline"
              onClick={() => setShowTemplatesDrawer(true)}
            >
              <LayoutTemplate size={16} /> ייבוא אזור / עמוד מתבנית
            </button>
          </div>

          {/* LIVE VISUAL PREVIEW */}
          {showLivePreview && activePage.sections.length > 0 ? (
            <div style={{ marginTop: 14, border: '2px solid #e27056' }}>
              <div
                style={{
                  background: '#100836',
                  color: '#fff',
                  padding: '8px 14px',
                  fontSize: 13,
                  fontWeight: 800,
                }}
              >
                👁️ תצוגה מקדימה חיה של "{activePage.title}"
              </div>
              <BuilderRenderer sections={activePage.sections} />
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};
