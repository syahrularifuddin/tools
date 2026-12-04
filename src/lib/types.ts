export type CategoryId =
  | 'converters' | 'finance' | 'math' | 'time' | 'timers'
  | 'qr' | 'random' | 'health' | 'design' | 'audio'
  | 'developer' | 'data' | 'text' | 'images' | 'pdf' | 'files' | 'security' | 'video' | 'social' | 'business';

/** Lean metadata: this object ships in the search index, so keep it small. */
export interface ToolMeta {
  slug: string;
  name: string;
  /** One line, shown under the title and in cards. */
  description: string;
  category: CategoryId;
  keywords?: string[];
  aliases?: string[];
  /** lucide icon name, kebab-case, e.g. "trending-up" */
  icon: string;
  featured?: boolean;
  /** Preset tools: folder of the engine whose Tool.svelte renders this page. */
  engine?: string;
  /** Props passed to the engine's Tool.svelte (presets). */
  props?: Record<string, string | number | boolean>;
  /** Slugs of related tools. Same-category tools fill the rest. */
  related?: string[];
}

/** Build-time only extras (not in the search index). */
export interface ToolExtras {
  /** "How it's calculated": trusted HTML authored in this repo. */
  how?: string;
  /**
   * End-to-end smoke check, in this order: `upload` files (file input label → fixture name in e2e/fixtures/,
   * or several names), `fill` inputs by label, `click` buttons by accessible name, then expect text in the tool.
   */
  e2e?: {
    upload?: Record<string, string | string[]>;
    fill?: Record<string, string>;
    click?: string[];
    expect: string | string[];
  };
}
