import { useEffect, useState } from "react";
import { addDays, format, set as setTime } from "date-fns";
import { CalendarClock } from "lucide-react";
import { clsx } from "clsx";
import toast from "react-hot-toast";

import { useScheduleFollowUp, useUpdateClient } from "../hooks/useClients";
import { CHANNELS, followUpInfo } from "../clientLook";
import { Button, Field, Modal, Segmented, Spinner, focusRing, inputClass } from "@/components/app";

// Quick picks, in days from today. Follow-ups default to 10:00.
export const SOON = [
  { days: 1, label: "Tomorrow" },
  { days: 3, label: "In 3 days" },
  { days: 7, label: "In a week" },
  { days: 14, label: "In 2 weeks" },
  { days: 30, label: "In a month" },
];

export const daysFromNow = (days, hour = 10) =>
  setTime(addDays(new Date(), days), { hours: hour, minutes: 0, seconds: 0, milliseconds: 0 });

export default function FollowUpModal({ open, onClose, client }) {
  const schedule = useScheduleFollowUp();
  const updateClient = useUpdateClient();
  const [date, setDate] = useState("");
  const [time, setTimeValue] = useState("10:00");
  const [channel, setChannel] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const current = followUpInfo(client?.next_followup_at);

  useEffect(() => {
    if (!open) return;
    const start = current && !current.late ? current.date : daysFromNow(3);
    setDate(format(start, "yyyy-MM-dd"));
    setTimeValue(format(start, "HH:mm"));
    setChannel("");
    setNote("");
    setError("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, client?.id]);

  if (!client) return null;

  const pick = (days) => {
    const d = daysFromNow(days);
    setDate(format(d, "yyyy-MM-dd"));
    setTimeValue("10:00");
    setError("");
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!date) return setError("Pick a day.");
    const when = new Date(`${date}T${time || "10:00"}`);
    if (Number.isNaN(when.getTime())) return setError("That date doesn't look right.");
    if (when < new Date()) return setError("That time has already passed.");
    try {
      await schedule.mutateAsync({
        id: client.id,
        next_followup_at: when.toISOString(),
        type: channel || undefined,
        note: note.trim(),
      });
      toast.success(`Follow-up set for ${format(when, "EEE d MMM")}`);
      onClose();
    } catch {
      toast.error("Couldn't set the follow-up");
    }
  };

  const clear = async () => {
    try {
      await updateClient.mutateAsync({ id: client.id, next_followup_at: null });
      toast.success("Follow-up cleared");
      onClose();
    } catch {
      toast.error("Couldn't clear the follow-up");
    }
  };

  const selectedDay = date ? format(new Date(`${date}T00:00`), "yyyy-MM-dd") : null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      icon={CalendarClock}
      title={current ? "Change the follow-up" : "Set a follow-up"}
      description={
        current
          ? `With ${client.name}. Now ${current.late ? `${current.label}` : `set for ${current.full}`}.`
          : `When to get back to ${client.name}. It shows on your follow-ups until you log the contact.`
      }
      footer={
        <>
          {current && (
            <Button variant="danger-ghost" onClick={clear} disabled={updateClient.isPending} className="mr-auto">
              Clear it
            </Button>
          )}
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="followup-form" disabled={schedule.isPending}>
            {schedule.isPending && <Spinner />}
            Save
          </Button>
        </>
      }
    >
      <form id="followup-form" onSubmit={submit} className="space-y-[18px]">
        <div className="flex flex-wrap gap-[6px]" role="group" aria-label="Quick picks">
          {SOON.map((s) => {
            const on = selectedDay === format(daysFromNow(s.days), "yyyy-MM-dd");
            return (
              <button
                key={s.days}
                type="button"
                aria-pressed={on}
                onClick={() => pick(s.days)}
                className={clsx(
                  "h-[32px] rounded-full px-[12px] text-[13px] font-medium transition-colors",
                  on ? "bg-white/[0.12] text-night-50" : "bg-white/[0.04] text-night-300 hover:bg-white/[0.08] hover:text-night-50",
                  focusRing,
                )}
              >
                {s.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-[1fr_120px] gap-[10px]">
          <Field label="Day" htmlFor="followup-date">
            <input
              id="followup-date"
              type="date"
              value={date}
              min={format(new Date(), "yyyy-MM-dd")}
              onChange={(e) => {
                setDate(e.target.value);
                setError("");
              }}
              className={inputClass}
            />
          </Field>
          <Field label="Time" htmlFor="followup-time">
            <input
              id="followup-time"
              type="time"
              value={time}
              onChange={(e) => {
                setTimeValue(e.target.value);
                setError("");
              }}
              className={inputClass}
            />
          </Field>
        </div>
        {error && (
          <p role="alert" className="-mt-[8px] text-[12.5px] text-[#fca5a5]">
            {error}
          </p>
        )}

        <Field label="How">
          <Segmented
            label="How you'll get in touch"
            value={channel}
            onChange={setChannel}
            options={[{ value: "", label: "Any way" }, ...CHANNELS]}
          />
        </Field>

        <Field label="About" htmlFor="followup-note">
          <input
            id="followup-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={300}
            placeholder="Ask if they've read the proposal"
            className={inputClass}
          />
        </Field>
      </form>
    </Modal>
  );
}
