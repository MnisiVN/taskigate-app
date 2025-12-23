import { Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface PullToRefreshIndicatorProps {
  isPulling: boolean;
  isRefreshing: boolean;
  pullDistance: number;
  threshold: number;
}

export const PullToRefreshIndicator = ({
  isPulling,
  isRefreshing,
  pullDistance,
  threshold,
}: PullToRefreshIndicatorProps) => {
  const progress = Math.min(pullDistance / threshold, 1);
  const rotation = isRefreshing ? 0 : progress * 360;
  const scale = 0.5 + progress * 0.5;

  return (
    <AnimatePresence>
      {(isPulling || isRefreshing) && (
        <motion.div
          className="absolute top-0 left-0 right-0 flex justify-center items-center z-30 pointer-events-none"
          initial={{ y: -48, opacity: 0, scale: 0.5 }}
          animate={{
            y: isRefreshing ? 48 : Math.min(pullDistance, threshold),
            opacity: isRefreshing ? 1 : progress,
            scale: isRefreshing ? 1 : scale,
          }}
          exit={{ 
            y: -48, 
            opacity: 0, 
            scale: 0.5,
            transition: { 
              type: "spring", 
              stiffness: 400, 
              damping: 25 
            }
          }}
          transition={{
            type: "spring",
            stiffness: isRefreshing ? 300 : 500,
            damping: isRefreshing ? 30 : 35,
            mass: 0.8,
          }}
        >
          <motion.div 
            className="bg-background/95 backdrop-blur-sm rounded-full p-3 shadow-lg border border-border"
            animate={{
              scale: isRefreshing ? [1, 1.1, 1] : 1,
            }}
            transition={{
              scale: {
                duration: 0.6,
                repeat: isRefreshing ? Infinity : 0,
                ease: "easeInOut",
              },
            }}
          >
            <motion.div
              animate={{ 
                rotate: isRefreshing ? 360 : rotation,
              }}
              transition={{
                rotate: isRefreshing 
                  ? { duration: 0.8, repeat: Infinity, ease: "linear" }
                  : { duration: 0 },
              }}
            >
              <Loader2 className="w-5 h-5 text-primary" />
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};