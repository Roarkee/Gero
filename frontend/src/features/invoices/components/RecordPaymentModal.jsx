import { useEffect, useState } from "react";
import { HandCoins } from "lucide-react";
import toast from "react-hot-toast";

import { useRecordPayment } from "../hooks/useInvoices";
import { errorText } from "../api/invoices.api";
import { METHODS, balanceOf, todayIso } from "../invoiceLook";
import { Button, Field, Modal, MoneyInput, Segmented, Spinner, formatMoney, inputClass, textareaClass, toNumber } from "@/components/app";

// Money that came in for an invoice. The amount starts at what's still owed,
// which is what most payments are.
export default function RecordPaymentModal({ open, onClose, invoice }) {
  const record = useRecordPayment();
  const balance = balanceOf(invoice);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayIso());
  const [method, setMethod] = useState("Mobile money");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setAmount(balance ? balance.toFixed(2) : "");
    setDate(todayIso());
    setMethod("Mobile money");
    setNotes("");
    setError("");
  }, [open, balance]);

  const value = toNumber(amount);
  const left = Math.max(0, balance - value);

  const submit = async (e) => {
    e.preventDefault();
    if (value <= 0) return setError("Enter the amount you received.");
    if (value > balance + 0.004) return setError(`That's more than the ${formatMoney(balance)} still owed.`);
    setError("");
    try {
      await record.mutateAsync({
        invoice: invoice.id,
        amount: value.toFixed(2),
        payment_date: date,
        method,
        notes: notes.trim(),
      });
      toast.success(left < 0.005 ? `${invoice.invoice_number} is paid in full` : `Payment recorded. ${formatMoney(left)} still owed.`);
      onClose();
    } catch (err) {
      toast.error(errorText(err, "Couldn't record the payment"));
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      icon={HandCoins}
      title="Record a payment"
      description={invoice ? `For ${invoice.invoice_number}. ${formatMoney(balance)} is still owed.` : null}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="record-payment" disabled={record.isPending}>
            {record.isPending && <Spinner />}
            Record payment
          </Button>
        </>
      }
    >
      <form id="record-payment" onSubmit={submit} className="space-y-[16px]">
        <div className="grid gap-[12px] sm:grid-cols-2">
          <Field label="Amount received" htmlFor="rp-amount">
            <MoneyInput
              id="rp-amount"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                setError("");
              }}
              aria-invalid={!!error}
              autoFocus
            />
          </Field>
          <Field label="Date received" htmlFor="rp-date">
            <input id="rp-date" type="date" className={inputClass} value={date} max={todayIso()} onChange={(e) => setDate(e.target.value)} required />
          </Field>
        </div>
        {error ? (
          <p className="-mt-[6px] text-[12.5px] text-danger-soft">{error}</p>
        ) : (
          value > 0 &&
          value < balance - 0.004 && (
            <p className="-mt-[6px] text-[12.5px] text-night-400">
              Part payment. {formatMoney(left)} will still be owed.
            </p>
          )
        )}

        <Field label="How they paid">
          <Segmented label="How they paid" options={METHODS} value={method} onChange={setMethod} />
        </Field>

        <Field label="Note" htmlFor="rp-notes" hint="Only you see this.">
          <textarea
            id="rp-notes"
            rows={2}
            className={`${textareaClass} !resize-none`}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Reference number, who sent it…"
          />
        </Field>
      </form>
    </Modal>
  );
}
