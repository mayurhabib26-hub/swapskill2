import { ArrowRight, Star, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { User } from '../../types';

export function PeerCard({ peer, skills }: { peer: User; skills: string[] }) {
  const affiliation = [peer.major, peer.university].filter(Boolean).join(' · ');
  return (
    <article className="flex min-w-0 flex-col rounded-2xl border border-[#DCE9E3] bg-white p-5 shadow-soft transition-colors hover:border-[#ABCDBE]">
      <div className="flex items-start gap-3">
        {peer.avatar
          ? <img src={peer.avatar} alt="" className="h-11 w-11 shrink-0 rounded-xl object-cover" />
          : <span className="shrink-0 rounded-xl bg-[#EAF3EF] p-3 text-[#137453]"><UserRound aria-hidden="true" className="h-5 w-5" /></span>}
        <div className="min-w-0 flex-1">
          <h2 className="break-words font-heading text-base font-extrabold text-[#152238]">{peer.name}</h2>
          {affiliation && <p className="mt-0.5 break-words text-xs text-[#51647B]">{affiliation}</p>}
        </div>
        {peer.reviewCount > 0 && (
          <p aria-label={`Rated ${peer.rating} out of 5 from ${peer.reviewCount} reviews`} className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#28445D]">
            <Star aria-hidden="true" className="h-3.5 w-3.5 fill-amber-400 text-amber-600" /> {peer.rating} <span className="text-[#51647B]">({peer.reviewCount})</span>
          </p>
        )}
      </div>
      {peer.bio && <p className="mt-3 line-clamp-2 break-words text-sm text-[#51647B]">{peer.bio}</p>}
      <ul aria-label="Skills taught" className="mt-4 flex flex-wrap gap-1.5">
        {skills.slice(0, 3).map((skill) => <li key={skill} className="max-w-full break-words rounded-lg bg-[#EEF4F1] px-2.5 py-1.5 text-xs font-medium text-[#28445D]">{skill}</li>)}
        {skills.length > 3 && <li className="px-2 py-1.5 text-xs text-[#51647B]">+{skills.length - 3} more</li>}
      </ul>
      <div className="mt-auto pt-4">
        <Link to={`/peer/${peer.id}`} className="inline-flex items-center gap-1.5 text-sm font-bold text-[#063F83] hover:underline">
          View profile <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}
