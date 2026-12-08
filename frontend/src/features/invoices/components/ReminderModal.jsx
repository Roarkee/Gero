import { BellRing } from "lucide-react";
import toast from "react-hot-toast";

import { useInvoiceAction } from "../hooks/useInvoices";
import { errorText } from "../api/invoices.api";
import { balanceOf, dayText } from "../invoiceLook";
import { Button, Modal, Spinner, formatMoney } from "@/components/app";

// Gero emails the client a short reminder with what's still owed and the link to pay.
export default function ReminderModal({ open, onClose, invoice, email }) {
  const remind = useInvoiceAction("sendReminder");
  if (!invoice) return null;

  const submit = async () => {
    try {
      const result = await remind.mutateAsync(invoice.id);
      toast.success(result?.detail || "Reminder sent");
      onClose();
    } catch (err) {
      toast.error(errorText(err, "Couldn't send the reminder"));
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      icon={BellRing}
      size="sm"
      title="Send a reminder?"
      description={
        <>
          Gero emails {invoice.client_name || "your client"}
          {email ? (
            <>
              {" "}at <span className="text-night-50">{email}</span>
            </>
          ) : null}{" "}
          that {formatMoney(balanceOf(invoice))} is still owed on {invoice.invoice_number}, with the link to pay.
          {invoice.reminded_at && ` You last reminded them on ${dayText(new Date(invoice.reminded_at))}.`}
        </>
      }
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Not now
          </Button>
          <Button variant="primary" onClick={submit} disabled={remind.isPending}>
            {remind.isPending && <Spinner />}
            Send reminder
          </Button>
        </>
      }
    />
  );
}
