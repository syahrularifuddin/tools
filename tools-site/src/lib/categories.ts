import type { CategoryId } from './types';

export interface Category { id: CategoryId; name: string; icon: string; blurb: string }

export const categories: Category[] = [
  { id: 'converters', name: 'Converters', icon: 'arrow-left-right', blurb: 'Units, number bases and numerals.' },
  { id: 'finance', name: 'Money & finance', icon: 'wallet', blurb: 'Interest, loans, prices, pay and bills.' },
  { id: 'math', name: 'Math', icon: 'sigma', blurb: 'Calculators, fractions, primes and statistics.' },
  { id: 'time', name: 'Date & time', icon: 'calendar', blurb: 'Timestamps, time zones and date arithmetic.' },
  { id: 'timers', name: 'Timers', icon: 'timer', blurb: 'Stopwatch, countdown and focus rounds.' },
  { id: 'qr', name: 'QR & barcodes', icon: 'qr-code', blurb: 'Make and read QR codes and barcodes.' },
  { id: 'random', name: 'Random', icon: 'dices', blurb: 'Fair numbers, picks, colours and dice.' },
  { id: 'health', name: 'Health & fitness', icon: 'heart-pulse', blurb: 'BMI, energy needs and running pace.' },
  { id: 'design', name: 'Design & screen', icon: 'ruler', blurb: 'Ratios, resolutions, CSS units and grids.' },
  { id: 'audio', name: 'Audio', icon: 'audio-lines', blurb: 'Tones, noise and a metronome.' },
];

export const categoryById = Object.fromEntries(categories.map((c) => [c.id, c])) as Record<CategoryId, Category>;
