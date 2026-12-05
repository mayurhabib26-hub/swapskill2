import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { Coins, Plus, Video, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { SKILL_CATEGORIES } from '../../data/mockData';
import { SESSION_DURATIONS, sessionCreditCost, sessionDateInput, sessionStart, type SessionDuration } from '../../lib/credits';
import { findTeachingSkill, HOST_LEVELS, validateHostedSession, type HostLevel } from '../../lib/hostedSessions';

interface HostSessionDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

const fieldClass = 'mt-1 block w-full rounded-xl border border-[#E2EAE6] bg-[#F7FAF8] px-3 py-2.5 text-sm font-normal text-[#152238] focus:outline-none focus:ring-2 focus:ring-[#063F83]';

export function HostSessionDialog({ isOpen, ...props }: HostSessionDialogProps) {
  return isOpen ? <HostSessionForm {...props} /> : null;
}

function HostSessionForm({ onClose }: Omit<HostSessionDialogProps, 'isOpen'>) {
  const { currentUser, hostSession } = useApp();
  const navigate = useNavigate();
  const [skillName, setSkillName] = useState(currentUser.skillsTeaching[0]?.skillName || '');
  const [skillCategory, setSkillCategory] = useState(currentUser.skillsTeaching[0]?.category || SKILL_CATEGORIES[0].name);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [topics, setTopics] = useState('');
  const [skillLevel, setSkillLevel] = useState<HostLevel>('Beginner');
  const [durationMinutes, setDurationMinutes] = useState<SessionDuration>(30);
  const [slots, setSlots] = useState(() => [{ id: 0, date: sessionDateInput(1), time: '16:00' }]);
  const [nextSlotId, setNextSlotId] = useState(1);
  const [meetingLocationOrLink, setMeetingLocationOrLink] = useState('');
  const [addToProfileSkills, setAddToProfileSkills] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const publishing = useRef(false);
  const newSkill = !findTeachingSkill(currentUser.skillsTeaching, skillName, skillCategory);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);

  const addSlot = () => {
    setSlots((prev) => [...prev, { id: nextSlotId, date: '', time: '' }]);
    setNextSlotId(nextSlotId + 1);
  };

  const updateSlot = (id: number, field: 'date' | 'time', value: string) => {
    setSlots((prev) => prev.map((slot) => slot.id === id ? { ...slot, [field]: value } : slot));
  };

  const publish = async (event: FormEvent) => {
    event.preventDefault();
    if (publishing.current) return;
    setError('');
    const startsAt = slots.map(({ date, time }) => {
      const start = sessionStart(date, time);
      return Number.isFinite(start.getTime()) && start.toTimeString().slice(0, 5) === time ? start.toISOString() : '';
    });
    const { input, error: validationError } = validateHostedSession({
      skillName,
      skillCategory,
      title,
      description,
      topics: topics.split(/[,\n]+/).map((topic) => topic.trim()).filter(Boolean),
      skillLevel,
      durationMinutes,
      startsAt,
      meetingLocationOrLink,
      addToProfileSkills: newSkill && addToProfileSkills,
    });
    if (!input) return setError(validationError);

    publishing.current = true;
    setSubmitting(true);
    try {
      const offeringId = await hostSession(input);
      navigate(`/explore?published=${encodeURIComponent(offeringId)}`, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not publish the session.');
    } finally {
      publishing.current = false;
      setSubmitting(false);
    }
  };

  return createPortal(
    <div data-lenis-prevent className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={(event) => { if (!submitting && event.target === event.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-labelledby="host-session-title"
        className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-[#E2EAE6] bg-white shadow-elevated">
        <div className="flex items-center justify-between border-b border-[#E2EAE6] px-6 py-4">
          <h2 id="host-session-title" className="font-heading text-xl font-extrabold text-[#152238]">Create session</h2>
          <button type="button" aria-label="Close" disabled={submitting} onClick={onClose} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>
        <form onSubmit={publish} className="flex min-h-0 flex-col">
          <div data-lenis-prevent className="space-y-4 overflow-y-auto overscroll-contain px-6 py-5 text-xs font-semibold text-[#152238]">
            <label className="block">
              Skill you’ll teach
              <input className={fieldClass} placeholder="React Development" list="host-profile-skills" required maxLength={120} value={skillName}
                onChange={(event) => {
                  const value = event.target.value;
                  setSkillName(value);
                  const skill = currentUser.skillsTeaching.find((item) => item.skillName === value);
                  if (skill) setSkillCategory(skill.category);
                }} />
              <datalist id="host-profile-skills">
                {currentUser.skillsTeaching.map((skill) => <option key={skill.id} value={skill.skillName} />)}
              </datalist>
            </label>
            <label className="block">
              Session title
              <input className={fieldClass} placeholder="Build your first React app" required maxLength={120} value={title} onChange={(event) => setTitle(event.target.value)} />
            </label>
            <label className="block">
              Description
              <textarea className={fieldClass} rows={2} required maxLength={2000} value={description} onChange={(event) => setDescription(event.target.value)} />
            </label>
            <label className="block">
              Topics covered
              <textarea className={fieldClass} rows={2} required maxLength={1200} placeholder="Components, props, state" value={topics} onChange={(event) => setTopics(event.target.value)} />
            </label>
            <div className="grid gap-3 sm:grid-cols-3">
              <label>Category
                <select className={fieldClass} value={skillCategory} onChange={(event) => setSkillCategory(event.target.value)}>
                  {SKILL_CATEGORIES.map((category) => <option key={category.id} value={category.name}>{category.name}</option>)}
                </select>
              </label>
              <label>Skill level
                <select className={fieldClass} value={skillLevel} onChange={(event) => setSkillLevel(event.target.value as HostLevel)}>
                  {HOST_LEVELS.map((level) => <option key={level}>{level}</option>)}
                </select>
              </label>
              <label>Duration
                <select className={fieldClass} value={durationMinutes} onChange={(event) => setDurationMinutes(Number(event.target.value) as SessionDuration)}>
                  {SESSION_DURATIONS.map((duration) => <option key={duration} value={duration}>{duration} minutes</option>)}
                </select>
              </label>
            </div>

            <fieldset className="space-y-2 rounded-xl border border-[#E2EAE6] p-3">
              <legend className="px-1">Available time slots</legend>
              <p className="font-normal text-slate-500">Enter times in your local time zone.</p>
              {slots.map((slot, index) => (
                <div key={slot.id} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-end gap-2">
                  <label>Date <span className="sr-only">for slot {index + 1}</span>
                    <input type="date" className={fieldClass} min={sessionDateInput()} required value={slot.date} onChange={(event) => updateSlot(slot.id, 'date', event.target.value)} />
                  </label>
                  <label>Start time <span className="sr-only">for slot {index + 1}</span>
                    <input type="time" className={fieldClass} required value={slot.time} onChange={(event) => updateSlot(slot.id, 'time', event.target.value)} />
                  </label>
                  {slots.length > 1 && <button type="button" aria-label={`Remove slot ${index + 1}`} className="rounded-lg p-2.5 text-slate-500 hover:bg-rose-50"
                    onClick={() => setSlots((prev) => prev.filter((item) => item.id !== slot.id))}><X className="h-4 w-4" /></button>}
                </div>
              ))}
              <button type="button" disabled={slots.length >= 12} onClick={addSlot} className="inline-flex items-center gap-1 rounded-lg py-2 font-bold text-[#063F83] hover:underline disabled:opacity-50">
                <Plus className="h-4 w-4" /> Add a time slot
              </button>
            </fieldset>

            <div className="rounded-xl border border-[#E2EAE6] p-3">
              <p className="flex items-center gap-2"><Video className="h-4 w-4 text-[#16845B]" /> Meeting method: Google Meet</p>
              <label className="mt-3 block">
                Google Meet link
                <input type="url" className={fieldClass} placeholder="https://meet.google.com/abc-defg-hij" required value={meetingLocationOrLink} onChange={(event) => setMeetingLocationOrLink(event.target.value)} />
              </label>
              <p className="mt-2 font-normal text-slate-600">
                <a href="https://meet.google.com/" target="_blank" rel="noreferrer" className="font-bold text-[#063F83] underline">Open Google Meet</a> to create your link. The learner gets it after you accept the request.
              </p>
            </div>
            {newSkill && skillName.trim() && <label className="flex items-center gap-2">
              <input type="checkbox" checked={addToProfileSkills} onChange={(event) => setAddToProfileSkills(event.target.checked)} />
              Add this skill to my profile
            </label>}
          </div>
          <div className="space-y-3 border-t border-[#E2EAE6] bg-[#F7FAF8] px-6 py-4">
            {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-xs font-semibold text-[#063F83]"><Coins className="h-4 w-4" /> {sessionCreditCost(durationMinutes)} credits per completed lesson</span>
              <button disabled={submitting} className="rounded-xl bg-[#16845B] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#126b4a] disabled:opacity-60">
                {submitting ? 'Publishing…' : 'Publish session'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
