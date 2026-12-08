import { useState } from "react";
import { format } from "date-fns";
import { CalendarClock, Check, KeyRound, Minus, Plus, TriangleAlert } from "lucide-react";
import { clsx } from "clsx";
import toast from "react-hot-toast";

import { useInviteClient, useUpdateClient } from "../../hooks/useClients";
import { HealthPill, budgetText, followUpInfo, sinceText, stageOf } from "../../clientLook";
import { Button, Modal, Panel, Pill, Spinner, focusRing, formatMoney, textareaClass } from "@/components/app";

// ── Follow-up ────────────────────────────────────────────────────────────────

export function FollowUpCard({ client, onSet }) {
  const due = followUpInfo(client.next_followup_at);
  return (
    <Panel title="Follow-up">
      {due ? (
        <div className="flex items-start gap-[12px]">
          <span
            className={clsx(
              "grid h-[40px] w-[40px] shrink-0 place-items-center rounded-[12px]",
              due.late ? "bg-[#fbb315]/[0.12] text-[#fbb315]" : "bg-white/[0.05] text-night-300",
            )}
          >
            {due.late ? <TriangleAlert className="h-[18px] w-[18px]" aria-hidden="true" /> : <CalendarClock className="h-[18px] w-[18px]" aria-hidden="true" />}
          </span>
          <div className="min-w-0">
            <p className="text-[17px] font-semibold tracking-[-0.015em] text-night-50">{due.label}</p>
            <p className="mt-[2px] text-[13px] text-night-400">{due.full}</p>
          </div>
        </div>
      ) : (
        <p className="text-[14px] text-night-300">Nothing planned.</p>
      )}
      <Button size="sm" variant="secondary" onClick={onSet} className="mt-[14px] self-start">
        {due ? "Change" : "Set a follow-up"}
      </Button>
      <dl className="mt-[18px] flex items-baseline justify-between gap-[12px] border-t border-white/[0.05] pt-[14px] text-[13px]">
        <dt className="text-night-400">Last contact</dt>
        <dd className="text-right text-night-50">
          {sinceText(client.last_contacted_at)}
          {client.last_contacted_at && (
            <span className="ml-[6px] text-night-400">{format(new Date(client.last_contacted_at), "d MMM")}</span>
          )}
        </dd>
      </dl>
    </Panel>
  );
}

// ── Health ───────────────────────────────────────────────────────────────────

function Rule({ state, children, points }) {
  const look = {
    ok: { icon: Check, box: "bg-[#34d399]/15 text-[#34d399]" },
    lost: { icon: Minus, box: "bg-[#fbb315]/15 text-[#fbb315]" },
    bonus: { icon: Plus, box: "bg-accent/15 text-accent" },
  }[state];
  const Icon = look.icon;
  return (
    <li className="flex items-start gap-[10px]">
      <span className={clsx("mt-[1px] grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full", look.box)}>
        <Icon className="h-[11px] w-[11px]" strokeWidth={3} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1 text-[13px] leading-[19px] text-night-300">{children}</span>
      <span className={clsx("shrink-0 text-[12.5px] tabular-nums", state === "ok" ? "text-night-400" : "font-medium text-night-50")}>
        {state === "ok" ? "0" : state === "bonus" ? `+${points}` : `−${points}`}
      </span>
    </li>
  );
}

// The score's rules, as the backend applies them (client/services.py).
export function HealthCard({ client, intel }) {
  const reasons = intel?.relationship_health?.reasons ?? [];
  const has = (r) => reasons.includes(r);
  const status = client.status;

  return (
    <Panel title="Relationship health" action={<HealthPill client={client} />}>
      <div className="flex items-end gap-[8px]">
        <p className="text-[36px] font-semibold leading-none tracking-[-0.04em] text-night-50">{client.health_score}</p>
        <p className="pb-[4px] text-[13px] text-night-400">of 100</p>
      </div>
      <ul className="mt-[16px] space-y-[10px]">
        <Rule state={has("No contact in over 30 days") ? "lost" : "ok"} points={35}>
          {has("No contact in over 30 days")
            ? "No contact in over 30 days."
            : client.last_contacted_at
              ? "In touch within 30 days."
              : "No contact logged yet."}
        </Rule>
        <Rule state={has("Follow-up overdue") ? "lost" : "ok"} points={20}>
          {has("Follow-up overdue") ? "A follow-up is overdue." : "No late follow-ups."}
        </Rule>
        {status === "waiting_on_client" && (
          <Rule state={has("Client inactive while waiting on them") ? "lost" : "ok"} points={15}>
            {has("Client inactive while waiting on them")
              ? "Waiting on them, and no contact for over a week."
              : "Waiting on them, in touch this week."}
          </Rule>
        )}
        {(status === "dormant" || status === "churned") && (
          <Rule state="lost" points={40}>
            {stageOf(status).label} relationship.
          </Rule>
        )}
        {has("High value client bonus") && (
          <Rule state="bonus" points={10}>
            Paid you over GH₵ 5,000.
          </Rule>
        )}
      </ul>
    </Panel>
  );
}

// ── Details ──────────────────────────────────────────────────────────────────

const SOURCE = {
  referral: "Referral",
  website: "Your website",
  linkedin: "LinkedIn",
  twitter: "Twitter / X",
  tiktok: "TikTok",
  cold_outreach: "You reached out",
};

