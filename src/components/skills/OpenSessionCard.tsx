import { ArrowRight, CalendarDays, Clock, Coins, Video, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { sessionCreditCost } from '../../lib/credits';
import { hostedOfferingId, sessionDateTime } from '../../lib/hostedSessions';
import type { Session, SkillOffering } from '../../types';

export function OpenSessionCard({ session, slotCount, owned, teachingSkill, affiliation }: {
  session: Session;
  slotCount: number;
  owned: boolean;
  teachingSkill?: SkillOffering;
  affiliation?: string;
}) {
  const title = session.title || session.skillName;
  const cost = sessionCreditCost(session.durationMinutes);

  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[#DCE9E3] bg-white shadow-soft transition-colors hover:border-[#ABCDBE]">
      <div className="flex-1 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="break-words text-xs font-semibold text-[#137453]">{session.skillCategory}</p>
          {owned && <span className="rounded-full bg-[#EAF3EF] px-2.5 py-1 text-xs font-semibold text-[#0C5B41]">Your session</span>}
        </div>
        <p className="mt-4 text-[11px] font-bold uppercase tracking-wider text-[#65788A]">Session title</p>
        <h2 className="mt-1 break-words font-heading text-lg font-extrabold leading-snug text-[#152238] sm:text-xl">{title}</h2>
        <dl className="mt-4 space-y-3">
          <div className="rounded-xl border border-[#D7E9DF] bg-[#F3F8F5] px-3.5 py-3">
            <dt className="text-[11px] font-bold uppercase tracking-wider text-[#0C5B41]">Skill taught</dt>
            <dd className="mt-1 break-words text-sm font-semibold text-[#152238]">{session.skillName}</dd>
          </div>
          {(session.description || session.learningGoal) && (
            <div className="px-0.5">
              <dt className="text-[11px] font-bold uppercase tracking-wider text-[#65788A]">
                {session.description ? 'Description' : 'Learning goal'}
              </dt>
              <dd className="mt-1 line-clamp-2 break-words text-sm leading-relaxed text-[#51647B]">
                {session.description || session.learningGoal}
              </dd>
            </div>
          )}
        </dl>

        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs font-semibold text-[#28445D]">
          <span className="inline-flex items-center gap-1.5"><Clock aria-hidden="true" className="h-4 w-4 text-[#137453]" />{session.durationMinutes} min</span>
          <span className="inline-flex items-center gap-1.5">
            <Coins aria-hidden="true" className="h-4 w-4 text-[#137453]" />
            {owned ? `Earn ${cost} credits on completion` : `${cost} credits to book`}
          </span>
          <span className="inline-flex items-center gap-1.5"><Video aria-hidden="true" className="h-4 w-4 text-[#137453]" />{session.meetingMode === 'Both' ? 'Online or on campus' : session.meetingMode}</span>
          {session.skillLevel && <span>{session.skillLevel}</span>}
        </div>
        <p className="mt-4 flex items-start gap-2 rounded-xl bg-[#F0F6F3] px-3 py-2.5 text-sm text-[#28445D]">
          <CalendarDays aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#137453]" />
          <span>{sessionDateTime(session)}{slotCount > 1 && <span className="ml-1.5 whitespace-nowrap text-xs">+{slotCount - 1} more</span>}</span>
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2EAE6] px-5 py-3.5 sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {session.teacherAvatar
            ? <img src={session.teacherAvatar} alt="" className="h-8 w-8 shrink-0 rounded-full object-cover" />
            : <span className="shrink-0 rounded-full bg-[#EAF3EF] p-2 text-[#137453]"><Users aria-hidden="true" className="h-4 w-4" /></span>}
          <div className="min-w-0 break-words">
            <p className="text-sm font-semibold text-[#152238]">{session.teacherName}</p>
            {affiliation && <p className="text-xs text-[#51647B]">{affiliation}</p>}
            {teachingSkill && (
              <p className="text-xs text-[#51647B]">
                {teachingSkill.skillName === session.skillName ? 'Host proficiency: ' : `${teachingSkill.skillName} · `}
                {teachingSkill.proficiency}
              </p>
            )}
          </div>
        </div>
        <Link
          to={owned ? '/host' : `/peer/${session.teacherId}?offering=${encodeURIComponent(hostedOfferingId(session))}`}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#EAF3EF] px-3 py-2 text-sm font-bold text-[#0C5B41] transition-colors hover:bg-[#D8ECE3]"
        >
          {owned ? 'Manage session' : 'View times'} <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}
