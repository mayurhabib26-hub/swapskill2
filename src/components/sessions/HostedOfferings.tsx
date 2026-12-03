import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { sessionCreditCost } from '../../lib/credits';
import { hostedOfferingId, sessionDateTime } from '../../lib/hostedSessions';
import type { Session } from '../../types';

export function HostedOfferings({ slots, featured }: { slots: Session[]; featured?: string | null }) {
  const groups = new Map<string, Session[]>();
  for (const slot of [...slots].sort((a, b) => (a.startsAt || '').localeCompare(b.startsAt || ''))) {
    const id = hostedOfferingId(slot);
    const offering = groups.get(id);
    if (offering) offering.push(slot);
    else groups.set(id, [slot]);
  }
  const offerings = [...groups].sort(([a], [b]) => Number(b === featured) - Number(a === featured));
  return (
    <section className="space-y-4">
      <h2 className="font-heading text-lg font-extrabold text-[#152238]">Available sessions</h2>
      {offerings.length
        ? <div className="grid gap-4 md:grid-cols-2">{offerings.map(([id, options]) => <Offering key={id} slots={options} />)}</div>
        : <p className="rounded-2xl border border-[#E2EAE6] bg-white p-5 text-sm text-[#64748B]">No published time slots are available right now.</p>}
    </section>
  );
}

function Offering({ slots }: { slots: Session[] }) {
  const { currentUser, requestHostedSlot } = useApp();
  const navigate = useNavigate();
  const [slotId, setSlotId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const lesson = slots[0];
  const selected = slots.find((slot) => slot.id === slotId);
  const cost = sessionCreditCost(lesson.durationMinutes);
  const canAfford = currentUser.creditsAvailable >= cost;

  const request = async () => {
    if (!selected || !canAfford || submitting) return;
    setSubmitting(true);
    if (await requestHostedSlot(selected.id)) navigate('/sessions?tab=requests');
    else setSubmitting(false);
  };

  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-[#E2EAE6] bg-white p-5 shadow-card">
      <div>
        <h3 className="font-heading text-base font-extrabold text-[#152238]">{lesson.title || lesson.skillName}</h3>
        <p className="text-xs font-semibold text-[#063F83]">
          {[lesson.title && lesson.skillName, lesson.skillLevel, `${lesson.durationMinutes} minutes`, `${cost} credits`].filter(Boolean).join(' · ')}
        </p>
      </div>
      {(lesson.description || lesson.learningGoal) && <p className="whitespace-pre-wrap text-sm text-[#64748B]">{lesson.description || lesson.learningGoal}</p>}
      {!!lesson.topics?.length && <ul aria-label="Topics covered" className="flex flex-wrap gap-1.5">
        {lesson.topics.map((topic, index) => <li key={index} className="rounded-lg bg-[#EAF6F0] px-2 py-1 text-xs text-[#063F83]">{topic}</li>)}
      </ul>}
      {lesson.teacherId !== currentUser.id && (
        <div className="mt-auto flex flex-col gap-2 pt-2">
          <label className="text-xs font-bold text-[#152238]">
            Choose a time slot
            <select value={selected ? slotId : ''} disabled={submitting} onChange={(event) => setSlotId(event.target.value)}
              className="mt-1 block w-full rounded-xl border border-[#E2EAE6] bg-[#F7FAF8] px-3 py-2 text-sm font-normal">
              <option value="">Select a date and time</option>
              {slots.map((slot) => <option key={slot.id} value={slot.id}>{sessionDateTime(slot)}</option>)}
            </select>
          </label>
          <p className={`text-xs ${canAfford ? 'text-[#64748B]' : 'text-rose-700'}`}>
            {canAfford ? `${cost} credits will be held while the teacher reviews your request.` : `You need ${cost - currentUser.creditsAvailable} more credits.`}
          </p>
          <button type="button" disabled={!selected || !canAfford || submitting} onClick={request}
            className="self-start rounded-xl bg-[#063F83] px-4 py-2 text-xs font-bold text-white hover:bg-[#082B50] disabled:opacity-50">
            {submitting ? 'Sending…' : 'Request Session'}
          </button>
        </div>
      )}
    </article>
  );
}
