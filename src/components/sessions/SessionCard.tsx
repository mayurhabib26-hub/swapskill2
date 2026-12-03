import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Session } from '../../types';
import { useApp } from '../../context/AppContext';
import { SessionStatusBadge } from './SessionStatusBadge';
import { sessionCreditCost } from '../../lib/credits';
import { hostedOfferingId, meetLink } from '../../lib/hostedSessions';
import { ReviewDialog } from './ReviewDialog';
import {
  Calendar,
  Clock,
  Video,
  MapPin,
  MessageSquare,
  Star,
  ExternalLink,
  Coins,
  ShieldCheck,
  Check,
  Users,
  Sparkles,
} from 'lucide-react';

export const SessionCard: React.FC<{ session: Session }> = ({ session }) => {
  const {
    currentUser,
    users,
    acceptSession,
    declineSession,
    cancelSession,
    markSessionCompleted,
    reportNoShow,
    startOrGetConversation,
  } = useApp();

  const navigate = useNavigate();
  const [reviewOpen, setReviewOpen] = useState(false);

  const isTeacher = session.teacherId === currentUser.id;
  const isLearner = session.learnerId === currentUser.id;
  const isOpenHosted = session.status === 'open';
  const isActiveBooking = ['accepted', 'awaiting_confirmation', 'completed'].includes(session.status);
  const hasConfirmed = isTeacher ? session.teacherConfirmed : session.learnerConfirmed;
  const creditCost = session.creditHeld ? session.creditCost : sessionCreditCost(session.durationMinutes);
  const startsAt = session.startsAt ? new Date(session.startsAt) : null;
  const meeting = session.meetingMode === 'Online' && session.meetingLocationOrLink
    ? meetLink(session.meetingLocationOrLink)
    : undefined;

  const partnerId = isTeacher ? session.learnerId : session.teacherId;
  const hostUser = users.find((u) => u.id === session.teacherId);
  const partnerUser = partnerId ? users.find((u) => u.id === partnerId) : undefined;

  const partnerName = isOpenHosted
    ? isTeacher
      ? session.teacherName || currentUser.name
      : session.teacherName
    : isTeacher
    ? session.learnerName
    : session.teacherName;
  const partnerAvatar = isOpenHosted
    ? (isTeacher ? currentUser.avatar : hostUser?.avatar) || session.teacherAvatar
    : isTeacher
    ? partnerUser?.avatar || session.learnerAvatar
    : partnerUser?.avatar || session.teacherAvatar;
  const partnerRole = isOpenHosted
    ? isTeacher
      ? 'Your Hosted Session'
      : 'Host / Mentor'
    : isTeacher
    ? 'Student / Learner'
    : 'Teacher / Mentor';

  const handleMessagePartner = async () => {
    const convId = await startOrGetConversation(partnerId);
    if (convId) navigate(`/messages?conv=${convId}`);
  };

  return (
    <>
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#E2EAE6] shadow-card hover:border-[#C5E9DC] transition-all flex flex-col justify-between w-full min-w-0 overflow-hidden">
        <div className="min-w-0">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E2EAE6] min-w-0">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              {partnerAvatar ? (
                <img
                  src={partnerAvatar}
                  alt={partnerName}
                  className="w-11 h-11 rounded-full object-cover ring-2 ring-[#063F83]/15 flex-shrink-0"
                />
              ) : (
                <div className="w-11 h-11 rounded-full bg-[#EAF6F0] border border-[#C5E9DC] text-[#16845B] flex items-center justify-center flex-shrink-0">
                  <Users className="w-5 h-5" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="font-heading font-bold text-sm sm:text-base text-[#152238] truncate">
                    {partnerName}
                  </h4>
                  <span className="text-[10px] font-semibold text-[#063F83] bg-[#EAF6F0] px-2 py-0.5 rounded-full flex-shrink-0">
                    {partnerRole}
                  </span>
                </div>
                <p className="text-xs text-[#64748B] truncate">
                  {isOpenHosted ? (isTeacher ? 'Hosting' : 'Hosted Session') : isTeacher ? 'Requested by' : 'Teaching'}:{' '}
                  <span className="font-medium text-[#152238]">{session.title || session.skillName}</span>
                </p>
              </div>
            </div>

            <div className="flex-shrink-0">
              <SessionStatusBadge status={session.status} />
            </div>
          </div>

          {/* Details Row */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 my-4 text-xs text-[#64748B]">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#063F83] flex-shrink-0" />
              <span>{startsAt?.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) || session.scheduledDate}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#063F83] flex-shrink-0" />
              <span>{startsAt?.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) || session.scheduledTime} ({session.durationMinutes}m)</span>
            </div>
            <div className="flex items-center gap-2 col-span-2 sm:col-span-1">
              {session.meetingMode === 'Online' ? (
                <>
                  <Video className="w-4 h-4 text-[#16845B] flex-shrink-0" />
                  <span>Google Meet Video</span>
                </>
              ) : (
                <>
                  <MapPin className="w-4 h-4 text-[#C17B20] flex-shrink-0" />
                  <span>On-Campus Session</span>
                </>
              )}
            </div>
          </div>

          {/* Learning Goal & Notes */}
          {(session.description || session.learningGoal) && (
            <div className="p-3 rounded-xl bg-[#F7FAF8] border border-[#E2EAE6] text-xs text-[#152238] mb-4">
              {(session.title || session.skillLevel) && <span className="font-semibold text-[#063F83] block mb-0.5">
                {[session.skillName, session.skillLevel].filter(Boolean).join(' · ')}
              </span>}
              <p className="text-[#64748B] leading-relaxed break-words">{session.description || session.learningGoal}</p>
            </div>
          )}

          {/* Status Note or Escrow banner */}
          {isOpenHosted && (
            <div className="p-2.5 rounded-xl bg-[#F0F5FA] border border-[#DDE9F4] text-xs text-[#063F83] flex items-center justify-between mb-4">
              <span className="flex items-center gap-1.5 font-medium">
                <Sparkles className="w-4 h-4 text-[#16845B] flex-shrink-0" />
                {session.slotReserved ? 'This slot is reserved.' : isTeacher
                  ? `Open for requests. Earn ${creditCost} credits upon completion.`
                  : `Request a time for ${creditCost} credits.`}
              </span>
            </div>
          )}

          {session.creditHeld && (
            <div className="p-2.5 rounded-xl bg-[#EAF6F0] border border-[#C5E9DC] text-xs text-[#063F83] flex items-center justify-between mb-4">
              <span className="flex items-center gap-1.5 font-medium">
                <ShieldCheck className="w-4 h-4 text-[#16845B]" />
                {session.creditCost} credits held in escrow.
              </span>
              {isActiveBooking && (isTeacher || isLearner) && meeting && (
                <a
                  href={meeting}
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold underline text-[#063F83] hover:text-[#082B50] inline-flex items-center gap-1 text-[11px]"
                >
                  <span>{isTeacher ? 'Start Google Meet' : 'Join Google Meet'}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          )}

          {isActiveBooking && (isTeacher || isLearner) && session.meetingMode !== 'Online' && session.meetingLocationOrLink && (
            <p className="mb-4 text-xs text-[#64748B]">{session.meetingLocationOrLink}</p>
          )}

          {session.noShowReported && (
            <p className="mb-4 text-xs font-semibold text-amber-900">Teacher no-show reported. The credits remain held during review.</p>
          )}

          {session.status === 'awaiting_confirmation' && !session.noShowReported && (
            <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 text-xs text-purple-900 mb-4">
              <div className="font-bold flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-purple-600" />
                <span>Ready for Mutual Confirmation!</span>
              </div>
              <p className="text-[11px] text-purple-700 mt-1">
                {session.teacherConfirmed && !session.learnerConfirmed && isLearner
                  ? 'The teacher has marked this session completed. Please confirm to release the held credit!'
                  : session.learnerConfirmed && !session.teacherConfirmed && isTeacher
                  ? 'The learner has confirmed completion. Please submit your confirmation to settle the credit.'
                  : 'Waiting for mutual confirmation from both parties to release the escrowed credit.'}
              </p>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="pt-4 border-t border-[#E2EAE6] flex flex-wrap items-center justify-between gap-2.5">
          {partnerId ? (
            <button
              onClick={handleMessagePartner}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#063F83] hover:bg-[#EAF6F0] transition-colors"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Message {partnerName.split(' ')[0]}</span>
            </button>
          ) : (
            <span className="text-[11px] font-medium text-[#64748B] inline-flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#16845B]" />
              <span>Awaiting student registration</span>
            </span>
          )}

          <div className="flex items-center gap-2">
            {/* If Open Hosted Session */}
            {isOpenHosted && isTeacher && !session.slotReserved && (
              <button
                onClick={() => cancelSession(session.id)}
                className="px-3 py-1.5 rounded-lg text-xs font-bold text-rose-700 hover:bg-rose-50 transition-colors"
              >
                Cancel Hosted Session
              </button>
            )}
            {isOpenHosted && !isTeacher && !session.slotReserved && (
              <Link
                to={`/peer/${session.teacherId}?offering=${encodeURIComponent(hostedOfferingId(session))}`}
                className="px-4 py-1.5 rounded-lg text-xs font-bold text-white bg-[#16845B] hover:bg-[#126b4a] shadow-sm transition-all flex items-center gap-1.5"
              >
                <Coins className="w-3.5 h-3.5 text-[#C5E9DC]" />
                <span>View available times</span>
              </Link>
            )}

            {/* If Incoming Request & Current User is Teacher */}
            {session.status === 'requested' && isTeacher && (
              <>
                <button
                  onClick={() => declineSession(session.id)}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  Reject request
                </button>
                <button
                  onClick={() => acceptSession(session.id)}
                  className="px-4 py-1.5 rounded-lg text-xs font-bold text-white bg-[#063F83] hover:bg-[#082B50] shadow-sm transition-all"
                >
                  Accept booking
                </button>
              </>
            )}

            {/* Manage a booking or confirm completion */}
            {((isActiveBooking && (isTeacher || isLearner) && !session.noShowReported) ||
              (session.status === 'requested' && isLearner)) && (
              <>
                <button
                  onClick={() => cancelSession(session.id)}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold text-rose-700 hover:bg-rose-50 transition-colors"
                >
                  Cancel
                </button>
                {isActiveBooking && !hasConfirmed && <button
                  onClick={() => markSessionCompleted(session.id)}
                  className="px-4 py-1.5 rounded-lg text-xs font-bold text-white bg-[#16845B] hover:bg-[#126b4a] shadow-sm transition-all flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Confirm completion</span>
                </button>}
              </>
            )}

            {isLearner && isActiveBooking && session.creditHeld && !hasConfirmed && !session.noShowReported && (
              <button
                onClick={() => reportNoShow(session.id)}
                title="Available after the scheduled session ends"
                className="px-3 py-1.5 rounded-lg text-xs font-bold text-amber-900 hover:bg-amber-50 transition-colors"
              >
                Report teacher no-show
              </button>
            )}

            {/* If Settled: Leave a review */}
            {session.status === 'settled' && (
              <button
                onClick={() => setReviewOpen(true)}
                className="px-3.5 py-1.5 rounded-lg text-xs font-bold text-[#063F83] bg-[#EAF6F0] hover:bg-[#C5E9DC] transition-colors flex items-center gap-1.5"
              >
                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                <span>Leave Review</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <ReviewDialog
        sessionId={session.id}
        recipientId={partnerId}
        recipientName={partnerName}
        skillName={session.skillName}
        isOpen={reviewOpen}
        onClose={() => setReviewOpen(false)}
      />
    </>
  );
};
