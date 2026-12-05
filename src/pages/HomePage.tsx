import { useState, type ReactNode } from 'react';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion';
import {
  Aperture, ArrowLeftRight, ArrowUpRight, AudioLines, BookOpen, Clock3, Code2, Coins, Compass,
  GraduationCap, Languages, MonitorPlay, Palette, Plus, Sparkles, Video,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Logo } from '../components/layout/Logo';
import { Header } from '../components/ui/header-2';
import ScrollVelocity from '../components/ui/ScrollVelocity';
import { useApp } from '../context/AppContext';
import { SESSION_DURATIONS, STARTER_CREDITS, sessionCreditCost, type SessionDuration } from '../lib/credits';
import './HomePage.css';

const navigation = [
  { label: 'How it works', href: '#how-it-works' },
  { label: 'Explore skills', href: '#skills' },
  { label: 'Credits', href: '#credits' },
  { label: 'FAQ', href: '#faq' },
];

const highlights = [
  { label: 'Student to student', Icon: GraduationCap },
  { label: 'Flexible session lengths', Icon: Clock3 },
  { label: 'Earn and spend credits', Icon: ArrowLeftRight },
  { label: 'Live one-on-one sessions', Icon: AudioLines },
];

const topics = [
  { title: 'Web development', category: 'Tech', description: 'Build your first interactive page or get unstuck on a React project.', icon: Code2, color: 'blue' },
  { title: 'Visual design', category: 'Creative', description: 'Shape an idea into a Figma prototype and get feedback as you go.', icon: Palette, color: 'lavender' },
  { title: 'Languages', category: 'Academic', description: 'Build confidence through conversation and get feedback on pronunciation.', icon: Languages, color: 'peach' },
  { title: 'Video editing', category: 'Creative', description: 'Find your rhythm with cuts, color, and sound in a real edit.', icon: MonitorPlay, color: 'mint' },
  { title: 'Photography', category: 'Creative', description: 'Practice framing and lighting with the camera you already have.', icon: Aperture, color: 'yellow' },
  { title: 'Study skills', category: 'Academic', description: 'Try better ways to take notes, prepare for exams, and manage your time.', icon: BookOpen, color: 'pink' },
];

const filters = ['All skills', 'Tech', 'Creative', 'Academic'];

const questions = [
  { question: 'Do I need to pay to book a session?', answer: `Sessions are booked with credits. New accounts get ${STARTER_CREDITS} starter credits, enough for a 30-minute session. You earn more credits by teaching.` },
  { question: 'Do I need to be an expert to teach?', answer: 'You can teach a skill you know well enough to explain. Describe what you’ll cover and the experience level your session is for, so students can choose a good fit.' },
  { question: 'What happens after I request a session?', answer: 'The host reviews your request. Once they confirm a time, you’ll find the meeting link in your dashboard. After the session, both participants confirm it’s complete.' },
  { question: 'Can I teach and learn on the same account?', answer: 'Yes. You can host a session in one skill and book a session in another. The credits you earn from teaching are available to spend on any open session.' },
];

const rise = { opacity: 0, y: 22 };
const settled = { opacity: 1, y: 0 };
const ease = [0.22, 1, 0.36, 1] as const;

function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const reduced = useReducedMotion();

  return (
    <motion.div
      className={className}
      initial={reduced ? false : rise}
      whileInView={settled}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: reduced ? 0 : 0.62, delay: reduced ? 0 : delay, ease }}
    >
      {children}
    </motion.div>
  );
}

