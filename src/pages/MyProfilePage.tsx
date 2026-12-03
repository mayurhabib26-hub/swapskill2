import { useRef, useState, type FormEvent } from 'react';
import { BookOpen, Camera, GraduationCap, Plus, Save, Trash2, UserRound } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { useApp } from '../context/AppContext';
import { SKILL_CATEGORIES } from '../data/mockData';
import type { ProficiencyLevel, User } from '../types';

type ProfileFields = Pick<User, 'name' | 'university' | 'major' | 'year' | 'bio' | 'avatar' | 'skillsTeaching' | 'skillsLearning'>;
type SkillRow = { id: string; skillName: string; category: string; proficiency?: ProficiencyLevel };

const academicYears = [
  'Freshman (1st Year)', 'Sophomore (2nd Year)', 'Junior (3rd Year)', 'Senior (4th Year)', 'Graduate Student',
];
const proficiencyLevels: ProficiencyLevel[] = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];
const imageTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif'];
const fieldClass = 'mt-1.5 block w-full rounded-xl border border-[#D5E6DE] bg-[#F7FAF8] px-3 py-2.5 text-sm font-normal text-[#152238] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#137453]';

function SkillList({ teaching = false, skills, onAdd, onRemove }: {
  teaching?: boolean;
  skills: SkillRow[];
  onAdd: (name: string, category: string, level: ProficiencyLevel) => void;
  onRemove: (id: string) => void;
}) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState(SKILL_CATEGORIES[0].name);
  const [level, setLevel] = useState<ProficiencyLevel>('Intermediate');
  const nameInput = useRef<HTMLInputElement>(null);
  const add = () => {
    if (!name.trim()) return;
    onAdd(name.trim(), category, level);
    setName('');
    setAdding(false);
  };
  const Icon = teaching ? GraduationCap : BookOpen;
  const heading = teaching ? 'I teach' : 'I want to learn';

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-bold text-[#152238]">
          <Icon aria-hidden="true" className="h-4 w-4 text-[#137453]" /> {heading}
        </h3>
        <button type="button" aria-expanded={adding} onClick={() => {
          setAdding(!adding);
          if (!adding) requestAnimationFrame(() => nameInput.current?.focus());
        }} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold text-[#0C5B41] hover:bg-[#EDF5F0]">
          {!adding && <Plus aria-hidden="true" className="h-4 w-4" />}{adding ? 'Cancel' : 'Add skill'}
        </button>
      </div>

      {skills.length ? (
        <ul className="divide-y divide-[#EAF0ED] overflow-hidden rounded-xl border border-[#E2EAE6]">
          {skills.map((skill) => (
            <li key={skill.id} className="flex items-center justify-between gap-2 px-3 py-2.5">
              <div className="min-w-0">
                <p className="break-words text-sm font-semibold text-[#152238]">{skill.skillName}</p>
                <p className="break-words text-xs text-[#51647B]">{[skill.category, skill.proficiency].filter(Boolean).join(' · ')}</p>
              </div>
              <button type="button" aria-label={`Remove ${skill.skillName}`} onClick={() => onRemove(skill.id)}
                className="shrink-0 rounded-lg p-2 text-[#51647B] hover:bg-rose-50 hover:text-rose-700">
                <Trash2 aria-hidden="true" className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      ) : <p className="text-sm text-[#51647B]">No skills added yet.</p>}

      {adding && (
        <div className="space-y-3 rounded-xl border border-[#D5E6DE] bg-[#F0F6F3] p-3">
          <label className="block text-sm font-semibold text-[#152238]">
            Skill name
            <input ref={nameInput} className={fieldClass} value={name} placeholder={teaching ? 'e.g. React' : 'e.g. Photography'}
              onChange={(event) => setName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.nativeEvent.isComposing) { event.preventDefault(); add(); }
              }} />
          </label>
          <div className={`grid gap-2.5 ${teaching ? 'sm:grid-cols-2' : ''}`}>
            <label className="min-w-0 text-sm font-semibold text-[#152238]">
              Category
              <select className={fieldClass} value={category} onChange={(event) => setCategory(event.target.value)}>
                {SKILL_CATEGORIES.map((item) => <option key={item.id}>{item.name}</option>)}
              </select>
            </label>
            {teaching && (
              <label className="min-w-0 text-sm font-semibold text-[#152238]">
                Level
                <select className={fieldClass} value={level} onChange={(event) => setLevel(event.target.value as ProficiencyLevel)}>
                  {proficiencyLevels.map((option) => <option key={option}>{option}</option>)}
                </select>
              </label>
            )}
          </div>
          <button type="button" disabled={!name.trim()} onClick={add}
            className="rounded-lg bg-[#137453] px-3 py-2 text-xs font-bold text-white hover:bg-[#0D5D42] disabled:opacity-50">
            Add to profile
          </button>
        </div>
      )}
    </section>
  );
}

export function MyProfilePage() {
  const { currentUser, updateCurrentUserProfile, addToast } = useApp();
  const [edits, setEdits] = useState<Partial<ProfileFields>>({});
  const [saving, setSaving] = useState(false);
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [photoName, setPhotoName] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);
  const profile = { ...currentUser, ...edits };
  const changed = Object.keys(edits).length > 0;
  const selectedYear = profile.year || '';
  const edit = <K extends keyof ProfileFields>(field: K, value: ProfileFields[K]) => {
    setEdits((previous) => ({ ...previous, [field]: value }));
  };

  const choosePhoto = async (file?: File) => {
    if (!file || processingPhoto || saving) return;
    if (!imageTypes.includes(file.type) || file.size > 15 * 1024 * 1024) {
      addToast('Could not select photo', 'Choose a PNG, JPG, WebP, or GIF up to 15 MB.', 'error');
      return;
    }
    setProcessingPhoto(true);
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 400;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Photo preview unavailable.');
      const crop = Math.min(image.naturalWidth, image.naturalHeight);
      const left = (image.naturalWidth - crop) / 2;
      const top = (image.naturalHeight - crop) / 2;
      context.drawImage(image, left, top, crop, crop, 0, 0, canvas.width, canvas.height);
      edit('avatar', canvas.toDataURL('image/jpeg', 0.88));
      setPhotoName(file.name);
    } catch {
      addToast('Could not open photo', 'Choose a different image and try again.', 'error');
    } finally {
      URL.revokeObjectURL(url);
      setProcessingPhoto(false);
    }
  };

  const revertPhoto = () => {
    setEdits(({ avatar: _avatar, ...otherEdits }) => otherEdits);
    setPhotoName('');
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!changed || saving || processingPhoto || !profile.name.trim()) return;
    setSaving(true);
    try {
      await updateCurrentUserProfile({ ...edits, ...(edits.name !== undefined && { name: edits.name.trim() }) });
      setEdits({});
      setPhotoName('');
    } catch {
      // The app shows the save error. Keep the draft available to retry.
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell pageTitle="My Profile" showSkillSearch={false}>
      <form onSubmit={save} className="space-y-6">
        <header className="rounded-3xl border border-[#D5E6DE] bg-gradient-to-br from-[#E9F4EE] to-[#F0F5FA] px-5 py-6 sm:px-7 sm:py-7">
          <h1 className="font-heading text-3xl font-extrabold tracking-tight text-[#152238] sm:text-4xl">My Profile</h1>
          <p className="mt-1.5 text-sm text-[#435970]">Other members can see the profile details and skills you share here.</p>
        </header>

        <fieldset disabled={saving} className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <section aria-labelledby="profile-details" className="min-w-0 space-y-5 rounded-2xl border border-[#DCE9E3] bg-white p-5 shadow-soft sm:p-6">
            <h2 id="profile-details" className="font-heading text-lg font-extrabold text-[#152238]">Profile details</h2>
            <div className="flex min-w-0 items-center gap-3 rounded-xl border border-[#E2EAE6] bg-[#F5F9F7] p-3 sm:gap-4 sm:p-4"
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                void choosePhoto(event.dataTransfer.files[0]);
              }}>
              {profile.avatar
                ? <img src={profile.avatar} alt="Profile photo preview" className="h-16 w-16 shrink-0 rounded-2xl object-cover sm:h-20 sm:w-20" />
                : <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#DFEFE7] text-[#137453] sm:h-20 sm:w-20">
                  <UserRound aria-hidden="true" className="h-7 w-7" />
                </span>}
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="text-sm font-bold text-[#152238]">Profile photo</p>
                <input ref={fileInput} type="file" accept={imageTypes.join(',')} className="hidden" aria-label="Choose a profile photo"
                  onChange={(event) => {
                    const file = event.currentTarget.files?.[0];
                    event.currentTarget.value = '';
                    void choosePhoto(file);
                  }} />
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <button type="button" disabled={processingPhoto} onClick={() => fileInput.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#E4F1EA] px-2.5 py-2 text-xs font-bold text-[#0C5B41] hover:bg-[#D6EAE0] disabled:opacity-60">
                    <Camera aria-hidden="true" className="h-4 w-4" /> {processingPhoto ? 'Preparing photo…' : profile.avatar ? 'Change photo' : 'Add photo'}
                  </button>
                  {photoName && <button type="button" onClick={revertPhoto} className="text-xs font-semibold text-[#51647B] hover:underline">Undo</button>}
                </div>
                <p className="truncate text-xs text-[#51647B]" title={photoName || undefined}>
                  {photoName || 'PNG, JPG, WebP, or GIF up to 15 MB'}
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-semibold text-[#152238]">
                Display name
                <input required className={fieldClass} value={profile.name} onChange={(event) => edit('name', event.target.value)} />
              </label>
              <label className="text-sm font-semibold text-[#152238]">
                University or college
                <input className={fieldClass} value={profile.university} onChange={(event) => edit('university', event.target.value)} />
              </label>
              <label className="text-sm font-semibold text-[#152238]">
                Major or department
                <input className={fieldClass} value={profile.major} onChange={(event) => edit('major', event.target.value)} />
              </label>
              <label className="text-sm font-semibold text-[#152238]">
                Academic year
                <select className={fieldClass} value={selectedYear} onChange={(event) => edit('year', event.target.value)}>
                  <option value="">Select a year</option>
                  {selectedYear && !academicYears.includes(selectedYear) && <option>{selectedYear}</option>}
                  {academicYears.map((item) => <option key={item}>{item}</option>)}
                </select>
              </label>
              <label className="text-sm font-semibold text-[#152238] sm:col-span-2">
                Bio
                <textarea className={fieldClass} rows={3} value={profile.bio}
                  placeholder="What do you enjoy teaching or learning?" onChange={(event) => edit('bio', event.target.value)} />
              </label>
            </div>
          </section>

          <section aria-labelledby="profile-skills" className="min-w-0 space-y-5 rounded-2xl border border-[#DCE9E3] bg-white p-5 shadow-soft sm:p-6">
            <h2 id="profile-skills" className="font-heading text-lg font-extrabold text-[#152238]">My skills</h2>
            <SkillList teaching skills={profile.skillsTeaching}
              onAdd={(skillName, category, proficiency) => edit('skillsTeaching', [...profile.skillsTeaching, {
                id: 'ts_' + Date.now(), skillName, category, proficiency, description: '', sessionCount: 0,
              }])}
              onRemove={(id) => edit('skillsTeaching', profile.skillsTeaching.filter((item) => item.id !== id))} />
            <div className="border-t border-[#E2EAE6] pt-5">
              <SkillList skills={profile.skillsLearning}
                onAdd={(skillName, category) => edit('skillsLearning', [...profile.skillsLearning, {
                  id: 'ls_' + Date.now(), skillName, category, targetLevel: 'Intermediate', goalDescription: '',
                }])}
                onRemove={(id) => edit('skillsLearning', profile.skillsLearning.filter((item) => item.id !== id))} />
            </div>
          </section>
        </fieldset>

        <footer className="sticky bottom-2 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D5E6DE] bg-white/95 px-3 py-2.5 shadow-card backdrop-blur sm:px-4">
          <span role="status" className="text-xs font-semibold text-[#51647B]">{changed && !saving ? 'Unsaved changes' : ''}</span>
          <button type="submit" disabled={!changed || saving || processingPhoto || !profile.name.trim()}
            className="ml-auto inline-flex items-center gap-2 rounded-xl bg-[#137453] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#0D5D42] disabled:bg-[#E6EFEB] disabled:text-[#516C61]">
            <Save aria-hidden="true" className="h-4 w-4" /> {saving ? 'Saving…' : 'Save changes'}
          </button>
        </footer>
      </form>
    </AppShell>
  );
}
