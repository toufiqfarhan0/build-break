export interface SupportedLanguage {
  code: string;
  label: string;
  featured?: boolean;
}

/**
 * AssemblyAI Streaming v3 (assemblyai-stt-3-7-realtime) supports native
 * code-switching across 32 languages. Verified against AssemblyAI live docs.
 * "auto" omits `language_codes` so the model auto-detects and code-switches.
 */
export const SUPPORTED_LANGUAGES: SupportedLanguage[] = [
  { code: "auto", label: "Auto", featured: true },
  { code: "en", label: "English", featured: true },
  { code: "es", label: "Español", featured: true },
  { code: "fr", label: "Français", featured: true },
  { code: "de", label: "Deutsch", featured: true },
  { code: "hi", label: "Hindi", featured: true },
  { code: "ja", label: "Japanese", featured: true },
  { code: "zh", label: "Chinese", featured: true },
  { code: "ko", label: "Korean", featured: true },
  { code: "pt", label: "Português", featured: true },
  { code: "it", label: "Italiano", featured: true },
  // Remaining languages supported on AssemblyAI Streaming v3
  { code: "af", label: "Afrikaans" },
  { code: "ar", label: "Arabic" },
  { code: "yue", label: "Cantonese" },
  { code: "ca", label: "Catalan" },
  { code: "da", label: "Danish" },
  { code: "nl", label: "Dutch" },
  { code: "et", label: "Estonian" },
  { code: "fi", label: "Finnish" },
  { code: "gl", label: "Galician" },
  { code: "he", label: "Hebrew" },
  { code: "mr", label: "Marathi" },
  { code: "no", label: "Norwegian" },
  { code: "nn", label: "Norwegian Nynorsk" },
  { code: "fa", label: "Persian" },
  { code: "ro", label: "Romanian" },
  { code: "ru", label: "Russian" },
  { code: "sv", label: "Swedish" },
  { code: "tr", label: "Turkish" },
  { code: "ur", label: "Urdu" },
  { code: "vi", label: "Vietnamese" },
  { code: "xh", label: "Xhosa" },
  { code: "zu", label: "Zulu" },
];

export const FEATURED_LANGUAGES = SUPPORTED_LANGUAGES.filter((l) => l.featured);
export const EXTRA_LANGUAGES = SUPPORTED_LANGUAGES.filter((l) => !l.featured);

export function languageLabel(code?: string): string {
  if (!code) return "Auto";
  return SUPPORTED_LANGUAGES.find((l) => l.code === code)?.label ?? code.toUpperCase();
}
