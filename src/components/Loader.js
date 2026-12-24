"use client";

import { motion } from "framer-motion";
import { FiLoader } from "react-icons/fi";

export const Spinner = ({ size = 20, className = "" }) => {
  return (
    <FiLoader
      size={size}
      aria-label="Loading"
      className={`animate-spin text-primary dark:text-[#d4af64] ${className}`}
    />
  );
};

export const PageLoader = () => {
  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-bg-main/80 backdrop-blur-xl text-text-main"
      aria-label="Loading"
    >
      <div className="relative">
        {/* Animated Brand Logo */}
        <motion.div
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: [0, 1, 0], scale: [0.5, 1, 0.5] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          className="bg-primary w-20 h-20 rounded-[2rem] flex items-center justify-center shadow-2xl shadow-primary/20"
        >
          <span className="text-white font-bold text-4xl font-display">G</span>
        </motion.div>

        {/* Orbiting Ring */}
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
          className="absolute -inset-4 border-2 border-primary/10 border-t-primary rounded-[2.5rem]"
        />
      </div>
    </div>
  );
};

export const SectionLoader = ({ className = "" }) => {
  return (
    <div
      className={`flex items-center justify-center p-12 ${className}`}
      aria-label="Loading"
    >
      <FiLoader
        size={30}
        className="animate-spin text-primary dark:text-[#d4af64]"
      />
    </div>
  );
};

export const Skeleton = ({ className = "" }) => {
  return (
    <div className={`animate-pulse bg-bg-section/30 dark:bg-bg-section/10 rounded-2xl ${className}`} />
  );
};
