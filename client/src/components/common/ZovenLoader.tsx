import { motion } from "framer-motion";
import { ShoppingBag } from "lucide-react";

type ZovenLoaderProps = {
  label?: string;
  fullScreen?: boolean;
};

export default function ZovenLoader({
  label = "Curating your style...",
  fullScreen = true,
}: ZovenLoaderProps) {
  return (
    <div
      role="status"
      aria-label={label}
      className={`relative flex flex-col items-center justify-center overflow-hidden bg-cream px-6 ${
        fullScreen
          ? "min-h-screen"
          : "min-h-[400px] rounded-[2rem] border border-beige/70 py-16"
      }`}
    >
      <motion.div
        aria-hidden
        animate={{ scale: [1, 1.18, 1], opacity: [0.45, 0.75, 0.45] }}
        transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute h-80 w-80 rounded-full bg-gradient-to-tr from-blush/65 via-lilac/45 to-transparent blur-3xl"
      />

      {/* Animated Zoven Icon */}
      <div className="relative flex h-24 w-24 items-center justify-center">
        <motion.span
          animate={{ rotate: 360 }}
          transition={{ duration: 2.2, repeat: Infinity, ease: "linear" }}
          className="absolute inset-0 rounded-full border-[3px] border-blush/70 border-t-rose border-r-lilac"
        />
        <motion.span
          animate={{ rotate: -360 }}
          transition={{ duration: 3.4, repeat: Infinity, ease: "linear" }}
          className="absolute inset-2 rounded-full border-2 border-dashed border-deep/20 border-b-deep/60"
        />
        <motion.div
          animate={{ scale: [1, 1.08, 1], y: [0, -2, 0] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
          className="relative flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-rose to-lilac text-white shadow-lg"
        >
          <ShoppingBag size={24} />
        </motion.div>
        <motion.span
          animate={{ scale: [0.8, 1.25, 0.8], opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -right-1 top-1 text-base text-rose"
        >
          ✦
        </motion.span>
      </div>

      <motion.p
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="font-script relative mt-5 text-6xl text-deep sm:text-7xl"
      >
        Zoven<span className="text-rose">.</span>
      </motion.p>

      <div className="relative mt-4 flex items-center gap-2.5">
        {[0, 1, 2].map((dot) => (
          <motion.span
            key={dot}
            animate={{
              y: [0, -6, 0],
              scale: [1, 1.25, 1],
              opacity: [0.45, 1, 0.45],
            }}
            transition={{
              duration: 0.9,
              repeat: Infinity,
              delay: dot * 0.16,
              ease: "easeInOut",
            }}
            className={`h-2 w-2 rounded-full ${
              dot === 1 ? "bg-rose" : dot === 2 ? "bg-lilac" : "bg-deep"
            }`}
          />
        ))}
      </div>

      <p className="relative mt-4 text-[11px] font-semibold uppercase tracking-[0.28em] text-deep/60">
        {label}
      </p>
    </div>
  );
}
