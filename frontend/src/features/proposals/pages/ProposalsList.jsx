import { Link } from "react-router-dom";
import { ClipboardPaste, FileSignature, Plus, TriangleAlert, Wallet } from "lucide-react";
import { clsx } from "clsx";

import { useProposals } from "../hooks/useProposals";
import { ProposalStepPill, amountText } from "../proposalLook";
import { dayText } from "../../invoices/invoiceLook";
import { Button, ButtonLink, EmptyState, Page, PageHeader, focusRing, plural } from "@/components/app";

const STEPS_INTRO = [
  { icon: ClipboardPaste, title: "Paste their message", text: "Or attach the brief they sent, as a PDF or Word file." },
  { icon: Wallet, title: "Check the hours and price", text: "Gero estimates both. Change anything that's off." },
  { icon: FileSignature, title: "Send the proposal", text: "Copy it or save a PDF. Add a contract, then set up the project." },
];

function FirstProposal() {
  return (
    <div className="mt-[28px] rounded-[24px] border border-fg/[0.06] bg-night-800 p-[24px] sm:p-[36px]">
      <div className="max-w-[560px]">
        <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-night-50">
          From a client's message to a priced proposal
        </h2>
        <p className="mt-[6px] text-[14px] leading-[21px] text-night-300">
          Gero's AI reads what the client asked for and drafts the rest with you. Nothing goes to the client until you send it.
        </p>
      </div>
      <ol className="mt-[24px] grid gap-[12px] md:grid-cols-3">
        {STEPS_INTRO.map((step, i) => (
          <li key={step.title} className="rounded-[16px] border border-fg/[0.06] bg-night-900/60 p-[16px]">
            <span className="flex items-center gap-[10px]">
              <span className="grid h-[30px] w-[30px] place-items-center rounded-full bg-fg/[0.05] text-night-50">
                <step.icon className="h-[15px] w-[15px]" aria-hidden="true" />
              </span>
              <span className="font-brand-mono text-[12px] text-night-400">0{i + 1}</span>
            </span>
            <p className="mt-[12px] text-[14px] font-medium text-night-50">{step.title}</p>
            <p className="mt-[3px] text-[13px] leading-[19px] text-night-400">{step.text}</p>
          </li>
        ))}
      </ol>
      <ButtonLink to="/proposals/new" variant="primary" className="mt-[24px]">
        <Plus className="h-[16px] w-[16px]" aria-hidden="true" />
        New proposal
      </ButtonLink>
    </div>
  );
}

export default function ProposalsList() {
  const { data: proposals = [], isLoading, isError, refetch } = useProposals();
  const withPrice = proposals.filter((p) => p.summary?.price);

  return (
    <Page>
      <PageHeader
        title="Proposals"
        description={
          isLoading
            ? "Loading your proposals…"
            : proposals.length
              ? `${plural(proposals.length, "proposal")}${withPrice.length ? `, ${withPrice.length} priced` : ""}.`
              : "Turn a client's message into a priced proposal, a contract and a project."
        }
        actions={
          <ButtonLink to="/proposals/new" variant="primary">
            <Plus className="h-[16px] w-[16px]" aria-hidden="true" />
            New proposal
          </ButtonLink>
        }
      />

      {isError ? (
        <div className="mt-[28px] rounded-[20px] border border-dashed border-fg/[0.1]">
          <EmptyState
            icon={TriangleAlert}
            title="Couldn't load your proposals"
            action={
              <Button variant="secondary" onClick={() => refetch()}>
                Try again
              </Button>
            }
          />
        </div>
      ) : isLoading ? (
        <div className="mt-[28px] space-y-[8px]">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[72px] rounded-[16px] bg-fg/[0.04] motion-safe:animate-pulse" />
          ))}
        </div>
      ) : proposals.length === 0 ? (
        <FirstProposal />
      ) : (
        <ul className="mt-[28px] divide-y divide-fg/[0.05] overflow-hidden rounded-[20px] border border-fg/[0.06] bg-night-800">
          {proposals.map((p) => {
            const s = p.summary || {};
            return (
              <li key={p.id}>
                <Link
                  to={`/proposals/${p.id}`}
                  className={clsx(
                    "group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-[16px] gap-y-[6px] px-[16px] py-[14px] transition-colors hover:bg-fg/[0.025] sm:grid-cols-[minmax(0,1fr)_150px_130px_90px] sm:px-[20px]",
                    focusRing,
                  )}
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[14.5px] font-medium text-night-50 group-hover:underline">
                      {s.title}
                    </span>
                    <span className="mt-[2px] block truncate text-[12.5px] text-night-400">
                      {s.client_name || "Client not named"}
                      <span className="sm:hidden"> · {dayText(p.created_at)}</span>
                    </span>
                  </span>
                  <span className="hidden sm:block">
                    <ProposalStepPill step={s.step} />
                  </span>
                  <span className="text-right text-[14px] tabular-nums text-night-50">
                    {s.price ? amountText(s.price, s.currency) : <span className="text-night-400">—</span>}
                  </span>
                  <span className="hidden text-right text-[13px] text-night-400 sm:block">{dayText(p.created_at)}</span>
                  <span className="col-span-2 sm:hidden">
                    <ProposalStepPill step={s.step} />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Page>
  );
}
