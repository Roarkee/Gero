import { useEffect, useState } from "react";
import { Check, Copy, Download, Mail, MessageCircle, Send, Share2 } from "lucide-react";
import { clsx } from "clsx";
import toast from "react-hot-toast";

import { useInvoiceAction } from "../hooks/useInvoices";
import { clientLink, errorText, savePdf } from "../api/invoices.api";
import { balanceOf, longDay } from "../invoiceLook";
import { Button, Modal, Spinner, buttonClass, focusRing, formatMoney } from "@/components/app";

function Choice({ selected, onSelect, icon: Icon, title, children, disabled }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onSelect}
      className={clsx(
        "flex w-full items-start gap-[14px] rounded-[16px] border p-[16px] text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        selected ? "border-accent/60 bg-accent/[0.08]" : "border-white/[0.08] hover:border-white/20",
        focusRing,
      )}
    >
      <span
        className={clsx(
          "grid h-[36px] w-[36px] shrink-0 place-items-center rounded-full",
          selected ? "bg-accent/[0.18] text-[#9dbdfa]" : "bg-white/[0.05] text-night-300",
        )}
      >
        <Icon className="h-[17px] w-[17px]" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[14.5px] font-medium text-night-50">{title}</span>
        <span className="mt-[3px] block text-[13px] leading-[19px] text-night-400">{children}</span>
      </span>
      <span
        aria-hidden="true"
        className={clsx(
          "mt-[2px] grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full border",
          selected ? "border-accent bg-accent text-night-900" : "border-white/20",
        )}
      >
        {selected && <Check className="h-[12px] w-[12px]" strokeWidth={3} />}
      </span>
    </button>
  );
}

// Sending a finished draft: by email from Gero, or by hand (WhatsApp, in
// person), in which case it's marked sent and the link and PDF are ready to share.
export default function SendInvoiceModal({ open, onClose, invoice }) {
  const send = useInvoiceAction("sendInvoice");
  const markSent = useInvoiceAction("markSent");
  const email = invoice?.client_email;
  const [how, setHow] = useState(email ? "email" : "myself");
  const [shared, setShared] = useState(false);
  const [busyPdf, setBusyPdf] = useState(false);

  useEffect(() => {
    if (open) {
      setHow(email ? "email" : "myself");
      setShared(false);
    }
  }, [open, email]);

  if (!invoice) return null;
  const link = clientLink(invoice);
  const amount = formatMoney(balanceOf(invoice) || invoice.total_amount);
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(
    `Hi ${invoice.client_name || ""}, here's invoice ${invoice.invoice_number} for ${invoice.title}: ${amount}, due ${longDay(invoice.due_date)}. You can view and pay it here: ${link}`.replace("Hi ,", "Hi,"),
  )}`;

  const submit = async () => {
    try {
      if (how === "email") {
        const result = await send.mutateAsync(invoice.id);
        toast.success(result?.detail || "Invoice sent");
        onClose();
      } else {
        await markSent.mutateAsync(invoice.id);
        setShared(true);
      }
    } catch (err) {
      toast.error(errorText(err, how === "email" ? "Couldn't send the invoice" : "Couldn't mark it as sent"));
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast.success("Link copied");
    } catch {
      toast.error("Couldn't copy. Select the link and copy it instead.");
    }
  };

  const pdf = async () => {
    setBusyPdf(true);
    try {
      await savePdf(invoice);
    } catch {
      toast.error("Couldn't download the PDF");
    } finally {
      setBusyPdf(false);
    }
  };

  if (shared) {
    return (
      <Modal
        open={open}
        onClose={onClose}
        icon={Share2}
        title="Marked as sent"
        description={`Now share it with ${invoice.client_name || "your client"}. The link shows the invoice and how to pay.`}
        footer={
          <Button variant="primary" onClick={onClose}>
            Done
          </Button>
        }
      >
        <div className="flex items-center gap-[8px] rounded-[12px] border border-white/[0.08] bg-night-900 py-[6px] pl-[12px] pr-[6px]">
          <p className="min-w-0 flex-1 truncate font-brand-mono text-[12.5px] text-night-300" title={link}>
            {link}
          </p>
          <Button size="sm" variant="secondary" onClick={copy}>
            <Copy className="h-[14px] w-[14px]" aria-hidden="true" />
            Copy
          </Button>
        </div>
        <div className="mt-[12px] grid gap-[8px] sm:grid-cols-2">
          <a href={whatsapp} target="_blank" rel="noreferrer" className={buttonClass("secondary", "md", "w-full")}>
            <MessageCircle className="h-[15px] w-[15px]" aria-hidden="true" />
            Share on WhatsApp
          </a>
          <Button variant="secondary" onClick={pdf} disabled={busyPdf} className="w-full">
            {busyPdf ? <Spinner /> : <Download className="h-[15px] w-[15px]" aria-hidden="true" />}
            Download PDF
          </Button>
        </div>
      </Modal>
    );
  }

  const busy = send.isPending || markSent.isPending;

  return (
    <Modal
      open={open}
      onClose={onClose}
      icon={Send}
      title={`Send ${invoice.invoice_number}`}
      description={`${amount} to ${invoice.client_name || "your client"}, due ${longDay(invoice.due_date)}.`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={submit} disabled={busy}>
            {busy && <Spinner />}
            {how === "email" ? "Send invoice" : "Mark as sent"}
          </Button>
        </>
      }
    >
      <div role="radiogroup" aria-label="How to send it" className="space-y-[10px]">
        <Choice selected={how === "email"} onSelect={() => setHow("email")} icon={Mail} title="Email it from Gero" disabled={!email}>
          {email ? (
            <>
              To <span className="text-night-50">{email}</span>, with a link to view and pay it.
            </>
          ) : (
            "This client has no email address. Add one on their page to email invoices."
          )}
        </Choice>
        <Choice selected={how === "myself"} onSelect={() => setHow("myself")} icon={MessageCircle} title="I'll send it myself">
          On WhatsApp, in person or another way. It's marked as sent and you get the link and PDF to share.
        </Choice>
      </div>
    </Modal>
  );
}
