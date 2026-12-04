import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { pt } from "./pt";

export type Translations = typeof pt;

const resources = {
  pt: { translation: pt },
} satisfies Record<string, { translation: Translations }>;

i18n.use(initReactI18next).init({
  resources,
  lng: "pt",
  fallbackLng: "pt",
  interpolation: {
    escapeValue: false,
  },
});

// Type augmentation for useTranslation hook
declare module "i18next" {
  interface CustomTypeOptions {
    resources: (typeof resources)["pt"];
  }
}

export default i18n;
