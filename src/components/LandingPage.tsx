import React, { useState } from 'react';
import {
  ArrowRight,
  CaretDown,
  Stack,
  Palette,
  BookOpen,
  CalendarBlank,
  DownloadSimple,
  Dress,
  Swatches,
  List,
  X,
} from '@phosphor-icons/react';
import { RevealBlock, TaglineReveal } from './MotionPrimitives';
import { Modal } from './Modal';

const FAQ_ITEMS = [
  {
    q: 'Does StyleMatrix connect to shopping sites or external fashion feeds?',
    a: 'No. StyleMatrix is a focused creative styling studio built for composing outfits, organizing personal pieces, and curating lookbooks without shopping clutter or store links.',
  },
  {
    q: 'Do I need API keys or paid subscriptions to run the studio?',
    a: 'Everything works directly inside the app with zero external API keys, no paid integrations, and no cloud account requirements. All records persist in local JSON files.',
  },
  {
    q: 'How does background removal work for uploaded clothing photos?',
    a: 'When you upload a garment photo on a plain backdrop, an optional local browser canvas tool removes matching edge colors before saving a transparent PNG to your local wardrobe.',
  },
  {
    q: 'Can StyleMatrix fit clothing onto a real human body photo?',
    a: 'No. StyleMatrix uses a transparent layer based composition canvas for flatlays, styling boards, and editorial lookbooks rather than simulated virtual try on.',
  },
  {
    q: 'What file formats can I export from Lookbook Creator and Export Studio?',
    a: 'You can export outfit boards and moodboards as sharp PNG images, export individual outfits or full multi page lookbooks as PDF documents, and download a JSON backup of your studio.',
  },
  {
    q: 'Are my wardrobe photos and saved outfits kept private per account?',
    a: 'Yes. Each account has password hashing via scrypt, protected API routes, and ownership checks so every wardrobe piece, palette, moodboard, and calendar plan belongs strictly to its owner.',
  },
  {
    q: 'Can I start right away without photographing my whole closet first?',
    a: 'Yes. Choose the optional editorial starter capsule during signup or from your dashboard to load 12 curated garments, layered outfits, color palettes, and a sample lookbook that you can edit or delete anytime.',
  },
  {
    q: 'Can I duplicate looks and arrange outfits by season or occasion?',
    a: 'Every outfit, lookbook, and project supports duplication, renaming, notes, seasonal collections for spring, summer, autumn, and winter, and scheduled dates in Outfit Calendar.',
  },
];

const WORKFLOW_STEPS = [
  {
    index: '01',
    title: 'Curate your wardrobe archive',
    body: 'Upload clothing photos with optional local background cleanup or pick structured starter pieces tagged by category, color, brand, and season.',
  },
  {
    index: '02',
    title: 'Compose on a layered canvas',
    body: 'Drag garments into place, resize, rotate, flip, adjust layer order, match harmonious palettes, and rely on undo, redo, zoom, and autosave.',
  },
  {
    index: '03',
    title: 'Publish lookbooks and schedules',
    body: 'Arrange finished looks into editorial spreads, assign outfits to dates on your calendar, organize projects, and export PNG or PDF editions.',
  },
];

const MODULES_SHOWCASE = [
  {
    icon: Stack,
    title: 'Outfit Composer',
    meta: 'Layer canvas · Undo and redo · Zoom',
    body: 'Combine tops, bottoms, dresses, outerwear, shoes, and accessories with transparent layering, rotation, opacity, and a clean preview mode.',
  },
  {
    icon: Dress,
    title: 'Digital Wardrobe',
    meta: 'Uploads · Background cleanup · Filters',
    body: 'Catalog garments by type, color, brand, season, occasion, and tags with local image uploads and corner flood fill transparency.',
  },
  {
    icon: Palette,
    title: 'Color Matching Studio',
    meta: 'Monochrome · Analogous · Complementary',
    body: 'Generate balanced harmonies from any anchor tone, save custom palettes, and compare matching pieces inside your wardrobe.',
  },
  {
    icon: Swatches,
    title: 'Style Board',
    meta: 'Moodboards · Swatches · Notes',
    body: 'Pin garments, fabric color blocks, and written direction notes on an open board for seasonal campaigns or capsule planning.',
  },
  {
    icon: BookOpen,
    title: 'Lookbook Creator',
    meta: 'Cover · Split · Grid spreads',
    body: 'Compose multi page editorial collections linked directly to your saved outfits, duplicate editions, and export landscape PDF files.',
  },
  {
    icon: CalendarBlank,
    title: 'Calendar and Projects',
    meta: 'Schedules · Seasonal edits · Backups',
    body: 'Assign outfits to real dates and occasions, group work inside projects, apply six styling templates, and export PNG, PDF, or JSON archives.',
  },
];

