import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeSlash, Check } from '@phosphor-icons/react';
import { apiRequest, setAuthToken } from '../lib/api';
import type { User } from '../types';

export const AuthScreen: React.FC<{
  initialMode?: 'login' | 'register';
  onSuccess: (user: User) => void;
  onBack: () => void;
}> = ({ initialMode = 'register', onSuccess, onBack }) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loadStarter, setLoadStarter] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanEmail = email.trim();
    if (mode === 'register' && name.trim().length < 2) {
      setError('Enter your full name to create a studio.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < (mode === 'register' ? 8 : 1)) {
      setError(
        mode === 'register'
          ? 'Choose a password with at least 8 characters.'
          : 'Enter your password.',
      );
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const payload =
        mode === 'register'
          ? { name: name.trim(), email: cleanEmail, password, loadStarter }
          : { email: cleanEmail, password };

      const result = await apiRequest<{ user: User; token: string }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setAuthToken(result.token);
      onSuccess(result.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F3EFE7] text-[#302923] flex flex-col">
      <header className="px-6 py-4 flex items-center justify-between max-w-[1280px] w-full mx-auto">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 button-sm text-[#302923] hover:text-[#8F545E] transition-colors duration-300"
        >
          <ArrowLeft size={16} weight="regular" />
          <span>Back to overview</span>
        </button>
        <span className="heading-6 text-[#302923] whitespace-nowrap">StyleMatrix</span>
      </header>

      <main className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-[1040px] grid grid-cols-1 lg:grid-cols-2 bg-[#FAF8F4] border border-[#D6CEBE] rounded-2xl overflow-hidden items-stretch">
          {/* Editorial visual side */}
          <div className="hidden lg:block relative bg-[#EAE4D8] min-h-[540px]">
            <img
              src="/src/assets/images/wardrobe_rack_curated_1798433175772.jpg"
              alt="Curated neutral capsule wardrobe hanging on a matte espresso rail"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 p-8 bg-[#302923]/78 text-[#F3EFE7]">
              <p className="caption-4 text-[#EAE4D8] mb-2">Private studio workspace</p>
              <p className="heading-5 text-[#F3EFE7] mb-2">Build looks with calm precision</p>
              <p className="body-6 text-[#EAE4D8]">
                Every wardrobe item, moodboard, palette, and lookbook saves directly to your local studio archive.
              </p>
            </div>
          </div>

          {/* Form side */}
          <div className="p-8 sm:p-10 flex flex-col justify-center">
            <div className="mb-8">
              <div className="inline-flex p-1 bg-[#EAE4D8] rounded-xl mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError('');
                  }}
                  className={`px-4 py-2 rounded-lg button-sm whitespace-nowrap btn-press ${
                    mode === 'register'
                      ? 'bg-[#FAF8F4] text-[#302923]'
                      : 'text-[#5A4F46] hover:text-[#302923]'
                  }`}
                >
                  Create account
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                  }}
                  className={`px-4 py-2 rounded-lg button-sm whitespace-nowrap btn-press ${
                    mode === 'login'
                      ? 'bg-[#FAF8F4] text-[#302923]'
                      : 'text-[#5A4F46] hover:text-[#302923]'
                  }`}
                >
                  Sign in
                </button>
              </div>

              <h1 className="heading-4 text-[#302923] mb-2">
                {mode === 'register' ? 'Open your styling studio' : 'Return to your archive'}
              </h1>
              <p className="body-6 text-[#5A4F46]">
                {mode === 'register'
                  ? 'Start organizing garments and composing layered outfits in local storage.'
                  : 'Enter your email and password to open your saved looks and collections.'}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-6 p-3 rounded-lg border border-[#9B3B3B] bg-[#F4E6E6] text-[#7D2B2B] body-6"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-name" className="block title-4 text-[#302923] mb-2">
                    Full name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Clara Bennett"
                    autoComplete="name"
                    className="w-full px-3 py-2.5 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] text-[#302923] body-6 placeholder:text-[#8E8276] focus:border-[#302923]"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block title-4 text-[#302923] mb-2">
                  Email address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="clara@ateliermail.com"
                  autoComplete="email"
                  className="w-full px-3 py-2.5 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] text-[#302923] body-6 placeholder:text-[#8E8276] focus:border-[#302923]"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="block title-4 text-[#302923] mb-2">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'register' ? 'Minimum 8 characters' : 'Your password'}
                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                    className="w-full px-3 py-2.5 pr-11 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] text-[#302923] body-6 placeholder:text-[#8E8276] focus:border-[#302923]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-md text-[#5A4F46] hover:text-[#302923]"
                  >
                    {showPassword ? <EyeSlash size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {mode === 'register' && (
                <label className="flex items-start gap-3 p-3 rounded-lg border border-[#E2DACB] bg-[#F3EFE7] cursor-pointer">
                  <span
                    className={`mt-0.5 w-5 h-5 rounded flex items-center justify-center border shrink-0 transition-colors ${
                      loadStarter
                        ? 'bg-[#302923] border-[#302923] text-[#F3EFE7]'
                        : 'bg-[#FFFFFF] border-[#B8AE9B]'
                    }`}
                  >
                    {loadStarter && <Check size={13} weight="bold" />}
                  </span>
                  <input
                    type="checkbox"
                    checked={loadStarter}
                    onChange={(e) => setLoadStarter(e.target.checked)}
                    className="sr-only"
                  />
                  <span className="text-left">
                    <span className="block title-4 text-[#302923]">Include editorial starter capsule</span>
                    <span className="block caption-5 text-[#5A4F46] mt-0.5">
                      Adds 12 neutral garments, 3 layered outfits, 2 palettes, a moodboard, and an editable lookbook.
                    </span>
                  </span>
                </label>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-lg bg-[#302923] text-[#F3EFE7] hover:bg-[#423931] disabled:opacity-60 button-md btn-press mt-2"
              >
                {submitting
                  ? mode === 'register'
                    ? 'Creating studio'
                    : 'Signing in'
                  : mode === 'register'
                    ? 'Create free studio'
                    : 'Sign in to studio'}
              </button>
            </form>

            <p className="caption-5 text-[#6C6055] mt-6">
              Passwords are hashed with scrypt before saving. No external APIs or paid accounts required.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};
