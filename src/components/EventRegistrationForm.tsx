import React, { useState } from 'react';
import { CheckCircle2, Send } from 'lucide-react';

interface Props {
  eventName: string;
  eventDate?: string;
  heading?: string;
  buttonText?: string;
  showNationalId?: boolean;
  showCity?: boolean;
  showShirtSize?: boolean;
  showNotes?: boolean;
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
}) => {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [city, setCity] = useState('');
  const [shirtSize, setShirtSize] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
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
          borderRadius: 18,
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
        borderRadius: 18,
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
        {showNotes ? (
          <textarea
            className="wts-input"
            rows={3}
            placeholder="הערות / שאלות לצוות המאמנים"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        ) : null}
        {error ? <div style={{ color: '#b42318', fontWeight: 700, fontSize: 13 }}>{error}</div> : null}
        <button type="submit" className="wts-btn" disabled={submitting} style={{ padding: '13px 20px' }}>
          <Send size={16} />
          {submitting ? 'שולח...' : buttonText}
        </button>
      </form>
    </div>
  );
};
