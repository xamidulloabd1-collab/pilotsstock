import { uz } from "./uz";
import { ru } from "./ru";
import { en } from "./en";
export const dicts = { uz, ru, en };
export function useT(lang: "uz" | "ru" | "en") { return dicts[lang]; }
