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
