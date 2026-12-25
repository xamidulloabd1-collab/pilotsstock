"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";

interface AppState {
  language: "uz" | "ru" | "en";
  theme: "light" | "dark";
  activeWarehouseId?: string;
  sidebarOpen: boolean;
  searchOpen: boolean;
  onboardingDone: boolean;
  setLanguage: (l: AppState["language"]) => void;
  setTheme: (t: AppState["theme"]) => void;
  toggleTheme: () => void;
  setActiveWarehouse: (id?: string) => void;
  setSidebar: (v: boolean) => void;
  setSearchOpen: (v: boolean) => void;
  setOnboardingDone: (v: boolean) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      language: "uz",
      theme: "light",
      activeWarehouseId: undefined,
      sidebarOpen: true,
      searchOpen: false,
      onboardingDone: false,
      setLanguage: (language) => set({ language }),
      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set({ theme: get().theme === "light" ? "dark" : "light" }),
      setActiveWarehouse: (id) => set({ activeWarehouseId: id }),
      setSidebar: (v) => set({ sidebarOpen: v }),
      setSearchOpen: (v) => set({ searchOpen: v }),
      setOnboardingDone: (v) => set({ onboardingDone: v }),
    }),
    { name: "stockpilot-ui" }
  )
);
