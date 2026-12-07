// Entrance and scroll transitions for the brand pages (Framer Motion).
// Every piece respects the visitor's "reduce motion" setting through
// PageTransition's MotionConfig: movement is dropped, fades remain.
import { MotionConfig, motion } from "framer-motion";

export const easeOut = [0.22, 1, 0.36, 1];

// Wrap a whole brand page: fades it in and applies the reduced-motion rule.
// Opacity only, so `position: sticky` inside keeps working.
export function PageTransition({ className, children }) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        className={className}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.45, ease: easeOut }}
      >
        {children}
      </motion.div>
    </MotionConfig>
  );
}

// Fades and lifts its content into place once it scrolls into view,
// or straight away with `immediate`.
export function Reveal({ as = "div", immediate = false, delay = 0, y = 28, className, children, ...props }) {
  const Component = motion[as];
  const trigger = immediate
    ? { animate: { opacity: 1, y: 0 } }
    : { whileInView: { opacity: 1, y: 0 }, viewport: { once: true, amount: 0.2 } };
  return (
    <Component
      className={className}
      initial={{ opacity: 0, y }}
      transition={{ duration: 0.8, ease: easeOut, delay }}
      {...trigger}
      {...props}
    >
      {children}
    </Component>
  );
}

// A group whose RevealItem children come in one after another.
export function RevealGroup({ as = "div", immediate = false, stagger = 0.08, delay = 0, className, children, ...props }) {
  const Component = motion[as];
  const trigger = immediate ? { animate: "show" } : { whileInView: "show", viewport: { once: true, amount: 0.15 } };
  return (
    <Component
      className={className}
      initial="hidden"
      variants={{ hidden: {}, show: { transition: { staggerChildren: stagger, delayChildren: delay } } }}
      {...trigger}
      {...props}
    >
      {children}
    </Component>
  );
}

export function RevealItem({ as = "div", y = 24, className, children, ...props }) {
  const Component = motion[as];
  return (
    <Component
      className={className}
      variants={{
        hidden: { opacity: 0, y },
        show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: easeOut } },
      }}
      {...props}
    >
      {children}
    </Component>
  );
}
