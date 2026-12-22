"use client";

import { useEffect, useRef } from "react";
import { useSettingsStore } from "@/store/settingsStore";

export default function SettingsInitializer({ initialSettings }) {
  const fetchSettings = useSettingsStore((state) => state.fetchSettings);
  const setSettings = useSettingsStore((state) => state.setSettings);
  const hydratedRef = useRef(false);

  useEffect(() => {
    if (!hydratedRef.current && initialSettings && Object.keys(initialSettings).length > 0) {
      hydratedRef.current = true;
      setSettings(initialSettings);
      return;
    }

    if (!initialSettings || Object.keys(initialSettings).length === 0) {
      fetchSettings();
    }
  }, [initialSettings, setSettings, fetchSettings]);

  return null;
}
