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
