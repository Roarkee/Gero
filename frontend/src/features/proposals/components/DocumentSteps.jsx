// The proposal and the contract: documents the client reads.
import { useRef, useState } from "react";
import { format } from "date-fns";
import { Info, Pencil } from "lucide-react";
import toast from "react-hot-toast";

import { useStepMutation } from "../hooks/useProposals";
import { aiErrorText, proposalsApi } from "../api/proposals.api";
import { Paragraphs, staleBecause } from "../proposalLook";
import { NextButton, Paper, PaperActions, StaleNote, StepFooter, copyText, printDocument } from "./StepParts";
import { Button, Field, Modal, Spinner, inputClass, textareaClass } from "@/components/app";
import { useAuthStore } from "../../../store/authStore";

function TextEditor({ open, onClose, title: titleLabel, initialTitle, initialText, onSave, saving, rows = 14 }) {
  const [title, setTitle] = useState(initialTitle || "");
  const [text, setText] = useState(initialText || "");
  return (
    <Modal
      open={open}
      onClose={onClose}
      icon={Pencil}
      size="lg"
      title={titleLabel}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={() => (text.trim() ? onSave({ title: title.trim(), text: text.trim() }) : toast.error("It can't be empty"))}
            disabled={saving}
          >
            {saving && <Spinner />}
            Save
          </Button>
        </>
      }
    >
      <div className="space-y-[16px]">
        <Field label="Title" htmlFor="doc-title">
          <input id="doc-title" value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} maxLength={200} />
        </Field>
        <Field label="Text" htmlFor="doc-text" hint="Leave a blank line between paragraphs.">
          <textarea id="doc-text" rows={rows} value={text} onChange={(e) => setText(e.target.value)} className={textareaClass} />
        </Field>
      </div>
    </Modal>
  );
}

