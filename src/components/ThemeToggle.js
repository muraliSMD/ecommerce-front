"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { FiSun, FiMoon, FiMonitor } from "react-icons/fi";
import { motion } from "framer-motion";

export function ThemeToggle() {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="w-9 h-9 sm:w-[108px] rounded-xl bg-bg-section/60 animate-pulse" />
    );
  }

  const modes = [
    { id: "dark", icon: FiMoon, label: "Dark" },
    { id: "system", icon: FiMonitor, label: "Auto" },
    { id: "light", icon: FiSun, label: "Light" },
  ];

  const cycleTheme = () => {
    if (theme === "dark") setTheme("light");
    else if (theme === "light") setTheme("system");
    else setTheme("dark");
  };

  const ActiveMobileIcon =
    theme === "system" ? FiMonitor : resolvedTheme === "dark" ? FiMoon : FiSun;

  return (
    <>
      {/* Compact single-tap toggle on small mobile screens to keep header uncluttered */}
      <button
        type="button"
        onClick={cycleTheme}
        className="sm:hidden w-9 h-9 rounded-xl flex items-center justify-center bg-bg-section/70 border border-border-main text-text-main hover:text-primary dark:hover:text-[#d4af64] active:scale-95 transition-all"
        title={`Theme: ${theme}`}
        aria-label={`Switch theme (current: ${theme})`}
      >
        <ActiveMobileIcon size={17} />
      </button>

      {/* Full 3-way segmented control on sm+ screens */}
      <div className="hidden sm:flex relative items-center bg-bg-section/70 p-1 rounded-xl border border-border-main w-[108px] h-9">
        <motion.div
          className="absolute h-7 rounded-lg bg-bg-surface shadow-sm border border-border-main/60"
          initial={false}
          animate={{
            x: theme === "dark" ? 0 : theme === "system" ? 34 : 68,
            width: 32,
          }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
        />

        {modes.map((mode) => (
          <button
            type="button"
            key={mode.id}
            onClick={() => setTheme(mode.id)}
            className={`relative z-10 flex flex-1 items-center justify-center h-full transition-colors duration-200 ${
              theme === mode.id
                ? "text-primary dark:text-[#d4af64]"
                : "text-text-muted/70 hover:text-text-main"
            }`}
            title={mode.label}
            aria-label={`Switch to ${mode.label} mode`}
          >
            <mode.icon size={15} />
          </button>
        ))}
      </div>
    </>
  );
}
