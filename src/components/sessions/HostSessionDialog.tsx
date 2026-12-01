import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../../context/AppContext';
import { SKILL_CATEGORIES } from '../../data/mockData';
import { ProficiencyLevel } from '../../types';
import {
  X,
  Calendar,
  Clock,
  Coins,
  Video,
  MapPin,
  Sparkles,
  GraduationCap,
  CheckCircle2,
} from 'lucide-react';

interface HostSessionDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

const TIME_SLOTS = [
  '10:00 AM - 10:30 AM',
  '12:00 PM - 12:30 PM',
  '2:00 PM - 2:30 PM',
  '4:00 PM - 4:30 PM',
  '6:00 PM - 6:30 PM',
  '8:00 PM - 8:30 PM',
];

const getTomorrowISO = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
};

const formatReadableDate = (isoDate: string) => {
  if (!isoDate) return 'Tomorrow';
  const parsed = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
};

export const HostSessionDialog: React.FC<HostSessionDialogProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { currentUser, hostSession } = useApp();

  const defaultSkill = currentUser.skillsTeaching[0];
  const [skillName, setSkillName] = useState(defaultSkill?.skillName || '');
  const [skillCategory, setSkillCategory] = useState(
    defaultSkill?.category || SKILL_CATEGORIES[0].name
  );
  const [proficiency, setProficiency] = useState<ProficiencyLevel>(
    defaultSkill?.proficiency || 'Intermediate'
  );
  const [dateInput, setDateInput] = useState(getTomorrowISO);
  const [timeSlot, setTimeSlot] = useState('4:00 PM - 4:30 PM');
  const [meetingMode, setMeetingMode] = useState<'Online' | 'On-Campus'>('Online');
  const [meetingLocationOrLink, setMeetingLocationOrLink] = useState('');
  const [learningGoal, setLearningGoal] = useState('');
  const [addToProfileSkills, setAddToProfileSkills] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      const firstSkill = currentUser.skillsTeaching[0];
      if (!skillName && firstSkill) {
        setSkillName(firstSkill.skillName);
        setSkillCategory(firstSkill.category);
        setProficiency(firstSkill.proficiency);
      }
      setError('');
    }
  }, [isOpen, currentUser.skillsTeaching]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const isExistingProfileSkill = currentUser.skillsTeaching.some(
    (s) => s.skillName.trim().toLowerCase() === skillName.trim().toLowerCase()
  );

  const handleSelectPresetSkill = (presetName: string, category: string, level: ProficiencyLevel) => {
    setSkillName(presetName);
    setSkillCategory(category);
    setProficiency(level);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!skillName.trim()) {
      setError('Please enter or select the skill you want to teach.');
      return;
    }

    setIsSubmitting(true);
    try {
      await hostSession({
        skillName: skillName.trim(),
        skillCategory,
        scheduledDate: formatReadableDate(dateInput),
        scheduledTime: timeSlot,
        meetingMode,
        meetingLocationOrLink: meetingLocationOrLink.trim(),
        learningGoal: learningGoal.trim(),
        proficiency,
        addToProfileSkills: !isExistingProfileSkill && addToProfileSkills,
      });

      setLearningGoal('');
      setMeetingLocationOrLink('');
      onSuccess?.();
      onClose();
    } catch {
      setError('Could not publish session right now. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return createPortal(
    <div
      data-lenis-prevent
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in"
    >
      <div
        data-lenis-prevent
        className="bg-white rounded-3xl max-w-lg w-full shadow-elevated border border-[#E2EAE6] relative max-h-[90vh] flex flex-col overflow-hidden"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 z-10 p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          aria-label="Close dialog"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Pinned Header */}
        <div className="flex items-center gap-3.5 px-6 sm:px-8 pt-6 pb-5 border-b border-[#E2EAE6] flex-shrink-0">
          <div className="w-12 h-12 rounded-2xl bg-[#EAF6F0] border border-[#C5E9DC] flex items-center justify-center text-[#16845B] flex-shrink-0">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div className="min-w-0 pr-8">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#16845B] bg-[#EAF6F0] px-2.5 py-0.5 rounded-full inline-block">
              Host a 30m Skill Session
            </span>
            <h3 className="font-heading font-extrabold text-lg text-[#152238] mt-0.5">
              Teach Another Student & Earn 1 Credit
            </h3>
            <p className="text-xs text-[#64748B]">
              Publish an open session slot so campus peers looking to learn can join right away.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div
            data-lenis-prevent
            className="flex-1 overflow-y-auto overscroll-contain px-6 sm:px-8 py-5 space-y-4"
          >
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {error}
            </div>
          )}

          {/* Quick Pick from User's Existing Skills */}
          {currentUser.skillsTeaching.length > 0 && (
            <div>
              <label className="block text-[11px] font-semibold text-[#64748B] uppercase tracking-wider mb-1.5">
                Quick-Pick From Your Skills
              </label>
              <div className="flex flex-wrap gap-1.5">
                {currentUser.skillsTeaching.map((st) => {
                  const selected = st.skillName.toLowerCase() === skillName.trim().toLowerCase();
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => handleSelectPresetSkill(st.skillName, st.category, st.proficiency)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                        selected
                          ? 'bg-[#063F83] text-white border-[#063F83] shadow-sm'
                          : 'bg-[#F7FAF8] text-[#152238] border-[#E2EAE6] hover:border-[#063F83]/40'
                      }`}
                    >
                      {st.skillName}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Skill Title & Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#152238] uppercase tracking-wider mb-1.5">
                Skill / Session Topic
              </label>
              <input
                type="text"
                value={skillName}
                onChange={(e) => setSkillName(e.target.value)}
                placeholder="e.g. React Hooks, Python Pandas, Figma Prototyping"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2EAE6] bg-[#F7FAF8] text-sm text-[#152238] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#063F83]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#152238] uppercase tracking-wider mb-1.5">
                Category
              </label>
              <select
                value={skillCategory}
                onChange={(e) => setSkillCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2EAE6] bg-[#F7FAF8] text-sm text-[#152238] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#063F83]"
              >
                {SKILL_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#152238] uppercase tracking-wider mb-1.5">
                Your Level
              </label>
              <select
                value={proficiency}
                onChange={(e) => setProficiency(e.target.value as ProficiencyLevel)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2EAE6] bg-[#F7FAF8] text-sm text-[#152238] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#063F83]"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
                <option value="Expert">Expert</option>
              </select>
            </div>
          </div>

          {skillName.trim() && !isExistingProfileSkill && (
            <label className="flex items-center gap-2 text-xs text-[#063F83] bg-[#F0F5FA] px-3 py-2 rounded-xl border border-[#DDE9F4] cursor-pointer">
              <input
                type="checkbox"
                checked={addToProfileSkills}
                onChange={(e) => setAddToProfileSkills(e.target.checked)}
                className="rounded border-[#063F83] text-[#063F83] focus:ring-[#063F83]"
              />
              <span className="font-medium">Also add &ldquo;{skillName.trim()}&rdquo; to my public teaching skills</span>
            </label>
          )}

          {/* Date & Time Slot */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#152238] uppercase tracking-wider mb-1.5">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#063F83]" />
                  Session Date
                </span>
              </label>
              <input
                type="date"
                value={dateInput}
                min={new Date().toISOString().split('T')[0]}
                onChange={(e) => setDateInput(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2EAE6] bg-[#F7FAF8] text-sm text-[#152238] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#063F83]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#152238] uppercase tracking-wider mb-1.5">
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#063F83]" />
                  30-Min Time Slot
                </span>
              </label>
              <select
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2EAE6] bg-[#F7FAF8] text-sm text-[#152238] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#063F83]"
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Format Toggle */}
          <div>
            <label className="block text-xs font-semibold text-[#152238] uppercase tracking-wider mb-1.5">
              Meeting Format
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setMeetingMode('Online')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold border transition-all ${
                  meetingMode === 'Online'
                    ? 'bg-[#063F83] text-white border-[#063F83] shadow-sm'
                    : 'bg-[#F7FAF8] text-[#152238] border-[#E2EAE6] hover:bg-white'
                }`}
              >
                <Video className="w-4 h-4" />
                <span>Online Video</span>
              </button>
              <button
                type="button"
                onClick={() => setMeetingMode('On-Campus')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold border transition-all ${
                  meetingMode === 'On-Campus'
                    ? 'bg-[#063F83] text-white border-[#063F83] shadow-sm'
                    : 'bg-[#F7FAF8] text-[#152238] border-[#E2EAE6] hover:bg-white'
                }`}
              >
                <MapPin className="w-4 h-4" />
                <span>On-Campus</span>
              </button>
            </div>
          </div>

          {/* Optional Link or Campus Room */}
          <div>
            <label className="block text-xs font-semibold text-[#152238] uppercase tracking-wider mb-1.5">
              {meetingMode === 'Online'
                ? 'Meeting Link (optional)'
                : 'Campus Meeting Location'}
            </label>
            <input
              type="text"
              value={meetingLocationOrLink}
              onChange={(e) => setMeetingLocationOrLink(e.target.value)}
              placeholder={
                meetingMode === 'Online'
                  ? 'Leave blank to auto-generate a Google Meet link'
                  : 'e.g. Main Library Study Room 2B or Student Union'
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2EAE6] bg-[#F7FAF8] text-sm text-[#152238] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#063F83]"
            />
          </div>

          {/* What Students Will Learn */}
          <div>
            <label className="block text-xs font-semibold text-[#152238] uppercase tracking-wider mb-1.5">
              What You&apos;ll Cover (Session Overview)
            </label>
            <textarea
              rows={2}
              value={learningGoal}
              onChange={(e) => setLearningGoal(e.target.value)}
              placeholder="Briefly describe what students will learn or practice in this 30-minute session..."
              className="w-full px-3.5 py-2 rounded-xl border border-[#E2EAE6] bg-[#F7FAF8] text-sm text-[#152238] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#063F83]"
            />
          </div>

          {/* Credit Reward Notice */}
          <div className="p-3.5 rounded-2xl bg-[#EAF6F0] border border-[#C5E9DC] flex items-start gap-3">
            <Coins className="w-5 h-5 text-[#16845B] flex-shrink-0 mt-0.5" />
            <div className="text-xs text-[#063F83]">
              <div className="font-bold flex items-center gap-1">
                <span>Earn +1 Credit Upon Completion</span>
                <CheckCircle2 className="w-3.5 h-3.5 text-[#16845B]" />
              </div>
              <p className="text-[#64748B] text-[11px] mt-0.5 leading-relaxed">
                When a student joins your hosted session, 1 credit is held in escrow and released straight to your wallet after both of you confirm completion.
              </p>
            </div>
          </div>

          </div>

          {/* Pinned Footer Submit */}
          <div className="px-6 sm:px-8 py-4 border-t border-[#E2EAE6] bg-[#F7FAF8]/70 flex items-center justify-end gap-2.5 flex-shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-bold text-[#64748B] hover:bg-slate-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-[#16845B] hover:bg-[#126b4a] shadow-sm transition-all inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>{isSubmitting ? 'Publishing...' : 'Publish Hosted Session'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
