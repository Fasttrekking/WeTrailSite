import React, { useState } from 'react';
import { CheckCircle2, Send } from 'lucide-react';
import type { CustomFormField } from '../types/builder';

interface Props {
  eventName: string;
  eventDate?: string;
  heading?: string;
  buttonText?: string;
  showNationalId?: boolean;
  showCity?: boolean;
  showShirtSize?: boolean;
  showNotes?: boolean;
  customFields?: CustomFormField[];
}

export const EventRegistrationForm: React.FC<Props> = ({
  eventName,
  eventDate,
  heading,
  buttonText = 'שליחת פרטים',
  showNationalId = true,
  showCity = true,
  showShirtSize = true,
  showNotes = true,
  customFields = [],
}) => {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [city, setCity] = useState('');
  const [shirtSize, setShirtSize] = useState('');
  const [notes, setNotes] = useState('');
  const [customValues, setCustomValues] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const setCustomVal = (fieldId: string, val: string) => {
    setCustomValues((prev) => ({ ...prev, [fieldId]: val }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const extraPayload: Record<string, string> = {};
      customFields.forEach((f) => {
        const key = (f.label || f.id).trim();
        if (!key) return;
        const val = customValues[f.id] ?? '';
        extraPayload[key] = f.type === 'checkbox' ? (val === 'yes' ? 'כן' : 'לא') : val.trim();
      });

      const url = `https://we-trail-app.vercel.app/api/event-registration?event=${encodeURIComponent(
        eventName
      )}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventName,
          eventDate: eventDate || '',
          source: 'דף נחיתה באתר WeTrail',
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          phone: phone.trim(),
          email: email.trim(),
          nationalId: nationalId.trim(),
          city: city.trim(),
          shirtSize,
          notes: notes.trim(),
          ...extraPayload,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'אירעה שגיאה בשליחת הטופס');
      }
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה בשליחה — נסו שוב');
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div
        style={{
          background: 'rgba(20, 108, 67, 0.1)',
          border: '1.5px solid rgba(20, 108, 67, 0.35)',
          borderRadius: 12,
          padding: 24,
          textAlign: 'center',
        }}
      >
        <CheckCircle2 size={44} color="#146c43" style={{ margin: '0 auto 10px' }} />
        <h3 style={{ margin: '0 0 6px', color: '#100836' }}>הפנייה / ההרשמה התקבלה בהצלחה!</h3>
        <p style={{ margin: 0, color: '#4b476a' }}>
          הפרטים שלך עבור <strong>{eventName}</strong> נקלטו ונשלחו לצוות WeTrail. ניצור קשר בהקדם!
        </p>
      </div>
    );
  }

  return (
    <div
      style={{
        background: '#fdf1ed',
        border: '1.5px solid rgba(226, 112, 86, 0.35)',
        borderRadius: 8,
        padding: 22,
      }}
    >
      <h3 style={{ margin: '0 0 6px', fontSize: 22, fontWeight: 900, color: '#100836' }}>
        {heading || `הרשמה / השארת פרטים · ${eventName}`}
      </h3>
      <p style={{ margin: '0 0 16px', fontSize: 14, color: '#4b476a' }}>
        הרישום מועבר ישירות למערכת WeTrail ולגיליון האירוע.
      </p>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <input
            className="wts-input"
            placeholder="שם פרטי *"
            required
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
          />
          <input
            className="wts-input"
            placeholder="שם משפחה *"
            required
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
          />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <input
            className="wts-input"
            type="tel"
            dir="ltr"
            placeholder="טלפון נייד *"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <input
            className="wts-input"
            type="email"
            dir="ltr"
            placeholder="אימייל *"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        {showNationalId || showCity || showShirtSize ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 10 }}>
            {showNationalId ? (
              <input
                className="wts-input"
                dir="ltr"
                placeholder="תעודת זהות"
                value={nationalId}
                onChange={(e) => setNationalId(e.target.value)}
              />
            ) : null}
            {showCity ? (
              <input
                className="wts-input"
                placeholder="עיר"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
            ) : null}
            {showShirtSize ? (
              <select
                className="wts-input"
                value={shirtSize}
                onChange={(e) => setShirtSize(e.target.value)}
              >
                <option value="">מידת חולצה</option>
                {['XS', 'S', 'M', 'L', 'XL', 'XXL'].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            ) : null}
          </div>
        ) : null}

        {/* DYNAMIC USER-DEFINED CUSTOM FIELDS */}
        {customFields.map((field) => {
          const val = customValues[field.id] || '';
          const reqMark = field.required ? ' *' : '';

          if (field.type === 'textarea') {
            return (
              <div key={field.id}>
                <label className="wts-label" style={{ marginTop: 2 }}>
                  {field.label}{reqMark}
                </label>
                <textarea
                  className="wts-textarea"
                  rows={3}
                  required={field.required}
                  placeholder={field.placeholder || field.label}
                  value={val}
                  onChange={(e) => setCustomVal(field.id, e.target.value)}
                />
              </div>
            );
          }

          if (field.type === 'select') {
            return (
              <div key={field.id}>
                <label className="wts-label" style={{ marginTop: 2 }}>
                  {field.label}{reqMark}
                </label>
                <select
                  className="wts-input"
                  required={field.required}
                  value={val}
                  onChange={(e) => setCustomVal(field.id, e.target.value)}
                >
                  <option value="">{field.placeholder || `בחרו ${field.label}`}</option>
                  {(field.options || []).map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            );
          }

          if (field.type === 'radio') {
            return (
              <div key={field.id} style={{ padding: '6px 2px' }}>
                <div className="wts-label" style={{ marginTop: 0, marginBottom: 6 }}>
                  {field.label}{reqMark}
                </div>
                <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                  {(field.options || []).map((opt) => (
                    <label
                      key={opt}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 14, cursor: 'pointer' }}
                    >
                      <input
                        type="radio"
                        name={`cf-${field.id}`}
                        value={opt}
                        required={field.required}
                        checked={val === opt}
                        onChange={() => setCustomVal(field.id, opt)}
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </div>
            );
          }

          if (field.type === 'checkbox') {
            return (
              <label
                key={field.id}
                style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 600, color: '#100836', cursor: 'pointer', padding: '4px 0' }}
              >
                <input
                  type="checkbox"
                  required={field.required}
                  checked={val === 'yes'}
                  onChange={(e) => setCustomVal(field.id, e.target.checked ? 'yes' : '')}
                />
                <span>{field.label}{reqMark}</span>
              </label>
            );
          }

          return (
            <div key={field.id}>
              <label className="wts-label" style={{ marginTop: 2 }}>
                {field.label}{reqMark}
              </label>
              <input
                className="wts-input"
                type={field.type}
                dir={field.type === 'tel' || field.type === 'email' || field.type === 'number' || field.type === 'date' ? 'ltr' : undefined}
                required={field.required}
                placeholder={field.placeholder || field.label}
                value={val}
                onChange={(e) => setCustomVal(field.id, e.target.value)}
              />
            </div>
          );
        })}

        {showNotes ? (
          <textarea
            className="wts-textarea"
            rows={2}
            placeholder="הערות / שאלות / קבוצת מרחק מועדפת"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        ) : null}

        {error ? (
          <div style={{ color: '#b42318', fontSize: 13.5, fontWeight: 700 }}>{error}</div>
        ) : null}

        <button type="submit" className="wts-btn" disabled={submitting} style={{ padding: '12px 22px', fontSize: 15 }}>
          <Send size={15} /> {submitting ? 'שולח...' : buttonText}
        </button>
      </form>
    </div>
  );
};