function Hero({ joinTo, joinLabel }: { joinTo: string; joinLabel: string }) {
  const reduced = useReducedMotion();

  return (
    <section className="landing-wrap landing-hero" aria-labelledby="landing-title">
      <motion.div className="landing-hero-copy" initial={reduced ? false : rise} animate={settled} transition={{ duration: 0.65, ease }}>
        <p className="landing-eyebrow"><GraduationCap size={18} aria-hidden="true" /> The student skill exchange</p>
        <h1 id="landing-title">Trade skills.<br /><em>Learn together.</em></h1>
        <p className="landing-hero-description">Teach something you know, earn credits, and use them to learn from another student. No money needed.</p>
        <div className="landing-actions">
          <Link to={joinTo} className="landing-button">{joinLabel}</Link>
          <a href="#how-it-works" className="landing-button landing-button-outline">See how it works</a>
        </div>
        <p className="landing-hero-note"><Sparkles size={17} aria-hidden="true" /> {STARTER_CREDITS} free credits when you join</p>
      </motion.div>
      <motion.div
        className="landing-hero-art"
        initial={reduced ? false : { opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.75, ease }}
      >
        <img src="/swap-study-hero.jpg" width="1254" height="1254" fetchPriority="high" alt="Three students working together at a desk in a campus studio" />
        <motion.div className="landing-hero-credit" initial={reduced ? false : { opacity: 0, y: 16 }} animate={settled} transition={{ delay: 0.35, duration: 0.55, ease }} aria-hidden="true">
          <span className="landing-hero-credit-icon"><Coins size={24} /></span>
          <span><strong>+{sessionCreditCost(30)} credits</strong><small>Teach for 30 minutes</small></span>
        </motion.div>
        <div className="landing-hero-swap" aria-hidden="true"><ArrowLeftRight size={33} strokeWidth={1.65} /></div>
      </motion.div>
    </section>
  );
}

function LandingHighlights() {
  const reducedMotion = useReducedMotion();

  return (
    <section className="landing-highlight-bar" aria-label="SwapSkill features">
      {reducedMotion ? (
        <ul className="landing-wrap">
          {highlights.map(({ label, Icon }) => <li key={label}><Icon aria-hidden="true" />{label}</li>)}
        </ul>
      ) : (
        <ScrollVelocity
          texts={[
            <span className="landing-highlight-sequence" role="list">
              {highlights.map(({ label, Icon }) => (
                <span className="landing-highlight-item" key={label} role="listitem">
                  <Icon aria-hidden="true" />{label}
                </span>
              ))}
            </span>,
          ]}
          velocity={48}
          skewWithVelocity={7}
          scaleWithVelocity={0.08}
          fontSize="clamp(1rem, 1.5vw, 1.3rem)"
          fontWeight={680}
          className="landing-highlight-copy"
          draggable
          fadeEdges
          pauseOnHover
        />
      )}
    </section>
  );
}

