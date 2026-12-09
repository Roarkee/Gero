import { useEffect, useState } from "react";
import { format } from "date-fns";
import { Mail, MessageSquareText, Phone, StickyNote, Users } from "lucide-react";
import { clsx } from "clsx";
import toast from "react-hot-toast";

import { useLogActivity, useScheduleFollowUp, useUpdateClient } from "../hooks/useClients";
import { followUpInfo } from "../clientLook";
import { SOON, daysFromNow } from "./FollowUpModal";
import { Button, Field, Modal, Segmented, Select, Spinner, textareaClass } from "@/components/app";

const KINDS = [
  { value: "call", label: "Call", icon: Phone, done: "Call logged", placeholder: "What you talked about, what they decided" },
  { value: "email", label: "Email", icon: Mail, done: "Email logged", placeholder: "What you sent, or what they said" },
  { value: "meeting", label: "Meeting", icon: Users, done: "Meeting logged", placeholder: "Who was there, what you agreed" },
  { value: "note", label: "Note", icon: StickyNote, done: "Note added", placeholder: "Something worth remembering" },
];

// Log a call, email, meeting or note, and decide what happens to the follow-up.
export default function LogContactModal({ open, onClose, client, kind: startKind = "call" }) {
  const logActivity = useLogActivity();
  const schedule = useScheduleFollowUp();
  const updateClient = useUpdateClient();
  const [kind, setKind] = useState(startKind);
  const [text, setText] = useState("");
  const [next, setNext] = useState("none");
  const [error, setError] = useState("");

  const current = followUpInfo(client?.next_followup_at);
  const due = current && (current.late || current.today);

  useEffect(() => {
    if (!open) return;
    setKind(startKind);
    setText("");
    setError("");
    // A due follow-up is usually what this contact was; a later one stays.
    setNext(current ? (due ? "clear" : "keep") : "none");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, client?.id]);

  if (!client) return null;
  const look = KINDS.find((k) => k.value === kind) || KINDS[0];
  const saving = logActivity.isPending || schedule.isPending || updateClient.isPending;

  const submit = async (e) => {
    e.preventDefault();
    const description = text.trim();
    if (!description) return setError("Add a line about it.");
    try {
      await logActivity.mutateAsync({ id: client.id, activity_type: kind, description });
    } catch {
      return toast.error("Couldn't save it");
    }
    try {
      if (next.startsWith("in-")) {
        const when = daysFromNow(Number(next.slice(3)));
        await schedule.mutateAsync({ id: client.id, next_followup_at: when.toISOString() });
        toast.success(`${look.done}. Follow-up set for ${format(when, "EEE d MMM")}.`);
      } else if (next === "clear" && current) {
        await updateClient.mutateAsync({ id: client.id, next_followup_at: null });
        toast.success(`${look.done}. Follow-up done.`);
      } else {
        toast.success(look.done);
      }
    } catch {
      toast.error(`${look.done}, but the follow-up didn't change`);
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      icon={MessageSquareText}
      title={`Log contact with ${client.name}`}
      description="Calls, emails and meetings reset the last-contact date. Notes are just for you."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="log-form" disabled={saving}>
            {saving && <Spinner />}
            {kind === "note" ? "Add note" : `Log ${look.label.toLowerCase()}`}
          </Button>
        </>
      }
    >
      <form id="log-form" onSubmit={submit} className="space-y-[18px]">
        <Segmented label="What happened" options={KINDS} value={kind} onChange={setKind} />

        <div>
          <textarea
            aria-label="Details"
            rows={3}
            autoFocus
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setError("");
            }}
            placeholder={look.placeholder}
            className={clsx(textareaClass, "!resize-none")}
          />
          {error && (
            <p role="alert" className="mt-[6px] text-[12.5px] text-danger-soft">
              {error}
            </p>
          )}
        </div>

        <Field label="Next follow-up" htmlFor="log-next">
          <Select id="log-next" value={next} onChange={(e) => setNext(e.target.value)}>
            {current ? (
              <>
                <option value="clear">{due ? "Done, this was the follow-up" : "Clear it"}</option>
                <option value="keep">Keep: {current.label}</option>
              </>
            ) : (
              <option value="none">None for now</option>
            )}
            {SOON.map((s) => (
              <option key={s.days} value={`in-${s.days}`}>
                {s.label}, {format(daysFromNow(s.days), "EEE d MMM")}
              </option>
            ))}
          </Select>
        </Field>
      </form>
    </Modal>
  );
}
