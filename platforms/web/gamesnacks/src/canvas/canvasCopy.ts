import type {YouTubeLocale} from "../../../../../src/gameplay/local/types";
import enAccessibility from "../../../../../src/locales/en/accessibility.json";
import enOnboarding from "../../../../../src/locales/en/onboarding.json";
import esAccessibility from "../../../../../src/locales/es/accessibility.json";
import esOnboarding from "../../../../../src/locales/es/onboarding.json";
import ptAccessibility from "../../../../../src/locales/pt/accessibility.json";
import ptOnboarding from "../../../../../src/locales/pt/onboarding.json";
import frAccessibility from "../../../../../src/locales/fr/accessibility.json";
import frOnboarding from "../../../../../src/locales/fr/onboarding.json";
import deAccessibility from "../../../../../src/locales/de/accessibility.json";
import deOnboarding from "../../../../../src/locales/de/onboarding.json";
import jaAccessibility from "../../../../../src/locales/ja/accessibility.json";
import jaOnboarding from "../../../../../src/locales/ja/onboarding.json";
import koAccessibility from "../../../../../src/locales/ko/accessibility.json";
import koOnboarding from "../../../../../src/locales/ko/onboarding.json";
import hiAccessibility from "../../../../../src/locales/hi/accessibility.json";
import hiOnboarding from "../../../../../src/locales/hi/onboarding.json";
import ruAccessibility from "../../../../../src/locales/ru/accessibility.json";
import ruOnboarding from "../../../../../src/locales/ru/onboarding.json";
import trAccessibility from "../../../../../src/locales/tr/accessibility.json";
import trOnboarding from "../../../../../src/locales/tr/onboarding.json";
import arAccessibility from "../../../../../src/locales/ar/accessibility.json";
import arOnboarding from "../../../../../src/locales/ar/onboarding.json";
import idAccessibility from "../../../../../src/locales/id/accessibility.json";
import idOnboarding from "../../../../../src/locales/id/onboarding.json";
import itAccessibility from "../../../../../src/locales/it/accessibility.json";
import itOnboarding from "../../../../../src/locales/it/onboarding.json";
import nlAccessibility from "../../../../../src/locales/nl/accessibility.json";
import nlOnboarding from "../../../../../src/locales/nl/onboarding.json";
import plAccessibility from "../../../../../src/locales/pl/accessibility.json";
import plOnboarding from "../../../../../src/locales/pl/onboarding.json";
import viAccessibility from "../../../../../src/locales/vi/accessibility.json";
import viOnboarding from "../../../../../src/locales/vi/onboarding.json";
const accessibility = {en: enAccessibility.Accessibility, es: esAccessibility.Accessibility, pt: ptAccessibility.Accessibility, fr: frAccessibility.Accessibility, de: deAccessibility.Accessibility, ja: jaAccessibility.Accessibility, ko: koAccessibility.Accessibility, hi: hiAccessibility.Accessibility, ru: ruAccessibility.Accessibility, tr: trAccessibility.Accessibility, ar: arAccessibility.Accessibility, id: idAccessibility.Accessibility, it: itAccessibility.Accessibility, nl: nlAccessibility.Accessibility, pl: plAccessibility.Accessibility, vi: viAccessibility.Accessibility};
const instructions = {en: enOnboarding.Instructions, es: esOnboarding.Instructions, pt: ptOnboarding.Instructions, fr: frOnboarding.Instructions, de: deOnboarding.Instructions, ja: jaOnboarding.Instructions, ko: koOnboarding.Instructions, hi: hiOnboarding.Instructions, ru: ruOnboarding.Instructions, tr: trOnboarding.Instructions, ar: arOnboarding.Instructions, id: idOnboarding.Instructions, it: itOnboarding.Instructions, nl: nlOnboarding.Instructions, pl: plOnboarding.Instructions, vi: viOnboarding.Instructions};

/** Reuses existing canonical translations for canvas feedback and native input semantics. */
export function canvasCopy(locale: YouTubeLocale) {
  return {backspace: accessibility[locale].BACKSPACE,
    correct: instructions[locale].COLOR_CORRECT, present: instructions[locale].COLOR_MISPLACED,
    absent: instructions[locale].COLOR_WRONG, clues: instructions[locale].COLOR_CLUES_TITLE};
}