const href = (site) => (/^https?:\/\//i.test(site) ? site : `https://${site}`);

export function DetailsCard({ client, intel, onEdit }) {
  const linkClass = clsx("truncate rounded-[4px] text-night-50 underline-offset-2 hover:underline", focusRing);
  const rows = [
    ["Email", client.email && <a href={`mailto:${client.email}`} className={linkClass}>{client.email}</a>],
    ["Phone", client.phone_number && <a href={`tel:${client.phone_number.replace(/\s/g, "")}`} className={linkClass}>{client.phone_number}</a>],
    [
      "Website",
      client.website && (
        <a href={href(client.website)} target="_blank" rel="noreferrer" className={linkClass}>
          {client.website.replace(/^https?:\/\//i, "").replace(/\/$/, "")}
        </a>
      ),
    ],
    ["Found you", SOURCE[client.source]],
    ["Their budget", budgetText(client.min_budget, client.max_budget)],
    ["Your rate", client.default_hourly_rate && `${formatMoney(client.default_hourly_rate, 2)} an hour`],
    ["Priority", client.client_priority && client.client_priority !== "normal" && client.client_priority[0].toUpperCase() + client.client_priority.slice(1)],
    [
      "In this stage",
      intel?.days_in_status != null &&
        `${intel.days_in_status === 0 ? "Since today" : `${intel.days_in_status} ${intel.days_in_status === 1 ? "day" : "days"}`}`,
    ],
    ["Client since", format(new Date(client.created_at), "d MMM yyyy")],
  ].filter(([, value]) => value);

  return (
    <Panel
      title="Details"
      action={
        <Button size="sm" variant="ghost" onClick={onEdit} className="-mr-[8px] -mt-[4px]">
          Edit
        </Button>
      }
    >
      <dl className="space-y-[10px] text-[13px]">
        {rows.map(([label, value]) => (
          <div key={label} className="grid grid-cols-[96px_minmax(0,1fr)] gap-[12px]">
            <dt className="text-night-400">{label}</dt>
            <dd className="min-w-0 truncate text-night-50">{value}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}

// ── Note ─────────────────────────────────────────────────────────────────────

const NOTE_MAX = 200; // the model's limit

export function NoteCard({ client }) {
  const updateClient = useUpdateClient();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");

  const start = () => {
    setText(client.note || "");
    setEditing(true);
  };
  const save = async (e) => {
    e.preventDefault();
    try {
      await updateClient.mutateAsync({ id: client.id, note: text.trim() || null });
      setEditing(false);
    } catch {
      toast.error("Couldn't save the note");
    }
  };

  return (
    <Panel
      title="Note"
      action={
        !editing && (
          <Button size="sm" variant="ghost" onClick={start} className="-mr-[8px] -mt-[4px]">
            {client.note ? "Edit" : "Add"}
          </Button>
        )
      }
    >
      {editing ? (
        <form onSubmit={save}>
          <textarea
            aria-label="Note"
            autoFocus
            rows={3}
            maxLength={NOTE_MAX}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && setEditing(false)}
            placeholder="Who to talk to, what they care about."
            className={clsx(textareaClass, "!resize-none")}
          />
          <div className="mt-[10px] flex items-center gap-[8px]">
            <span className="mr-auto text-[12px] tabular-nums text-night-400">
              {text.length}/{NOTE_MAX}
            </span>
            <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
              Cancel
            </Button>
            <Button size="sm" variant="primary" type="submit" disabled={updateClient.isPending}>
              {updateClient.isPending && <Spinner />}
              Save
            </Button>
          </div>
        </form>
      ) : client.note ? (
        <p className="whitespace-pre-wrap text-[13.5px] leading-[20px] text-night-300">{client.note}</p>
      ) : (
        <p className="text-[13.5px] text-night-400">A line about who they are, who to talk to, what matters to them.</p>
      )}
    </Panel>
  );
}

// ── Client portal ────────────────────────────────────────────────────────────

const PORTAL = {
  accepted: { pill: "Has access", tone: "good" },
  pending: { pill: "Invite sent", tone: "accent" },
  expired: { pill: "Invite expired", tone: "warning" },
  none: { pill: "Not invited", tone: "neutral" },
};

export function PortalCard({ client }) {
  const invite = useInviteClient();
  const [confirming, setConfirming] = useState(false);
  const state = client.portal_invite_status || "none";
  const look = PORTAL[state] || PORTAL.none;

  const send = () =>
    invite.mutate(client.id, {
      onSuccess: (res) => {
        toast.success(res?.detail || `Invite sent to ${client.email}`);
        setConfirming(false);
      },
      onError: () => toast.error("Couldn't send the invite"),
    });

  const body = {
    accepted: `${client.name} can sign in to follow their projects, see invoices and the files you share, and message you.`,
    pending: "They have an email with a link to set a password. It works for 3 days.",
    expired: "The link ran out before they used it. Send a fresh one.",
    none: "A place for them to follow their projects, see invoices and shared files, answer proposals and message you.",
  }[state];

  return (
    <Panel title="Client portal" action={<Pill tone={look.tone}>{look.pill}</Pill>}>
      <p className="text-[13px] leading-[19px] text-night-300">{body}</p>
      {state !== "accepted" && (
        <Button size="sm" variant="secondary" onClick={() => setConfirming(true)} className="mt-[14px] self-start">
          <KeyRound className="h-[14px] w-[14px]" aria-hidden="true" />
          {state === "none" ? "Invite to portal" : "Send a new invite"}
        </Button>
      )}
      <Modal
        open={confirming}
        onClose={() => setConfirming(false)}
        size="sm"
        icon={KeyRound}
        title={`Invite ${client.name}?`}
        description={`We'll email ${client.email} a link to set a password for their portal. The link works for 3 days.`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirming(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={send} disabled={invite.isPending}>
              {invite.isPending && <Spinner />}
              Send invite
            </Button>
          </>
        }
      />
    </Panel>
  );
}
