
"use client";

import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';

interface Settings {
  companyName: string;
  companyAddress: string;
  companyLogo: string;
}

interface SettingsContextType {
  settings: Settings;
  setSettings: React.Dispatch<React.SetStateAction<Settings>>;
  isSettingsLoading: boolean;
}

const defaultSettings: Settings = {
  companyName: "FinTrack Pro",
  companyAddress: "123 Finance Street, Money City, 12345",
  companyLogo: "https://picsum.photos/seed/fintrack-logo/120/40",
};

const SETTINGS_STORAGE_KEY = 'fintrack.settings';

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export const SettingsProvider = ({ children }: { children: ReactNode }) => {
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [isSettingsLoading, setIsSettingsLoading] = useState(true);
  
  useEffect(() => {
    // This effect runs only on the client, after initial render
    try {
        const storedSettings = localStorage.getItem(SETTINGS_STORAGE_KEY);
        if (storedSettings) {
            setSettings(JSON.parse(storedSettings));
        }
    } catch (error) {
        console.error("Failed to parse settings from localStorage", error);
    }
    setIsSettingsLoading(false); // Finished loading
  }, []);

  useEffect(() => {
    // This effect runs only on the client, whenever settings change
    if (!isSettingsLoading) {
      // Update browser tab title
      if (settings.companyName) {
          document.title = settings.companyName;
      }
      
      // Update favicon
      let link: HTMLLinkElement | null = document.querySelector("link[rel~='icon']");
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      if (settings.companyLogo) {
          link.href = settings.companyLogo;
      }

      // Save settings to localStorage
      try {
          localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
      } catch (error) {
          console.error("Failed to save settings to localStorage", error);
      }
    }
  }, [settings, isSettingsLoading]);

  return (
    <SettingsContext.Provider value={{ settings, setSettings, isSettingsLoading }}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
};
