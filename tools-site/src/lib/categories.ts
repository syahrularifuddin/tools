import type { CategoryId } from './types';

export interface Category { id: CategoryId; name: string; icon: string; blurb: string }

export const categories: Category[] = [
  { id: 'converters', name: 'Converters', icon: 'arrow-left-right', blurb: 'Units, number bases and numerals.' },
  { id: 'math', name: 'Math', icon: 'sigma', blurb: 'Calculators, fractions, primes and statistics.' },
  { id: 'finance', name: 'Money & finance', icon: 'wallet', blurb: 'Interest, loans, prices, pay and bills.' },
  { id: 'business', name: 'Business', icon: 'briefcase', blurb: 'Invoices, receipts, margins and marketing metrics.' },
  { id: 'time', name: 'Date & time', icon: 'calendar', blurb: 'Timestamps, time zones and date arithmetic.' },
  { id: 'timers', name: 'Timers', icon: 'timer', blurb: 'Stopwatch, countdown and focus rounds.' },
  { id: 'developer', name: 'Developer', icon: 'code-xml', blurb: 'Encoders, formatters, generators and network maths.' },
  { id: 'data', name: 'Data', icon: 'table-2', blurb: 'JSON, CSV and YAML: format, convert, analyse.' },
  { id: 'text', name: 'Text', icon: 'type', blurb: 'Count, clean, convert and style text.' },
  { id: 'images', name: 'Images', icon: 'image', blurb: 'Compress, convert, resize, edit and frame images.' },
  { id: 'pdf', name: 'PDF', icon: 'file-text', blurb: 'Merge, split, edit, convert and protect PDFs.' },
  { id: 'files', name: 'Files', icon: 'folder-open', blurb: 'Archives, hashes, file types and batch renames.' },
  { id: 'security', name: 'Security', icon: 'shield-check', blurb: 'Passwords, keys, encryption and metadata removal.' },
  { id: 'design', name: 'Design & screen', icon: 'ruler', blurb: 'Colours, CSS generators, ratios and units.' },
  { id: 'audio', name: 'Audio', icon: 'audio-lines', blurb: 'Tones, noise, metronome and audio file editing.' },
  { id: 'video', name: 'Video & recording', icon: 'clapperboard', blurb: 'Trim, convert and inspect video; record screen, camera and voice.' },
  { id: 'social', name: 'Social', icon: 'share-2', blurb: 'Post images, captions, hashtags and Unicode text styles.' },
  { id: 'qr', name: 'QR & barcodes', icon: 'qr-code', blurb: 'Make and read QR codes and barcodes.' },
  { id: 'random', name: 'Random', icon: 'dices', blurb: 'Fair numbers, picks, colours and dice.' },
  { id: 'health', name: 'Health & fitness', icon: 'heart-pulse', blurb: 'BMI, energy needs and running pace.' },
];

export const categoryById = Object.fromEntries(categories.map((c) => [c.id, c])) as Record<CategoryId, Category>;