export const LandingPage: React.FC<{
  onOpenAuth: (mode: 'login' | 'register') => void;
}> = ({ onOpenAuth }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null);

  const navLinks = [
    { href: '#studio', label: 'Studio' },
    { href: '#editorial', label: 'Editorial' },
    { href: '#workflow', label: 'Workflow' },
    { href: '#faq', label: 'FAQ' },
  ];

  const handleNavClick = () => setMobileMenuOpen(false);

  return (
    <div className="min-h-screen bg-[#F3EFE7] text-[#302923]">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      {/* Floating centered navigation bar */}
      <header className="fixed top-4 inset-x-0 z-40 px-4 flex justify-center pointer-events-none">
        <div className="pointer-events-auto flex items-center justify-between gap-8 px-5 py-2.5 rounded-2xl bg-[#FAF8F4]/88 backdrop-blur-md border border-[#D6CEBE] max-w-[920px] w-full sm:w-auto">
          <a
            href="#top"
            className="heading-6 text-[#302923] whitespace-nowrap shrink-0"
            aria-label="StyleMatrix home"
          >
            StyleMatrix
          </a>

          <nav className="hidden md:flex items-center gap-6" aria-label="Primary navigation">
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="title-4 text-[#5A4F46] hover:text-[#302923] transition-colors duration-300 whitespace-nowrap shrink-0 hover:underline underline-offset-4"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="hidden sm:inline-flex items-center justify-center px-3 py-2 rounded-lg bg-[#302923] text-[#F3EFE7] hover:bg-[#423931] button-sm whitespace-nowrap shrink-0 btn-press"
            >
              Open studio
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden w-11 h-11 flex items-center justify-center rounded-lg border border-[#D6CEBE] bg-[#F3EFE7] text-[#302923] btn-press"
            >
              <span
                style={{ transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)' }}
                className={`transition-transform duration-500 ${mobileMenuOpen ? 'rotate-90' : 'rotate-0'}`}
              >
                {mobileMenuOpen ? <X size={20} /> : <List size={20} />}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Full height mobile menu */}
      <div
        className={`fixed inset-0 z-30 md:hidden bg-[#F3EFE7]/95 backdrop-blur-lg transition-opacity duration-500 ${
          mobileMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        style={{ transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)' }}
        aria-hidden={!mobileMenuOpen}
      >
        <div className="h-full flex flex-col justify-center px-8 gap-6">
          {navLinks.map((item, idx) => (
            <a
              key={item.href}
              href={item.href}
              onClick={handleNavClick}
              style={{
                transitionDelay: mobileMenuOpen ? `${Math.min(idx * 60, 240)}ms` : '0ms',
                transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
              }}
              className={`menu-link-item heading-3 text-[#302923] transition-[opacity,transform] duration-500 ${
                mobileMenuOpen ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
              }`}
            >
              {item.label}
            </a>
          ))}
          <div className="h-px bg-[#D6CEBE] my-2" />
          <div
            style={{
              transitionDelay: mobileMenuOpen ? '300ms' : '0ms',
              transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
            }}
            className={`menu-link-item flex flex-col gap-3 transition-[opacity,transform] duration-500 ${
              mobileMenuOpen ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAuth('register');
              }}
              className="w-full py-3 px-4 rounded-lg bg-[#302923] text-[#F3EFE7] button-md btn-press"
            >
              Create free studio
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAuth('login');
              }}
              className="w-full py-3 px-4 rounded-lg border border-[#B8AE9B] bg-[#FAF8F4] text-[#302923] button-md btn-press"
            >
              Sign in
            </button>
          </div>
        </div>
      </div>

      <main id="main-content">
        {/* HERO SECTION */}
        <section id="top" className="pt-28 pb-16 sm:pt-36 sm:pb-24 px-6">
          <div className="max-w-[1240px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <h1 className="heading-1 hero-text-gradient max-w-[680px] mb-6">
                <span className="block">Build looks</span>
                <span className="block">Define style</span>
              </h1>
              <p className="body-3 text-[#5A4F46] max-w-[680px] mb-8">
                A calm digital fashion styling studio for arranging outfits, organizing personal wardrobes, matching color palettes, and publishing editorial lookbooks without shopping noise.
              </p>

              <div className="flex flex-wrap items-center gap-4 mb-8">
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#302923] text-[#F3EFE7] hover:bg-[#423931] button-md whitespace-nowrap btn-press"
                >
                  <span>Create free studio</span>
                  <ArrowRight size={18} weight="regular" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="title-4 text-[#302923] underline underline-offset-4 hover:text-[#8F545E] transition-colors duration-300 whitespace-nowrap py-2"
                >
                  Sign in to existing studio
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 caption-4 text-[#6C6055]">
                <span>Local JSON archive</span>
                <span aria-hidden="true">·</span>
                <span>Zero external APIs</span>
                <span aria-hidden="true">·</span>
                <span>PNG and PDF exports</span>
              </div>
            </div>

            <div className="lg:col-span-6 flex">
              <div className="w-full rounded-2xl overflow-hidden border border-[#D6CEBE] bg-[#EAE4D8] aspect-[4/3] lg:aspect-auto lg:h-full">
                <img
                  src="/src/assets/images/hero_atelier_flatlay_1798433171592.jpg"
                  alt="Overhead editorial flatlay with an espresso wool blazer, dusty rose silk scarf, ivory pleated trousers, and leather loafers"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        <div className="max-w-[1240px] mx-auto px-6">
          <div className="h-px bg-[#D6CEBE]" />
        </div>

        {/* FEATURE MODULES SHOWCASE */}
        <section id="studio" className="py-20 sm:py-24 px-6">
          <div className="max-w-[1240px] mx-auto">
            <RevealBlock className="max-w-[680px] mb-12">
              <h2 className="heading-3 text-[#302923] mb-4">
                Twelve styling tools inside one quiet workspace
              </h2>
              <p className="body-3 text-[#5A4F46]">
                Every module connects to your local wardrobe so a single uploaded garment moves smoothly from outfit composer to moodboard, lookbook spread, and calendar schedule.
              </p>
            </RevealBlock>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {MODULES_SHOWCASE.map((mod, idx) => {
                const Icon = mod.icon;
                return (
                  <RevealBlock key={mod.title} delayMs={idx * 60}>
                    <article className="h-full p-6 rounded-2xl bg-[#FAF8F4] border border-[#D6CEBE] flex flex-col">
                      <div className="w-10 h-10 rounded-lg bg-[#EAE4D8] text-[#302923] flex items-center justify-center mb-5 shrink-0">
                        <Icon size={20} weight="regular" />
                      </div>
                      <h3 className="title-2 text-[#302923] mb-1">{mod.title}</h3>
                      <p className="caption-5 text-[#6C6055] mb-3">{mod.meta}</p>
                      <p className="body-6 text-[#5A4F46]">{mod.body}</p>
                    </article>
                  </RevealBlock>
                );
              })}
            </div>
          </div>
        </section>

        {/* MANDATORY TAGLINE REVEAL SECTION */}
        <section className="py-20 sm:py-24 px-6 bg-[#EAE4D8]">
          <div className="max-w-[1240px] mx-auto">
            <TaglineReveal
              lines={[
                'Your wardrobe deserves a calm table',
                'Compose intentional looks without noise',
                'Keep every seasonal edit in one place',
              ]}
            />
          </div>
        </section>

        {/* EDITORIAL PREVIEW GRID */}
        <section id="editorial" className="py-20 sm:py-24 px-6">
          <div className="max-w-[1240px] mx-auto">
            <RevealBlock className="max-w-[680px] mb-12">
              <h2 className="heading-3 text-[#302923] mb-4">
                Designed like a fashion monograph, built for daily work
              </h2>
              <p className="body-3 text-[#5A4F46]">
                Warm ivory paper surfaces, deep espresso anchors, dusty rose highlights, and muted olive accents keep garments legible while you evaluate color and proportion.
              </p>
            </RevealBlock>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <RevealBlock className="lg:col-span-5 flex flex-col gap-6">
                <div className="rounded-2xl overflow-hidden border border-[#D6CEBE] bg-[#EAE4D8] aspect-[3/4]">
                  <img
                    src="/src/assets/images/lookbook_editorial_spread_1798433173850.jpg"
                    alt="Minimalist fashion lookbook study with a tailored warm ivory trench coat over espresso trousers"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-6 rounded-2xl border border-[#D6CEBE] bg-[#FAF8F4]">
                  <p className="caption-4 text-[#6C6055] mb-1">Lookbook Creator</p>
                  <p className="title-2 text-[#302923] mb-2">Multi page editorial spreads</p>
                  <p className="body-6 text-[#5A4F46]">
                    Pair saved outfits with cover titles, palette swatches, and styling notes before exporting clean landscape PDF editions.
                  </p>
                </div>
              </RevealBlock>

              <RevealBlock delayMs={100} className="lg:col-span-7 flex flex-col gap-6">
                <div className="rounded-2xl overflow-hidden border border-[#D6CEBE] bg-[#EAE4D8] aspect-[4/3]">
                  <img
                    src="/src/assets/images/editorial_moodboard_table_1798433170580.jpg"
                    alt="Stylist moodboard desk showing fabric swatches in ivory, espresso, dusty rose, and olive beside brass shears"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 flex-1">
                  <div className="p-6 rounded-2xl border border-[#D6CEBE] bg-[#FAF8F4] flex flex-col justify-between">
                    <div>
                      <p className="caption-4 text-[#6C6055] mb-1">Core palette</p>
                      <p className="title-2 text-[#302923] mb-3">Grounded editorial tones</p>
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {[
                        { name: 'Ivory', hex: '#F3EFE7' },
                        { name: 'Espresso', hex: '#302923' },
                        { name: 'Rose', hex: '#B87983' },
                        { name: 'Olive', hex: '#92927A' },
                      ].map((sw) => (
                        <div key={sw.hex} className="text-left">
                          <div
                            style={{ backgroundColor: sw.hex }}
                            className="h-12 rounded-lg border border-[#D6CEBE] mb-1.5"
                          />
                          <p className="caption-5 text-[#5A4F46]">{sw.name}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="p-6 rounded-2xl border border-[#D6CEBE] bg-[#FAF8F4] flex flex-col justify-between">
                    <div>
                      <p className="caption-4 text-[#6C6055] mb-1">Export Studio</p>
                      <p className="title-2 text-[#302923] mb-2">Ready for presentations</p>
                      <p className="body-6 text-[#5A4F46]">
                        Download high resolution PNG look sheets, landscape PDF lookbooks, or a complete JSON backup from your local server.
                      </p>
                    </div>
                    <div className="flex items-center gap-2 caption-4 text-[#302923] mt-4">
                      <DownloadSimple size={16} />
                      <span>PNG · PDF · JSON backup</span>
                    </div>
                  </div>
                </div>
              </RevealBlock>
            </div>
          </div>
        </section>

        <div className="max-w-[1240px] mx-auto px-6">
          <div className="h-px bg-[#D6CEBE]" />
        </div>

        {/* HOW IT WORKS */}
        <section id="workflow" className="py-20 sm:py-24 px-6">
          <div className="max-w-[1240px] mx-auto">
            <RevealBlock className="max-w-[680px] mb-12">
              <h2 className="heading-3 text-[#302923] mb-4">How it works</h2>
              <p className="body-3 text-[#5A4F46]">
                Move from loose garments to structured seasonal collections in three direct steps.
              </p>
            </RevealBlock>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {WORKFLOW_STEPS.map((step, idx) => (
                <RevealBlock key={step.index} delayMs={idx * 80}>
                  <div className="h-full flex flex-col">
                    <span className="heading-4 text-[#8F545E] tabular mb-4">{step.index}.</span>
                    <div className="h-px bg-[#D6CEBE] mb-5" />
                    <h3 className="title-1 text-[#302923] mb-3">{step.title}</h3>
                    <p className="body-6 text-[#5A4F46]">{step.body}</p>
                  </div>
                </RevealBlock>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="py-20 sm:py-24 px-6 bg-[#FAF8F4]">
          <div className="max-w-[820px] mx-auto">
            <RevealBlock className="mb-12">
              <h2 className="heading-3 text-[#302923] mb-3">Frequently asked questions</h2>
              <p className="body-3 text-[#5A4F46]">
                Straight answers about privacy, storage, exports, and browser image editing.
              </p>
            </RevealBlock>

            <div className="space-y-3">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={item.q}
                    className="rounded-xl border border-[#D6CEBE] bg-[#F3EFE7] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#EAE4D8] transition-colors duration-300"
                    >
                      <span className="title-3 text-[#302923]">{item.q}</span>
                      <CaretDown
                        size={18}
                        className={`shrink-0 text-[#5A4F46] transition-transform duration-300 ${
                          isOpen ? 'rotate-180' : 'rotate-0'
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-5">
                        <div className="h-px bg-[#D6CEBE] mb-4" />
                        <p className="body-6 text-[#5A4F46]">{item.a}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="py-20 sm:py-24 px-6 bg-[#302923] text-[#F3EFE7]">
          <div className="max-w-[1240px] mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
            <div className="max-w-[680px]">
              <h2 className="heading-2 text-[#F3EFE7] mb-4">
                Start building your personal look archive today
              </h2>
              <p className="body-3 text-[#EAE4D8]">
                Free to use locally with no credit card, no advertising feeds, and full ownership of every exported board and JSON file.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#F3EFE7] text-[#302923] hover:bg-[#EAE4D8] button-md whitespace-nowrap shrink-0 btn-press"
            >
              <span>Create free studio</span>
              <ArrowRight size={18} />
            </button>
          </div>
        </section>
      </main>

      {/* QUIET FOOTER */}
      <footer className="py-12 px-6 bg-[#F3EFE7]">
        <div className="max-w-[1240px] mx-auto">
          <div className="h-px bg-[#D6CEBE] mb-8" />
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div>
              <p className="heading-6 text-[#302923]">StyleMatrix</p>
              <p className="caption-5 text-[#6C6055] mt-1">
                Build Looks. Define Style.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-6 caption-2 text-[#5A4F46]">
              <a href="#studio" className="hover:text-[#302923] transition-colors">Studio</a>
              <a href="#editorial" className="hover:text-[#302923] transition-colors">Editorial</a>
              <a href="#faq" className="hover:text-[#302923] transition-colors">FAQ</a>
              <button
                type="button"
                onClick={() => setLegalModal('privacy')}
                className="hover:text-[#302923] transition-colors"
              >
                Privacy
              </button>
              <button
                type="button"
                onClick={() => setLegalModal('terms')}
                className="hover:text-[#302923] transition-colors"
              >
                Terms
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="hover:text-[#302923] transition-colors"
              >
                Sign in
              </button>
            </div>
          </div>
        </div>
      </footer>

      <Modal
        open={legalModal === 'privacy'}
        onClose={() => setLegalModal(null)}
        title="Privacy policy"
      >
        <div className="space-y-4 body-6 text-[#5A4F46]">
          <p>
            StyleMatrix stores account records, uploaded images, outfits, moodboards, and lookbooks inside local files owned by this studio instance.
          </p>
          <p>
            Passwords are salted and hashed with scrypt before saving. No personal wardrobe images or styling notes are sent to external APIs, trackers, or advertising networks.
          </p>
          <p>
            You may export a complete JSON backup of your records at any time from Settings or Export Studio.
          </p>
        </div>
      </Modal>

      <Modal
        open={legalModal === 'terms'}
        onClose={() => setLegalModal(null)}
        title="Terms of use"
      >
        <div className="space-y-4 body-6 text-[#5A4F46]">
          <p>
            StyleMatrix is provided as a creative fashion styling workspace. You retain full ownership of all uploaded images, palettes, moodboards, and lookbooks you create inside your account.
          </p>
          <p>
            Only upload images you hold permission to store and edit. Background removal operates strictly inside your browser canvas on a best effort basis for plain studio backgrounds.
          </p>
        </div>
      </Modal>
    </div>
  );
};
