import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

export default function TopBarProgress() {
  const [progress, setProgress] = useState(0);
  const location = useLocation();

  useEffect(() => {
    setProgress(0);
    const step1 = setTimeout(() => setProgress(30), 50);
    const step2 = setTimeout(() => setProgress(60), 300);
    const step3 = setTimeout(() => setProgress(85), 800);
    const step4 = setTimeout(() => setProgress(95), 2000);

    return () => {
      clearTimeout(step1);
      clearTimeout(step2);
      clearTimeout(step3);
      clearTimeout(step4);
      setProgress(100);
    };
  }, [location.pathname]);

  return (
    <AnimatePresence>
      {progress < 100 && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.3 } }}
          className="pointer-events-none fixed left-0 top-0 z-[10000] h-[3px] w-full"
        >
          <motion.div
            className="h-full bg-gradient-to-r from-orange-500 to-orange-400 shadow-[0_0_10px_rgba(249,115,22,0.6)]"
            initial={{ width: '0%' }}
            animate={{ width: `${progress}%` }}
            transition={{ ease: 'linear', duration: 0.2 }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
