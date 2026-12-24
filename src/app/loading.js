import { FiLoader } from "react-icons/fi";

export default function Loading() {
  return (
    <div
      className="min-h-[50vh] flex items-center justify-center"
      aria-label="Loading"
    >
      <FiLoader
        size={32}
        className="animate-spin text-primary dark:text-[#d4af64]"
      />
    </div>
  );
}
