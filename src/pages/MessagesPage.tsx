import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
import { ArrowLeft, ArrowUpRight, Check, CheckCheck, MessageCircle, Search, Send, ShieldCheck } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { useApp, type ChatMessage } from '../context/AppContext';
import type { Conversation } from '../types';

const desktopQuery = '(min-width: 1024px)';
const subscribeToDesktopView = (listener: () => void) => {
  const media = window.matchMedia(desktopQuery);
  media.addEventListener('change', listener);
  return () => media.removeEventListener('change', listener);
};
const getDesktopView = () => window.matchMedia(desktopQuery).matches;
const emptyMessages: ChatMessage[] = [];

function ChatAvatar({ conversation, size, online }: { conversation: Conversation; size: string; online?: boolean }) {
  const initials = conversation.participantName.trim().split(/\s+/).slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase()).join('') || '?';

  return (
    <span className={`relative inline-flex shrink-0 ${size}`}>
      {conversation.participantAvatar
        ? <img src={conversation.participantAvatar} alt="" className="h-full w-full rounded-full object-cover" />
        : <span aria-hidden="true" className="flex h-full w-full items-center justify-center rounded-full bg-[#DFEFE7] text-xs font-bold text-[#0C5B41]">{initials}</span>}
      {online && <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-[#16845B]" aria-hidden="true" />}
    </span>
  );
}

function ChatThread({ conversation, history, draft, updateDraft }: {
  conversation: Conversation;
  history: ChatMessage[];
  draft: string;
  updateDraft: (text: string, replaceOnly?: string) => void;
}) {
  const { currentUser, isSocketConnected, onlineUserIds, typingUsers, users,
    joinConversation, leaveConversation, markConversationRead, emitTyping, sendMessage } = useApp();
  const [sending, setSending] = useState(false);
  const log = useRef<HTMLDivElement>(null);
  const followMessages = useRef(true);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { id, participantId, participantName } = conversation;
  const online = onlineUserIds.includes(participantId);
  const typing = Boolean(typingUsers[id]);
  const showProfile = users.some((user) => user.id === participantId);

  useEffect(() => {
    joinConversation(id);
    return () => {
      if (typingTimer.current) clearTimeout(typingTimer.current);
      emitTyping(id, false);
      leaveConversation(id);
    };
  }, [id, joinConversation, emitTyping, leaveConversation]);

  useEffect(() => {
    const markVisibleMessages = () => markConversationRead(id, history);
    markVisibleMessages();
    document.addEventListener('visibilitychange', markVisibleMessages);
    return () => document.removeEventListener('visibilitychange', markVisibleMessages);
  }, [id, history, isSocketConnected, markConversationRead]);

  useEffect(() => {
    if (followMessages.current && log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [history, typing]);

  const write = (text: string) => {
    updateDraft(text);
    if (typingTimer.current) clearTimeout(typingTimer.current);
    emitTyping(id, Boolean(text.trim()));
    if (text.trim()) typingTimer.current = setTimeout(() => emitTyping(id, false), 1500);
  };

  const send = async (event: FormEvent) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;
    if (typingTimer.current) clearTimeout(typingTimer.current);
    setSending(true);
    followMessages.current = true;
    if (await sendMessage(id, text)) updateDraft('', draft);
    setSending(false);
  };

  return (
    <>
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-[#DCE9E3] bg-white px-3 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <Link to="/messages" aria-label="Back to conversations" className="shrink-0 rounded-lg p-2 text-[#28445D] hover:bg-[#EEF4F1] lg:hidden">
            <ArrowLeft aria-hidden="true" className="h-5 w-5" />
          </Link>
          <ChatAvatar conversation={conversation} size="h-10 w-10" online={online} />
          <div className="min-w-0">
            <h2 id="chat-participant" className="truncate font-heading text-base font-extrabold text-[#152238]">{participantName}</h2>
            <p className={`truncate text-xs ${typing || online ? 'font-semibold text-[#137453]' : 'text-[#51647B]'}`}>
              {typing ? 'Typing…' : online ? 'Online now' : isSocketConnected ? 'Offline' : 'Presence unavailable'}
            </p>
          </div>
        </div>
        {showProfile && <Link to={`/peer/${participantId}`}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#EEF4F1] px-2.5 py-2 text-xs font-bold text-[#0C5B41] hover:bg-[#DDECE4] sm:px-3">
          View profile <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
        </Link>}
      </header>

      <div ref={log} role="log" aria-labelledby="chat-participant" tabIndex={0}
        onScroll={(event) => {
          const pane = event.currentTarget;
          followMessages.current = pane.scrollHeight - pane.clientHeight - pane.scrollTop < 48;
        }}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#137453] sm:px-5">
        <div className="mx-auto flex min-h-full max-w-3xl flex-col gap-4">
          {history.length === 0 ? (
            <div className="m-auto flex flex-col items-center gap-2 px-4 py-5 text-center">
              <span className="rounded-xl bg-[#DFEFE7] p-3 text-[#137453]"><MessageCircle aria-hidden="true" className="h-5 w-5" /></span>
              <p className="text-sm font-bold text-[#152238]">No messages yet</p>
              <p className="text-sm text-[#51647B]">Send a message to start the conversation.</p>
            </div>
          ) : history.map((message) => {
            const sent = message.senderId === currentUser.id;
            const Receipt = message.read ? CheckCheck : Check;
            return (
              <div key={message.id} className={`flex items-end gap-2 ${sent ? 'justify-end' : 'justify-start'}`}>
                {!sent && <ChatAvatar conversation={conversation} size="mb-5 h-7 w-7" />}
                <div className={`flex min-w-0 max-w-[86%] flex-col sm:max-w-[76%] ${sent ? 'items-end' : 'items-start'}`}>
                  <p className={`max-w-full whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    sent ? 'rounded-br-md bg-[#126A50] text-white' : 'rounded-bl-md border border-[#DCE9E3] bg-white text-[#152238]'
                  }`}>
                    <span className="sr-only">{sent ? 'You: ' : `${participantName}: `}</span>{message.text}
                  </p>
                  <div className="mt-1 flex items-center gap-1.5 px-1 text-xs text-[#51647B]">
                    <span>{message.timestamp}</span>
                    {message.pending ? <span>Sending…</span> : sent && <span role="img" aria-label={message.read ? 'Read' : 'Sent'} title={message.read ? 'Read' : 'Sent'}>
                      <Receipt aria-hidden="true" className={`h-3.5 w-3.5 ${message.read ? 'text-[#137453]' : ''}`} />
                    </span>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <footer className="shrink-0 border-t border-[#DCE9E3] bg-white px-3 py-3 sm:px-5">
        <form onSubmit={send} className="mx-auto flex max-w-3xl items-center gap-2">
          <input aria-label="Message" value={draft} onChange={(event) => write(event.target.value)}
            placeholder="Write a message…"
            className="min-w-0 flex-1 rounded-xl border border-[#D5E6DE] bg-[#F7FAF8] px-3.5 py-2.5 text-sm text-[#152238] placeholder:text-[#66788A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#137453]" />
          <button type="submit" aria-label="Send message" disabled={sending || !draft.trim()}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#137453] px-3 text-sm font-bold text-white hover:bg-[#0D5D42] disabled:bg-[#E6EFEB] disabled:text-[#516C61] sm:px-4">
            <Send aria-hidden="true" className="h-4 w-4" /><span className="hidden sm:inline">Send</span>
          </button>
        </form>
        <p className="mx-auto mt-2 flex max-w-3xl items-center gap-1.5 text-xs text-[#51647B]">
          <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-[#137453]" />
          Use SwapSkill credits for lessons. Never pay outside the app.
        </p>
        {!isSocketConnected && <p role="status" className="mx-auto mt-1 max-w-3xl text-xs text-amber-800">Checking for new messages while live chat reconnects.</p>}
      </footer>
    </>
  );
}

export function MessagesPage() {
  const { conversations: stored, users, messages, onlineUserIds, typingUsers, isDbLoading } = useApp();
  const [params] = useSearchParams();
  const [query, setQuery] = useState('');
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const desktop = useSyncExternalStore(subscribeToDesktopView, getDesktopView, () => false);

  const usersById = new Map(users.map((user) => [user.id, user]));
  const conversations = stored.map((conversation) => {
    const peer = usersById.get(conversation.participantId);
    if (!peer) return conversation;
    return { ...conversation, participantName: peer.name, participantAvatar: peer.avatar,
      participantSkill: peer.skillsTeaching?.[0]?.skillName || conversation.participantSkill };
  });

  const convParam = params.get('conv');
  const [initialId, setInitialId] = useState(conversations[0]?.id);
  if (!initialId && conversations[0]) setInitialId(conversations[0].id);
  const matches = convParam ? conversations.filter((item) => item.legacyIds?.includes(convParam)) : [];
  const active = convParam
    ? conversations.find((item) => item.id === convParam) || (matches.length === 1 ? matches[0] : undefined)
    : conversations.find((item) => item.id === initialId) || conversations[0];

  const filter = query.trim().toLowerCase();
  const visible = conversations.filter((item) => [item.participantName, item.lastMessage, item.participantSkill]
    .some((value) => value.toLowerCase().includes(filter)));

  return (
    <AppShell pageTitle="Messages" showSkillSearch={false}>
      <div className="flex h-[calc(100dvh-6rem)] min-h-[23rem] overflow-hidden rounded-3xl border border-[#DCE9E3] bg-white shadow-soft sm:h-[calc(100dvh-7rem)] lg:h-[calc(100dvh-8rem)]">
        <aside aria-label="Conversations" className={`min-w-0 shrink-0 flex-col bg-white lg:w-[19rem] lg:border-r lg:border-[#DCE9E3] xl:w-[21rem] ${
          convParam ? 'hidden lg:flex' : 'flex w-full'
        }`}>
          <div className="shrink-0 border-b border-[#DCE9E3] bg-gradient-to-br from-[#EAF4EE] to-[#F1F6F8] p-4 sm:p-5">
            <h1 className="font-heading text-xl font-extrabold text-[#152238]">Messages</h1>
            <div className="relative mt-3">
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#137453]" />
              <input type="search" aria-label="Search conversations" placeholder="Search conversations"
                value={query} onChange={(event) => setQuery(event.target.value)}
                className="w-full rounded-xl border border-[#C9DCD3] bg-white py-2 pl-9 pr-3 text-sm text-[#152238] placeholder:text-[#66788A] focus:outline-none focus:ring-2 focus:ring-[#137453]" />
            </div>
          </div>

          <nav aria-label="Open a conversation" className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
            {visible.map((conversation) => {
              const selected = active?.id === conversation.id && (desktop || Boolean(convParam));
              const online = onlineUserIds.includes(conversation.participantId);
              const typing = Boolean(typingUsers[conversation.id]);
              return (
                <Link key={conversation.id} to={`/messages?conv=${encodeURIComponent(conversation.id)}`}
                  aria-current={selected ? 'page' : undefined}
                  className={`mb-1 flex min-w-0 items-center gap-2.5 rounded-xl border px-2.5 py-3 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#137453] sm:px-3 ${
                    selected ? 'border-[#C9DCD3] bg-[#EDF5F0]' : 'border-transparent hover:bg-[#F4F8F6]'
                  }`}>
                  <ChatAvatar conversation={conversation} size="h-10 w-10" online={online} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-sm font-bold text-[#152238]">{conversation.participantName}</span>
                      <span className="shrink-0 text-xs text-[#51647B]">{conversation.lastMessageTimestamp}</span>
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <p className={`truncate text-xs ${typing ? 'font-semibold text-[#137453]' : 'text-[#51647B]'}`}>
                        {typing ? 'Typing…' : conversation.lastMessage}
                      </p>
                      {conversation.unreadCount > 0 && (
                        <span className="shrink-0 rounded-full bg-[#137453] px-1.5 py-0.5 text-xs font-bold leading-none text-white">
                          {conversation.unreadCount}<span className="sr-only"> unread messages</span>
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
            {visible.length === 0 && (
              <p className="px-3 py-5 text-center text-sm text-[#51647B]">
                {isDbLoading ? 'Loading conversations…' : filter ? 'No matching conversations' : 'No conversations yet'}
              </p>
            )}
          </nav>
        </aside>

        <section aria-label="Chat" className={`min-w-0 flex-1 flex-col bg-gradient-to-br from-[#F6FAF8] to-[#EDF4F1] ${convParam ? 'flex' : 'hidden lg:flex'}`}>
          {active && (desktop || convParam) ? (
            <ChatThread key={active.id} conversation={active} history={messages[active.id] || emptyMessages}
              draft={drafts[active.id] || ''} updateDraft={(text, replaceOnly) => setDrafts((previous) =>
                replaceOnly !== undefined && previous[active.id] !== replaceOnly ? previous : { ...previous, [active.id]: text },
              )} />
          ) : (
            <div className="m-auto flex flex-col items-center gap-2 p-5 text-center">
              <span className="rounded-xl bg-[#DFEFE7] p-3 text-[#137453]"><MessageCircle aria-hidden="true" className="h-5 w-5" /></span>
              <p className="text-sm font-bold text-[#152238]">{isDbLoading ? 'Loading conversation…' : 'Choose a conversation'}</p>
              {convParam && <Link to="/messages" className="text-sm font-bold text-[#063F83] hover:underline">Back to conversations</Link>}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
