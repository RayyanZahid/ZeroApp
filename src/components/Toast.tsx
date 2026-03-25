"use client";

import { useEffect } from "react";
import { motion } from "framer-motion";

export default function Toast({
  message,
  onDismiss,
}: {
  message: string;
  onDismiss: () => void;
}) {
  useEffect(() => {
    const t = setTimeout(onDismiss, 3000);
    return () => clearTimeout(t);
  }, [onDismiss]);

  return (
    <motion.div
      className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[10001]"
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 10, scale: 0.95 }}
      transition={{ duration: 0.2 }}
    >
      <div className="px-5 py-2.5 rounded-xl bg-red-500/15 border border-red-500/25 backdrop-blur-xl text-red-300 text-sm font-light">
        {message}
      </div>
    </motion.div>
  );
}
