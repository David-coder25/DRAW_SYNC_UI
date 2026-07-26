import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

function Tip({ label, children }: { label: string; children: React.ReactNode }) {
    const [show, setShow] = useState(false);
    return (
        <div className="relative" onMouseEnter={() => setShow(true)} onMouseLeave={() => setShow(false)}>
            {children}
            <AnimatePresence>
                {show && (
                    <motion.div
                        initial={{ opacity: 0, x: 8 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 8 }}
                        transition={{ duration: 0.12 }}
                        className="absolute left-full ml-2.5 top-1/2 -translate-y-1/2 z-50 px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap pointer-events-none shadow-xl"
                        style={{ background: "#1a1a35", color: "#e8e8f4", border: "1px solid rgba(255,255,255,0.1)" }}
                    >
                        {label}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}


export default Tip;