function HowItWorks() {
  return (
    <section className="landing-wrap landing-section" id="how-it-works" aria-labelledby="landing-how-title" tabIndex={-1}>
      <Reveal className="landing-section-heading">
        <p className="landing-eyebrow">How it works</p>
        <h2 id="landing-how-title">A little time goes<br /> a long way.</h2>
        <p>One student shares what they know. Another gets the help they need.</p>
      </Reveal>
      <div className="landing-steps">
        <Reveal className="landing-step landing-step-teach" delay={0.03}>
          <div className="landing-step-meta"><span>01 / Share</span><span className="landing-step-meta-line" /></div>
          <div className="landing-step-art landing-step-teach" aria-hidden="true">
            <span className="landing-step-video"><Video size={42} strokeWidth={1.5} /><span>YOUR SKILL</span></span>
            <span className="landing-step-art-note"><span className="landing-step-live-dot" /> Live one-on-one</span>
          </div>
          <h3>Teach a skill</h3>
          <p>Pick a topic you know and host a one-on-one session.</p>
        </Reveal>
        <Reveal className="landing-step landing-step-earn" delay={0.09}>
          <div className="landing-step-meta"><span>02 / Earn</span><span className="landing-step-meta-line" /></div>
          <div className="landing-step-art landing-step-earn" aria-hidden="true">
            <span className="landing-step-credit"><Coins size={27} strokeWidth={1.5} /><strong>+{sessionCreditCost(30)}</strong><small>CREDITS EARNED</small></span>
            <span className="landing-step-credit-orbit landing-step-credit-orbit-one" />
            <span className="landing-step-credit-orbit landing-step-credit-orbit-two" />
          </div>
          <h3>Earn credits</h3>
          <p>Get {sessionCreditCost(30)} credits for every 30 minutes you teach.</p>
        </Reveal>
        <Reveal className="landing-step landing-step-learn" delay={0.15}>
          <div className="landing-step-meta"><span>03 / Grow</span><span className="landing-step-meta-line" /></div>
          <div className="landing-step-art landing-step-learn" aria-hidden="true">
            <span className="landing-step-skill"><span><Compass size={27} strokeWidth={1.5} /></span><strong>Your next skill</strong><small>Learn from another student <ArrowUpRight size={15} /></small></span>
          </div>
          <h3>Learn something new</h3>
          <p>Use those credits to book time with a student who can help.</p>
        </Reveal>
      </div>
      <div id="community">
        <Reveal className="landing-swap-example">
          <div id="reviews">
            <h3>What a swap can look like</h3>
            <p>Teach a 30-minute Python session, then use the {sessionCreditCost(30)} credits you earned to get feedback on a design.</p>
          </div>
          <div className="landing-swap-topics" aria-hidden="true">
            <span><Code2 size={19} /> Python</span>
            <ArrowLeftRight size={19} />
            <span><Palette size={19} /> Design</span>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function Skills() {
  const [filter, setFilter] = useState(filters[0]);
  const { isAuthenticated } = useApp();
  const reduced = useReducedMotion();
  const visible = filter === filters[0] ? topics : topics.filter(({ category }) => category === filter);

  return (
    <section id="skills" className="landing-skills landing-section" aria-labelledby="landing-skill-title" tabIndex={-1}>
      <div className="landing-wrap">
        <Reveal className="landing-section-heading">
          <p className="landing-eyebrow">Explore skills</p>
          <h2 id="landing-skill-title">What would you<br /> like to learn?</h2>
          <p>Here are a few skills you can share or pick up on SwapSkill.</p>
        </Reveal>
        <div className="landing-filters" role="group" aria-label="Filter skill examples">
          {filters.map((name) => (
            <button type="button" key={name} className="landing-filter" aria-pressed={filter === name} onClick={() => setFilter(name)}>
              {filter === name && <motion.span className="landing-filter-active" layoutId="skill-filter" transition={{ type: 'spring', stiffness: 440, damping: 35 }} />}
              <span>{name}</span>
            </button>
          ))}
        </div>
        <p role="status" className="sr-only">{visible.length} skill {visible.length === 1 ? 'example' : 'examples'}</p>
        <div className="landing-skill-grid" data-all-skills={filter === filters[0]}>
          <AnimatePresence mode="popLayout" initial={false}>
            {visible.map(({ icon: Icon, title, color, category, description }) => (
              <motion.article
                key={title}
                layout={!reduced}
                initial={reduced ? false : { opacity: 0, y: 12 }}
                animate={settled}
                exit={reduced ? { opacity: 1 } : { opacity: 0, y: -8 }}
                transition={{ duration: reduced ? 0 : 0.28, ease }}
                className="landing-skill-card"
              >
                <div className="landing-skill-card-top">
                  <span className={`landing-skill-icon landing-tone-${color}`}><Icon size={24} aria-hidden="true" /></span>
                  <span>{category}</span>
                </div>
                <h3>{title}</h3>
                <p>{description}</p>
              </motion.article>
            ))}
          </AnimatePresence>
        </div>
        <Link className="landing-button landing-button-outline landing-browse" to={isAuthenticated ? '/explore' : '/dashboard'}>
          {isAuthenticated ? 'Browse open sessions' : 'Preview the platform'}
        </Link>
      </div>
    </section>
  );
}

function CreditDemo() {
  const [duration, setDuration] = useState<SessionDuration>(30);
  const reduced = useReducedMotion();
  const credits = sessionCreditCost(duration);

  return (
    <section className="landing-wrap landing-section landing-credit-section" id="credits" aria-labelledby="landing-credit-title" tabIndex={-1}>
      <div className="landing-credit-panel">
        <Reveal className="landing-credit-copy">
          <p className="landing-eyebrow"><Coins size={18} aria-hidden="true" /> The credit system</p>
          <h2 id="landing-credit-title">Your time<br /> is worth more.</h2>
          <p>Every 15 minutes you teach earns 1 credit. Spend your credits on any skill on the platform.</p>
        </Reveal>
        <Reveal className="landing-calculator" delay={0.11}>
          <fieldset>
            <legend>Try the credit calculator</legend>
            <p>Choose a session length</p>
            <div className="landing-duration">
              {SESSION_DURATIONS.map((minutes) => (
                <label key={minutes}>
                  <input className="sr-only" type="radio" name="landing-duration" value={minutes} checked={minutes === duration} onChange={() => setDuration(minutes)} />
                  <span>{minutes} min</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="landing-credit-result" role="status" aria-atomic="true">
            <div className="landing-credit-coin" aria-hidden="true"><Coins size={27} /></div>
            <div>
              <motion.strong key={credits} initial={reduced ? false : { opacity: 0, y: 8 }} animate={settled} transition={{ duration: 0.24 }}>{credits} credits</motion.strong>
              <span>Earn by teaching or spend to book</span>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function Faq() {
  const [expanded, setExpanded] = useState<number | null>(null);
  const reduced = useReducedMotion();

  return (
    <section id="faq" className="landing-wrap landing-section landing-faq" aria-labelledby="landing-faq-title" tabIndex={-1}>
      <Reveal className="landing-section-heading">
        <p className="landing-eyebrow">FAQ</p>
        <h2 id="landing-faq-title">Good to know.</h2>
      </Reveal>
      <Reveal className="landing-faq-list" delay={0.07}>
        {questions.map(({ question, answer }, index) => {
          const open = expanded === index;
          const answerId = `landing-answer-${index}`;
          return (
            <div key={question} className="landing-faq-item">
              <h3>
                <button type="button" aria-expanded={open} aria-controls={answerId} onClick={() => setExpanded(open ? null : index)}>
                  {question}
                  <motion.span animate={{ rotate: open ? 45 : 0 }} transition={{ duration: 0.2 }} aria-hidden="true"><Plus size={20} /></motion.span>
                </button>
              </h3>
              <div id={answerId} aria-hidden={!open}>
                <AnimatePresence initial={false}>
                  {open && (
                    <motion.div className="landing-faq-answer" initial={reduced ? false : { height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: reduced ? 0 : 0.25, ease }}>
                      <p>{answer}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          );
        })}
      </Reveal>
    </section>
  );
}

export function HomePage() {
  const { isAuthenticated } = useApp();
  const joinTo = '/dashboard';
  const joinLabel = 'Get started';

  return (
    <MotionConfig reducedMotion="user">
      <div className="landing-page">
        <div className="landing-bg-media" aria-hidden="true">
          <video
            className="landing-bg-video"
            src="/motionsites-background-d8b9a42e.mp4"
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
          />
          <div className="landing-bg-scrim" />
        </div>
        <a className="landing-skip" href="#landing-main" onClick={() => document.getElementById('landing-main')?.focus({ preventScroll: true })}>Skip to content</a>
        <Header links={navigation} signedIn={isAuthenticated} />
        <main id="landing-main" tabIndex={-1}>
          <Hero joinTo={joinTo} joinLabel={joinLabel} />
          <LandingHighlights />
          <HowItWorks />
          <Skills />
          <CreditDemo />
          <Faq />
          <section className="landing-cta" aria-labelledby="landing-cta-title">
            <div className="landing-wrap">
              <Reveal className="landing-cta-copy">
                <h2 id="landing-cta-title">Ready for your<br /> first swap?</h2>
                <p>Start with {STARTER_CREDITS} credits and learn something you’ve been meaning to try.</p>
                <Link className="landing-button landing-button-light" to={joinTo}>{joinLabel}</Link>
              </Reveal>
            </div>
          </section>
        </main>
        <footer className="landing-footer">
          <div className="landing-wrap">
            <Reveal className="landing-footer-top">
              <div className="landing-footer-brand">
                <Logo variant="white" size="md" />
                <p>A skill to share.<br />A world to learn.</p>
                <span>Student to student. One swap at a time.</span>
              </div>
              <nav className="landing-footer-links" aria-label="Discover SwapSkill">
                <h2>Discover</h2>
                {navigation.map(({ label, href }) => <a key={href} href={href}>{label}</a>)}
              </nav>
              <nav className="landing-footer-links" aria-label="Your SwapSkill space">
                <h2>Your space</h2>
                <Link to="/dashboard">Dashboard <ArrowUpRight size={15} aria-hidden="true" /></Link>
                <Link to="/explore">Find a session</Link>
                <Link to="/host">Host a session</Link>
                <Link to="/sessions">My sessions</Link>
              </nav>
            </Reveal>
            <Reveal className="landing-footer-statement">
              <p>Stay curious<span>.</span></p>
              <span className="landing-footer-emblem" aria-hidden="true"><ArrowLeftRight strokeWidth={1.4} /></span>
            </Reveal>
            <div className="landing-footer-bottom">
              <small>© {new Date().getFullYear()} SwapSkill</small>
              <p><Sparkles size={14} aria-hidden="true" /> Built for learning together.</p>
              <span className="landing-footer-note">Skills are better shared.</span>
            </div>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}

export default HomePage;