function Section({ title, children }) {
  return (
    <section className="mt-[28px]">
      <h2 className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[#52525b]">{title}</h2>
      <div className="mt-[10px]">{children}</div>
    </section>
  );
}

// A plain-text version, for pasting into an email or WhatsApp.
function proposalAsText(p, client, sender) {
  const lines = [
    p.title,
    client ? `For ${client}` : null,
    "",
    p.proposal_text,
    "",
    "WHAT'S INCLUDED",
    ...(p.scope_of_work || []).map((s) => `- ${s}`),
    "",
    `TIMELINE\n${p.timeline}`,
    "",
    "INVESTMENT",
    `Total: ${p.pricing_breakdown?.total_investment}`,
    ...(p.milestones || []).map((m) => `- ${m.title}: ${m.amount}. ${m.description}`),
    "",
    `PAYMENT\n${p.payment_terms}`,
    sender ? `\n${sender}` : null,
  ];
  return lines.filter((l) => l !== null).join("\n");
}

export function ProposalStep({ id, state, make, onGo }) {
  const p = state.proposal;
  const paper = useRef(null);
  const [editing, setEditing] = useState(false);
  const save = useStepMutation(id, "proposal", (next) => proposalsApi.saveProposal(id, next));
  const { user } = useAuthStore();
  const stale = staleBecause(state, "proposal");
  const client = state.extraction?.client?.company || state.extraction?.client?.name;
  const sender = [user?.first_name, user?.last_name].filter(Boolean).join(" ") || user?.email;
  const redo = () => make.proposal.mutate(undefined, { onError: (err) => toast.error(aiErrorText(err)) });

  return (
    <div>
      <StaleNote because={stale} busy={make.proposal.isPending} redoLabel="Write it again" onRedo={redo} />

      <div className="mx-auto max-w-[820px]">
        <Paper
          paperRef={paper}
          actions={
            <PaperActions
              onRedo={stale ? null : redo}
              redoLabel={make.proposal.isPending ? "Writing…" : "Write it again"}
              busy={make.proposal.isPending}
              onCopy={() => copyText(proposalAsText(p, client, sender), "Proposal")}
              onPrint={() => printDocument(p.title, paper.current)}
              onEdit={() => setEditing(true)}
            />
          }
        >
          <p className="text-[12.5px] text-[#52525b]">
            Proposal{client ? ` for ${client}` : ""} · {format(new Date(state.updated?.proposal || Date.now()), "d MMMM yyyy")}
          </p>
          <h1 className="mt-[6px] text-[28px] font-semibold leading-[1.15] tracking-[-0.025em]">{p.title}</h1>

          <Paragraphs text={p.proposal_text} className="mt-[20px] text-[14.5px] leading-[23px]" />

          <Section title="What's included">
            <ul className="list-disc space-y-[4px] pl-[18px]">
              {(p.scope_of_work || []).map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </Section>

          <Section title="Timeline">
            <p>{p.timeline}</p>
          </Section>

          <Section title="Investment">
            <table className="w-full text-left">
              <tbody>
                {(p.milestones || []).map((m, i) => (
                  <tr key={i} className="border-b border-[#e4e4e7]">
                    <td className="py-[8px] pr-[16px] align-top">
                      <span className="font-medium">{m.title}</span>
                      <span className="block text-[12.5px] text-[#52525b]">{m.description}</span>
                    </td>
                    <td className="whitespace-nowrap py-[8px] text-right align-top tabular-nums">{m.amount}</td>
                  </tr>
                ))}
                <tr>
                  <td className="pt-[12px] font-semibold">Total</td>
                  <td className="whitespace-nowrap pt-[12px] text-right text-[16px] font-semibold tabular-nums">
                    {p.pricing_breakdown?.total_investment}
                  </td>
                </tr>
              </tbody>
            </table>
          </Section>

          <Section title="Payment">
            <p>{p.payment_terms}</p>
          </Section>

          {sender && <p className="mt-[32px] text-[13px] text-[#52525b]">{sender}</p>}
        </Paper>

        <p className="mt-[14px] flex items-start gap-[8px] px-[4px] text-[13px] leading-[19px] text-night-400">
          <Info className="mt-[2px] h-[14px] w-[14px] shrink-0" aria-hidden="true" />
          Gero doesn't send this for you. Copy it into an email or WhatsApp, or save it as a PDF and attach it.
        </p>
      </div>

      <StepFooter
        backTo="price"
        onGo={onGo}
        next={<NextButton nextId="contract" state={state} make={make.contract} onGo={onGo} />}
      />

      {editing && (
        <TextEditor
          open
          title="Edit the proposal"
          initialTitle={p.title}
          initialText={p.proposal_text}
          saving={save.isPending}
          onClose={() => setEditing(false)}
          onSave={(next) =>
            save.mutate(next, {
              onSuccess: () => {
                toast.success("Proposal saved");
                setEditing(false);
              },
              onError: (err) => toast.error(aiErrorText(err, "Couldn't save the proposal")),
            })
          }
        />
      )}
    </div>
  );
}

export function ContractStep({ id, state, make, onGo }) {
  const c = state.contract;
  const paper = useRef(null);
  const [editing, setEditing] = useState(false);
  const save = useStepMutation(id, "contract", (next) => proposalsApi.saveContract(id, next));
  const stale = staleBecause(state, "contract");
  const redo = () => make.contract.mutate(undefined, { onError: (err) => toast.error(aiErrorText(err)) });

  return (
    <div>
      <StaleNote because={stale} busy={make.contract.isPending} redoLabel="Draft it again" onRedo={redo} />

      <div className="mx-auto max-w-[820px]">
        <Paper
          paperRef={paper}
          actions={
            <PaperActions
              onRedo={stale ? null : redo}
              redoLabel={make.contract.isPending ? "Drafting…" : "Draft it again"}
              busy={make.contract.isPending}
              onCopy={() => copyText(`${c.contract_title}\n\n${c.contract_text}`, "Contract")}
              onPrint={() => printDocument(c.contract_title, paper.current)}
              onEdit={() => setEditing(true)}
            />
          }
        >
          <h1 className="text-[26px] font-semibold leading-[1.15] tracking-[-0.025em]">{c.contract_title}</h1>
          <Paragraphs text={c.contract_text} className="mt-[20px] text-[14px] leading-[22px]" />
        </Paper>

        <p className="mt-[14px] flex items-start gap-[8px] px-[4px] text-[13px] leading-[19px] text-night-400">
          <Info className="mt-[2px] h-[14px] w-[14px] shrink-0" aria-hidden="true" />A starting point written by AI, not legal
          advice. Read it closely, and have a lawyer check it for bigger jobs.
        </p>
      </div>

      <StepFooter backTo="proposal" onGo={onGo} next={<NextButton nextId="project" state={state} onGo={onGo} />} />

      {editing && (
        <TextEditor
          open
          title="Edit the contract"
          initialTitle={c.contract_title}
          initialText={c.contract_text}
          rows={18}
          saving={save.isPending}
          onClose={() => setEditing(false)}
          onSave={(next) =>
            save.mutate(next, {
              onSuccess: () => {
                toast.success("Contract saved");
                setEditing(false);
              },
              onError: (err) => toast.error(aiErrorText(err, "Couldn't save the contract")),
            })
          }
        />
      )}
    </div>
  );
}
