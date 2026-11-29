import { motion } from "motion/react";
import { printOut } from "@/lib/motion-tokens";
import s from "./shelf-camera.module.css";

export function PrintEject({ onDone }: { onDone: () => void }) {
  return (
    <div className={s.ejectWindow}>
      <motion.div
        className={s.ejectCheki}
        initial={{ y: "100%" }}
        animate={{ y: [...printOut.steps] }}
        transition={{ delay: printOut.delay, duration: printOut.duration, times: [...printOut.times], ease: "easeInOut" }}
        onAnimationComplete={onDone}
      >
        <span className={s.ejectPhoto} />
      </motion.div>
    </div>
  );
}
