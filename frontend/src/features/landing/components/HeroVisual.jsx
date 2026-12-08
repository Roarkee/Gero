// Hero picture: two phones made in Blender (public/images/hero-phones.webp) —
// the freelancer's Gero home screen in front, their client's pay screen behind —
// rising out of the bottom of the hero stage, with a Gero notification over them.
import { motion } from "framer-motion";
import { AppNotification, easeOut } from "../../../components/brand";

// The render is 1469 x 1672. The phones take its left 78% and top 87%; the rest
// is their shadow. Their middle is 39% across, hence the -39% shift.
const PHONES = { src: "/images/hero-phones.webp", width: 1469, height: 1672 };

export default function HeroVisual() {
  return (
    <div
      role="img"
      aria-label="Two phones running Gero: a freelancer's home screen with this month's earnings, a running timer and recent invoices, and the page their client uses to pay an invoice by mobile money, card or bank. A notification says a payment was received."
      className="absolute inset-0"
    >
      <div className="absolute left-1/2 top-4 w-[440px] -translate-x-[39%] sm:w-[560px] lg:top-16 lg:w-[640px] xl:w-[740px]">
        <motion.img
          {...PHONES}
          alt=""
          draggable={false}
          fetchPriority="high"
          initial={{ opacity: 0, y: 90 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.1, ease: easeOut, delay: 0.25 }}
          className="h-auto w-full select-none"
        />
      </div>

      {/* Positioned on the outer div: framer-motion owns the inner one's transform. */}
      <div className="absolute bottom-6 left-1/2 z-10 -translate-x-1/2 lg:bottom-28 lg:left-0 lg:translate-x-0 xl:-left-8">
        <motion.div
          initial={{ opacity: 0, y: 14, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6, ease: easeOut, delay: 1.0 }}
        >
          <AppNotification title="Payment received">
            Received GH₵ 6,000.00 from Harbour Coffee for invoice #INV-0042.
          </AppNotification>
        </motion.div>
      </div>
    </div>
  );
}
