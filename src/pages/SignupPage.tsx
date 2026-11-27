import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { Eye, EyeOff, Mail, Lock, User as UserIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// Curated fluid marble acrylic art slides matching the reference aesthetic
const ART_SLIDES = [
  {
    id: 1,
    image: '/auth-art-exact.jpg',
    fallback: 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&w=1600&q=85',
    title: 'Start Your Skill Exchange Journey',
    subtitle: 'Join hundreds of campus peers trading 30m knowledge sessions. Zero cash needed.',
  },
  {
    id: 2,
    image: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1600&q=85',
    fallback: '/auth-art-exact.jpg',
    title: 'Claim 2 Free Starter Credits',
    subtitle: 'Sign up with your campus email and immediately book your first learning session.',
  },
  {
    id: 3,
    image: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=1600&q=85',
    fallback: '/auth-art-exact.jpg',
    title: 'Verified Student Community',
    subtitle: 'Safe, escrow-protected peer mentorship across technical and creative disciplines.',
  },
];

export const SignupPage: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);

  const navigate = useNavigate();
  const { addToast, switchUserRole } = useApp();

  // Subtle auto-advance for fluid art carousel
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % ART_SLIDES.length);
    }, 7000);
    return () => clearInterval(timer);
  }, []);

  const handleSignup = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name || !email || !password || !confirmPassword) {
      setError('Please fill in all required fields.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      addToast(
        'Account created successfully!',
        'Welcome to SwapSkill! 2 free starter credits added to your wallet.',
        'success'
      );
      navigate('/onboarding');
    }, 600);
  };

  const quickDemoLogin = (role: 'student' | 'admin') => {
    switchUserRole(role);
    addToast(
      role === 'admin' ? 'Signed in as Demo Admin' : 'Signed in as Alex Chen',
      'Demo student session active.',
      'success'
    );
    navigate(role === 'admin' ? '/admin' : '/dashboard');
  };

  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row bg-white selection:bg-[#2563EB] selection:text-white">
      {/* ── Left Form Column (Pure White, Crisp Layout) ── */}
      <div className="w-full md:w-1/2 min-h-screen flex flex-col justify-between p-6 sm:p-10 lg:p-14 xl:p-16 relative">
        {/* Top Header: Brand Logo & Backlink */}
        <div className="flex items-center justify-between mb-8">
          <Link to="/" className="flex items-center gap-2.5 group">
            {/* Isometric 3D Hexagon/Cube Logo matching reference */}
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#2563EB] to-[#38BDF8] p-0.5 shadow-sm group-hover:scale-105 transition-transform flex items-center justify-center">
              <svg viewBox="0 0 24 24" className="w-5 h-5 text-white stroke-[2.2] fill-none stroke-current" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                <line x1="12" y1="22.08" x2="12" y2="12" />
              </svg>
            </div>
            <span className="font-heading font-extrabold text-xl text-[#0F172A] tracking-tight">
              SwapSkill
            </span>
          </Link>

          {/* Quick Demo Access Pills */}
          <div className="flex items-center gap-1.5 text-[11px]">
            <span className="text-slate-400 hidden sm:inline mr-1">Demo login:</span>
            <button
              type="button"
              onClick={() => quickDemoLogin('student')}
              className="px-2.5 py-1 rounded-lg bg-[#EFF6FF] text-[#2563EB] font-bold hover:bg-[#DBEAFE] transition-colors cursor-pointer"
              title="Sign in instantly as student Alex Chen"
            >
              Student
            </button>
            <button
              type="button"
              onClick={() => quickDemoLogin('admin')}
              className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-bold hover:bg-slate-200 transition-colors cursor-pointer"
              title="Sign in as Administrator"
            >
              Admin
            </button>
          </div>
        </div>

        {/* Center Container: Main Sign Up Form */}
        <div className="max-w-[380px] w-full mx-auto my-auto py-4">
          <div className="mb-8">
            <span className="text-xs sm:text-sm font-medium text-slate-500 block mb-1">
              Start your journey
            </span>
            <h1 className="text-2xl sm:text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight">
              Sign Up to SwapSkill
            </h1>
          </div>

          {error && (
            <div className="mb-5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSignup} className="space-y-4">
            {/* Outlined Floating Full Name Field */}
            <div className="relative">
              <label
                htmlFor="signup-name"
                className="absolute -top-2.5 left-3 bg-white px-1.5 text-[11px] font-semibold text-slate-500 tracking-wide pointer-events-none z-10"
              >
                Full Name
              </label>
              <div className="relative">
                <input
                  id="signup-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Chen"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm text-[#0F172A] placeholder:text-slate-300 focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 transition-all bg-white"
                  required
                />
                <UserIcon className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5 pointer-events-none" />
              </div>
            </div>

            {/* Outlined Floating E-mail Field */}
            <div className="relative pt-1">
              <label
                htmlFor="signup-email"
                className="absolute -top-1.5 left-3 bg-white px-1.5 text-[11px] font-semibold text-slate-500 tracking-wide pointer-events-none z-10"
              >
                E-mail
              </label>
              <div className="relative">
                <input
                  id="signup-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="example@email.com"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm text-[#0F172A] placeholder:text-slate-300 focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 transition-all bg-white"
                  required
                />
                <Mail className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5 pointer-events-none" />
              </div>
            </div>

            {/* Outlined Floating Password Field */}
            <div className="relative pt-1">
              <label
                htmlFor="signup-password"
                className="absolute -top-1.5 left-3 bg-white px-1.5 text-[11px] font-semibold text-slate-500 tracking-wide pointer-events-none z-10"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="signup-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm text-[#0F172A] placeholder:text-slate-300 focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 transition-all bg-white"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Outlined Floating Confirm Password Field */}
            <div className="relative pt-1">
              <label
                htmlFor="signup-confirm-password"
                className="absolute -top-1.5 left-3 bg-white px-1.5 text-[11px] font-semibold text-slate-500 tracking-wide pointer-events-none z-10"
              >
                Confirm Password
              </label>
              <div className="relative">
                <input
                  id="signup-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm text-[#0F172A] placeholder:text-slate-300 focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 transition-all bg-white"
                  required
                />
                <Lock className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5 pointer-events-none" />
              </div>
            </div>

            {/* Solid Vibrant Blue Action Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] active:bg-[#1E40AF] text-white font-bold text-sm shadow-sm hover:shadow transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 mt-2"
            >
              {isLoading ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Creating Account...</span>
                </>
              ) : (
                <span>Sign Up</span>
              )}
            </button>
          </form>

          {/* Centered Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200/80" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white px-3 text-slate-400 font-medium">
                or sign up with
              </span>
            </div>
          </div>

          {/* Social Logins: Facebook, Google, Apple */}
          <div className="grid grid-cols-3 gap-3">
            {/* Facebook */}
            <button
              type="button"
              onClick={() => quickDemoLogin('student')}
              className="h-11 rounded-xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 flex items-center justify-center transition-all cursor-pointer group shadow-2xs"
              aria-label="Sign up with Facebook"
            >
              <svg className="w-5 h-5 fill-[#1877F2] group-hover:scale-105 transition-transform" viewBox="0 0 24 24">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
              </svg>
            </button>

            {/* Google */}
            <button
              type="button"
              onClick={() => quickDemoLogin('student')}
              className="h-11 rounded-xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 flex items-center justify-center transition-all cursor-pointer group shadow-2xs"
              aria-label="Sign up with Google"
            >
              <svg className="w-5 h-5 group-hover:scale-105 transition-transform" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
            </button>

            {/* Apple */}
            <button
              type="button"
              onClick={() => quickDemoLogin('student')}
              className="h-11 rounded-xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 flex items-center justify-center transition-all cursor-pointer group shadow-2xs"
              aria-label="Sign up with Apple"
            >
              <svg className="w-5 h-5 fill-slate-900 group-hover:scale-105 transition-transform" viewBox="0 0 24 24">
                <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 4.88c.61-.75 1.04-1.8 0.92-2.88-.91.04-2 .61-2.64 1.36-.56.64-1.05 1.7-0.92 2.76 1.02.08 2.03-.51 2.64-1.24z" />
              </svg>
            </button>
          </div>
        </div>

        {/* Bottom Switch Link */}
        <div className="pt-6 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <div>
            Have an account?{' '}
            <Link to="/login" className="text-[#2563EB] font-bold hover:underline">
              Sign in
            </Link>
          </div>
          <Link to="/" className="text-slate-400 hover:text-slate-600 transition-colors">
            ← Home
          </Link>
        </div>
      </div>

      {/* ── Right Art Column (Full Bleed Fluid Marble Acrylic Art) ── */}
      <div className="hidden md:block md:w-1/2 min-h-screen relative overflow-hidden bg-slate-950">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeSlide}
            initial={{ opacity: 0, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
            className="absolute inset-0"
          >
            <img
              src={ART_SLIDES[activeSlide].image}
              alt="Fluid Marble Art"
              className="w-full h-full object-cover object-center"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                if (target.src !== ART_SLIDES[activeSlide].fallback) {
                  target.src = ART_SLIDES[activeSlide].fallback;
                }
              }}
            />
          </motion.div>
        </AnimatePresence>

        {/* Ambient Overlay for contrast and rich fluid depth */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/10 pointer-events-none" />

        {/* Bottom-Right Carousel Indicator Pills matching reference */}
        <div className="absolute bottom-8 right-8 z-20 flex items-center gap-1.5">
          {ART_SLIDES.map((slide, idx) => (
            <button
              key={slide.id}
              onClick={() => setActiveSlide(idx)}
              className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                activeSlide === idx
                  ? 'w-7 bg-white shadow-sm'
                  : 'w-2 bg-white/50 hover:bg-white/80'
              }`}
              aria-label={`Switch to art slide ${idx + 1}`}
            />
          ))}
        </div>

        {/* Floating subtle caption pill */}
        <div className="absolute bottom-8 left-8 right-24 z-20 pointer-events-none">
          <p className="text-white font-heading font-extrabold text-lg sm:text-xl drop-shadow-md">
            {ART_SLIDES[activeSlide].title}
          </p>
          <p className="text-white/85 text-xs mt-1 max-w-sm drop-shadow-sm">
            {ART_SLIDES[activeSlide].subtitle}
          </p>
        </div>
      </div>
    </div>
  );
};
