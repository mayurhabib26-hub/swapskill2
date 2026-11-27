import React, { useState, useRef } from 'react';
import { AppShell } from '../components/layout/AppShell';
import { useApp } from '../context/AppContext';
import {
  User,
  GraduationCap,
  BookOpen,
  Calendar,
  Sparkles,
  Save,
  Plus,
  Trash2,
  CheckCircle2,
  ShieldCheck,
  Globe,
  UploadCloud,
  Camera,
  X,
  Image as ImageIcon,
} from 'lucide-react';
import { SKILL_CATEGORIES } from '../data/mockData';

export const MyProfilePage: React.FC = () => {
  const { currentUser, updateCurrentUserProfile, addToast } = useApp();

  const [name, setName] = useState(currentUser.name);
  const [university, setUniversity] = useState(currentUser.university);
  const [major, setMajor] = useState(currentUser.major);
  const [year, setYear] = useState(currentUser.year || 'Junior (3rd Year)');
  const [bio, setBio] = useState(currentUser.bio);
  const [avatar, setAvatar] = useState(currentUser.avatar);
  const [isSaving, setIsSaving] = useState(false);

  // Avatar Upload & Drag-and-Drop state
  const [isDragging, setIsDragging] = useState(false);
  const [uploadFileName, setUploadFileName] = useState<string | null>(null);
  const [isCustomUploaded, setIsCustomUploaded] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync form state when currentUser updates (e.g. from MongoDB live fetch)
  React.useEffect(() => {
    if (!isCustomUploaded) {
      setName(currentUser.name);
      setUniversity(currentUser.university);
      setMajor(currentUser.major);
      setYear(currentUser.year || 'Junior (3rd Year)');
      setBio(currentUser.bio);
      setAvatar(currentUser.avatar);
      setTeachingSkills(currentUser.skillsTeaching);
      setLearningSkills(currentUser.skillsLearning);
    }
  }, [currentUser, isCustomUploaded]);

  // Teaching skills state
  const [teachingSkills, setTeachingSkills] = useState(currentUser.skillsTeaching);
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillCategory, setNewSkillCategory] = useState('Programming');
  const [newSkillProficiency, setNewSkillProficiency] = useState<'Beginner' | 'Intermediate' | 'Advanced' | 'Expert'>('Intermediate');

  // Learning skills state
  const [learningSkills, setLearningSkills] = useState(currentUser.skillsLearning);
  const [newLearnName, setNewLearnName] = useState('');
  const [newLearnCategory, setNewLearnCategory] = useState('UI/UX Design');

  // Process & compress uploaded image using HTML Canvas
  const processImageFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      addToast('Invalid File Format', 'Please upload a valid image file (PNG, JPG, WEBP, or GIF).', 'error');
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      addToast('File Too Large', 'Please select an image smaller than 15MB.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        // Center crop to a crisp 400x400 square for optimal profile rendering
        const canvas = document.createElement('canvas');
        const size = 400;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const minDim = Math.min(img.width, img.height);
        const startX = (img.width - minDim) / 2;
        const startY = (img.height - minDim) / 2;

        ctx.drawImage(img, startX, startY, minDim, minDim, 0, 0, size, size);

        const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.88);
        setAvatar(compressedDataUrl);
        setUploadFileName(file.name);
        setIsCustomUploaded(true);
        addToast(
          'Photo selected!',
          'Preview updated. Click "Save Profile Changes" to save it to your account.',
          'info'
        );
      };
      img.onerror = () => {
        addToast('Upload Error', 'Could not process the selected image.', 'error');
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processImageFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processImageFile(e.target.files[0]);
    }
  };

  const handleResetToOriginal = () => {
    setAvatar(currentUser.avatar);
    setUploadFileName(null);
    setIsCustomUploaded(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
    addToast('Photo reset', 'Reverted back to your previously saved profile photo.', 'info');
  };

  const handleAddTeachSkill = () => {
    if (!newSkillName.trim()) return;
    setTeachingSkills([
      ...teachingSkills,
      {
        id: 'ts_' + Date.now(),
        skillName: newSkillName.trim(),
        category: newSkillCategory,
        proficiency: newSkillProficiency,
        description: 'New skill offering prepared for 30m peer exchange.',
        sessionCount: 0,
      },
    ]);
    setNewSkillName('');
  };

  const handleRemoveTeachSkill = (id: string) => {
    setTeachingSkills(teachingSkills.filter((s) => s.id !== id));
  };

  const handleAddLearnSkill = () => {
    if (!newLearnName.trim()) return;
    setLearningSkills([
      ...learningSkills,
      {
        id: 'ls_' + Date.now(),
        skillName: newLearnName.trim(),
        category: newLearnCategory,
        targetLevel: 'Intermediate',
        goalDescription: 'Eager to learn from experienced peers.',
      },
    ]);
    setNewLearnName('');
  };

  const handleRemoveLearnSkill = (id: string) => {
    setLearningSkills(learningSkills.filter((s) => s.id !== id));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await updateCurrentUserProfile({
        name,
        university,
        major,
        year,
        bio,
        avatar,
        skillsTeaching: teachingSkills,
        skillsLearning: learningSkills,
      });
      setIsCustomUploaded(false);
      setUploadFileName(null);
    } catch (err) {
      console.error('Failed to save profile changes:', err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AppShell pageTitle="My Profile">
      <form onSubmit={handleSave} className="space-y-6">
        {/* Header with Save Button */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E2EAE6] shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold text-[#063F83] bg-[#EAF6F0] border border-[#C5E9DC] mb-2">
              <User className="w-3.5 h-3.5 text-[#16845B]" />
              <span>Public Student Profile</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#152238] tracking-tight">
              Edit Your Profile & Skills
            </h1>
            <p className="mt-1 text-sm text-[#64748B]">
              Keep your major, bio, and skill offerings updated so campus peers can discover you.
            </p>
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold text-xs sm:text-sm text-white bg-[#063F83] hover:bg-[#082B50] shadow-sm disabled:opacity-60 transition-all cursor-pointer"
          >
            <Save className={`w-4 h-4 ${isSaving ? 'animate-spin' : ''}`} />
            <span>{isSaving ? 'Saving to Database...' : 'Save Profile Changes'}</span>
          </button>
        </div>

        {/* Basic Info */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E2EAE6] shadow-card space-y-6">
          <h3 className="font-heading font-bold text-base text-[#152238]">
            Basic Information
          </h3>

          {/* Profile Photo Pick & Drop Zone */}
          <div className="pb-4 border-b border-[#F1F5F3]">
            <label className="block text-xs font-semibold text-[#152238] uppercase tracking-wider mb-3">
              Profile Photo
            </label>

            <div className="flex flex-col sm:flex-row items-center gap-6">
              {/* Avatar Preview */}
              <div className="relative group flex-shrink-0">
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl overflow-hidden ring-4 ring-[#EAF6F0] shadow-card bg-slate-100 flex items-center justify-center relative">
                  {avatar ? (
                    <img
                      src={avatar}
                      alt={name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-12 h-12 text-slate-300" />
                  )}
                  {/* Hover Overlay Button */}
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute inset-0 bg-[#063F83]/70 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white cursor-pointer"
                  >
                    <Camera className="w-6 h-6 mb-1" />
                    <span className="text-[10px] font-bold">Pick Photo</span>
                  </div>
                </div>

                {isCustomUploaded && (
                  <span
                    className="absolute -top-1.5 -right-1.5 bg-[#16845B] text-white p-1 rounded-full shadow-md"
                    title="New photo ready to save"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                  </span>
                )}
              </div>

              {/* Drag and Drop Zone */}
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`flex-1 w-full border-2 border-dashed rounded-3xl p-6 text-center cursor-pointer transition-all ${
                  isDragging
                    ? 'border-[#063F83] bg-[#EAF6F0] scale-[1.01] shadow-elevated'
                    : 'border-[#C5E9DC] hover:border-[#063F83]/50 bg-[#F7FAF8] hover:bg-white'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png, image/jpeg, image/jpg, image/webp, image/gif"
                  onChange={handleFileInputChange}
                  className="hidden"
                />

                <div className="flex flex-col items-center justify-center pointer-events-none">
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-2.5 transition-colors ${
                      isDragging ? 'bg-[#063F83] text-white' : 'bg-[#EAF6F0] text-[#063F83]'
                    }`}
                  >
                    <UploadCloud className="w-6 h-6" />
                  </div>

                  <p className="text-xs sm:text-sm font-bold text-[#152238]">
                    {isDragging ? 'Drop photo here to upload' : 'Drag & drop your photo here, or browse files'}
                  </p>
                  <p className="text-[11px] text-[#64748B] mt-1">
                    Supports PNG, JPG, WEBP, or GIF up to 15MB · Auto-crops to square
                  </p>

                  {uploadFileName && (
                    <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-700">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span className="truncate max-w-[220px]">{uploadFileName}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Status & Revert Action */}
            <div className="mt-3 flex items-center justify-between text-xs">
              <span className="text-[#64748B] text-[11px]">
                {isCustomUploaded
                  ? 'New photo loaded! Click "Save Profile Changes" above to save it.'
                  : 'Your profile photo is displayed across all peer cards, sessions, and live chat.'}
              </span>

              {isCustomUploaded && (
                <button
                  type="button"
                  onClick={handleResetToOriginal}
                  className="text-xs text-rose-600 hover:text-rose-800 font-semibold inline-flex items-center gap-1 hover:underline ml-auto"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Revert to original photo</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#152238] uppercase tracking-wider mb-1.5">
                Full Display Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2EAE6] bg-[#F7FAF8] text-sm text-[#152238] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#063F83]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#152238] uppercase tracking-wider mb-1.5">
                University / College
              </label>
              <input
                type="text"
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2EAE6] bg-[#F7FAF8] text-sm text-[#152238] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#063F83]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#152238] uppercase tracking-wider mb-1.5">
                Major / Department
              </label>
              <input
                type="text"
                value={major}
                onChange={(e) => setMajor(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2EAE6] bg-[#F7FAF8] text-sm text-[#152238] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#063F83]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#152238] uppercase tracking-wider mb-1.5">
                Academic Year
              </label>
              <select
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2EAE6] bg-[#F7FAF8] text-sm text-[#152238] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#063F83]"
              >
                <option value="Freshman (1st Year)">Freshman (1st Year)</option>
                <option value="Sophomore (2nd Year)">Sophomore (2nd Year)</option>
                <option value="Junior (3rd Year)">Junior (3rd Year)</option>
                <option value="Senior (4th Year)">Senior (4th Year)</option>
                <option value="Graduate Student">Graduate Student</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#152238] uppercase tracking-wider mb-1.5">
              Personal Bio & Introduction
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2EAE6] bg-[#F7FAF8] text-sm text-[#152238] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#063F83]"
            />
          </div>
        </div>

        {/* Skills I Can Teach Management */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E2EAE6] shadow-card space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-heading font-bold text-base text-[#152238]">
              Skills You Teach (Earn Credits)
            </h3>
            <span className="text-xs text-[#16845B] font-semibold">
              {teachingSkills.length} active offerings
            </span>
          </div>

          <div className="space-y-3">
            {teachingSkills.map((st) => (
              <div
                key={st.id}
                className="flex items-center justify-between p-3.5 rounded-xl bg-[#F7FAF8] border border-[#E2EAE6]"
              >
                <div>
                  <div className="font-bold text-sm text-[#152238]">{st.skillName}</div>
                  <div className="text-xs text-[#64748B] mt-0.5">
                    Category: {st.category} · Proficiency: <span className="font-semibold text-[#063F83]">{st.proficiency}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveTeachSkill(st.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                  aria-label="Remove skill"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Add Teaching Skill Input Row */}
          <div className="pt-3 border-t border-[#E2EAE6] grid grid-cols-1 sm:grid-cols-4 gap-2.5">
            <input
              type="text"
              value={newSkillName}
              onChange={(e) => setNewSkillName(e.target.value)}
              placeholder="New skill (e.g. Next.js, C++)"
              className="sm:col-span-2 px-3 py-2 rounded-xl border border-[#E2EAE6] text-xs text-[#152238] focus:outline-none focus:ring-1 focus:ring-[#063F83]"
            />
            <select
              value={newSkillCategory}
              onChange={(e) => setNewSkillCategory(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#E2EAE6] text-xs text-[#152238] focus:outline-none focus:ring-1 focus:ring-[#063F83]"
            >
              {SKILL_CATEGORIES.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleAddTeachSkill}
              className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#EAF6F0] text-[#063F83] font-bold text-xs hover:bg-[#C5E9DC] transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add Skill</span>
            </button>
          </div>
        </div>

        {/* Skills I Want to Learn Management */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E2EAE6] shadow-card space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-heading font-bold text-base text-[#152238]">
              Skills You Want to Learn (Spend Credits)
            </h3>
            <span className="text-xs text-[#063F83] font-semibold">
              {learningSkills.length} goals
            </span>
          </div>

          <div className="space-y-3">
            {learningSkills.map((sl) => (
              <div
                key={sl.id}
                className="flex items-center justify-between p-3.5 rounded-xl bg-[#EAF6F0]/50 border border-[#C5E9DC]"
              >
                <div>
                  <div className="font-bold text-sm text-[#152238]">{sl.skillName}</div>
                  <div className="text-xs text-[#64748B] mt-0.5">
                    Category: {sl.category}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveLearnSkill(sl.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                  aria-label="Remove skill"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Add Learning Skill Input Row */}
          <div className="pt-3 border-t border-[#E2EAE6] grid grid-cols-1 sm:grid-cols-4 gap-2.5">
            <input
              type="text"
              value={newLearnName}
              onChange={(e) => setNewLearnName(e.target.value)}
              placeholder="Target skill (e.g. Graphic Design)"
              className="sm:col-span-2 px-3 py-2 rounded-xl border border-[#E2EAE6] text-xs text-[#152238] focus:outline-none focus:ring-1 focus:ring-[#063F83]"
            />
            <select
              value={newLearnCategory}
              onChange={(e) => setNewLearnCategory(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#E2EAE6] text-xs text-[#152238] focus:outline-none focus:ring-1 focus:ring-[#063F83]"
            >
              {SKILL_CATEGORIES.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleAddLearnSkill}
              className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#EAF6F0] text-[#063F83] font-bold text-xs hover:bg-[#C5E9DC] transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add Target</span>
            </button>
          </div>
        </div>
      </form>
    </AppShell>
  );
};
