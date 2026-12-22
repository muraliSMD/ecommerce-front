"use client";

import { useEffect, useRef } from "react";
import { useSettingsStore } from "@/store/settingsStore";

export default function SettingsInitializer({ initialSettings }) {
  const fetchSettings = useSettingsStore((state) => state.fetchSettings);
  const setSettings = useSettingsStore((state) => state.setSettings);
  const initializedRef = useRef(false);

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    if (initialSettings && Object.keys(initialSettings).length > 0) {
      setSettings(initialSettings);
    } else {
      fetchSettings();
    }
  }, [initialSettings, setSettings, fetchSettings]);

  return null;
}
