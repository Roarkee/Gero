import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/react";
import { ArrowLeft, Check, Ellipsis, RotateCcw, SearchX, Trash2, TriangleAlert } from "lucide-react";
import { format } from "date-fns";
import { clsx } from "clsx";
import toast from "react-hot-toast";

import { useDeleteProposal, useProposal, useRetryProposal, useStepMutation } from "../hooks/useProposals";
import { aiErrorText, proposalsApi } from "../api/proposals.api";
import { STEPS, amountText, furthestStep, hasStep, stepIndex, staleBecause } from "../proposalLook";
import { MakeStep, Working } from "../components/StepParts";
import BriefStep from "../components/BriefStep";
import HoursStep from "../components/HoursStep";
import PriceStep from "../components/PriceStep";
import { ContractStep, ProposalStep } from "../components/DocumentSteps";
import ProjectStep from "../components/ProjectStep";
import { Button, EmptyState, Modal, Page, Spinner, focusRing, menuItemClass, menuPanelClass } from "@/components/app";

const MAKE_TEXT = {
  hours: "Gero breaks the work into parts and estimates the hours for each, with anything that could slow it down.",
  price: "Gero suggests a fixed price from the hours, a fair hourly rate and the client's budget, with a payment plan.",
  proposal: "A proposal written for the client: a short letter, what's included, the timeline and the price.",
  contract: "A simple agreement covering the work, payments, changes and who owns what. You can skip this.",
};

function BackLink() {
  return (
    <Link
      to="/proposals"
      className={clsx(
        "inline-flex items-center gap-[6px] rounded-[6px] text-[13px] font-medium text-night-400 transition-colors hover:text-night-50",
        focusRing,
      )}
    >
      <ArrowLeft className="h-[14px] w-[14px]" aria-hidden="true" />
      Proposals
    </Link>
  );
}

// The six steps, done ones ticked. A step opens once the one before it exists.
function StepBar({ state, current, making, onGo }) {
  const furthest = stepIndex(furthestStep(state));
  return (
    <nav aria-label="Steps" className="-mx-[4px] mt-[24px] overflow-x-auto px-[4px] [scrollbar-width:none]">
      <ol className="flex min-w-max gap-[6px] rounded-[16px] bg-fg/[0.03] p-[5px]">
        {STEPS.map((step, i) => {
          const done = hasStep(state, step.id);
          const open = done || i <= furthest + 1;
          const here = step.id === current;
          const busy = making[step.id];
          const stale = done && !!staleBecause(state, step.id);
          return (
            <li key={step.id} className="flex-1">
              <button
                type="button"
                disabled={!open}
                aria-current={here ? "step" : undefined}
                onClick={() => onGo(step.id)}
                className={clsx(
                  "flex h-[44px] w-full items-center gap-[9px] rounded-[12px] px-[12px] text-left text-[13.5px] font-medium transition-colors disabled:cursor-not-allowed",
                  here
                    ? "bg-night-800 text-night-50 shadow-[0_1px_2px_rgba(0,0,0,0.4),inset_0_0_0_1px_rgba(255,255,255,0.06)]"
                    : "text-night-300 hover:text-night-50",
                  !open && "opacity-45 hover:text-night-300",
                  focusRing,
                )}
              >
                <span
                  className={clsx(
                    "relative grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full text-[11.5px] tabular-nums",
                    done ? "bg-accent text-night-950" : here ? "bg-fg/[0.12] text-night-50" : "bg-fg/[0.06] text-night-400",
                  )}
                >
                  {busy ? (
                    <Spinner className="h-[11px] w-[11px]" />
                  ) : done ? (
                    <Check className="h-[13px] w-[13px]" strokeWidth={3} aria-hidden="true" />
                  ) : (
                    i + 1
                  )}
                  {stale && (
                    <span
                      aria-hidden="true"
                      className="absolute -right-[2px] -top-[2px] h-[7px] w-[7px] rounded-full bg-warning ring-2 ring-night-900"
                    />
                  )}
                </span>
                <span className="whitespace-nowrap">
                  {step.label}
                  <span className="sr-only">
                    {done ? ", done" : ""}
                    {stale ? ", out of date" : ""}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

// The brief couldn't be read (or never finished). Show it, and let them try again.
function BriefProblem({ state, retry }) {
  const failed = state.status === "failed";
  if (retry.isPending) return <Working stepId="brief" />;
  return (
    <div className="rounded-[20px] border border-fg/[0.06] bg-night-800 p-[24px] sm:p-[32px]">
      <span className="grid h-[44px] w-[44px] place-items-center rounded-full bg-warning/[0.12] text-warning">
        <TriangleAlert className="h-[20px] w-[20px]" aria-hidden="true" />
      </span>
      <h2 className="mt-[16px] text-[20px] font-semibold tracking-[-0.02em] text-night-50">
        {failed ? "Gero couldn't read this brief" : "This brief was never finished"}
      </h2>
      <p className="mt-[6px] max-w-[560px] text-[14px] leading-[21px] text-night-300">
        {state.error || "Reading it stopped part way. Try again: it uses the same message."}
      </p>
      {retry.error && <p className="mt-[12px] text-[13.5px] text-warning-soft">{aiErrorText(retry.error)}</p>}
      <Button variant="primary" className="mt-[20px]" onClick={() => retry.mutate()}>
        <RotateCcw className="h-[15px] w-[15px]" aria-hidden="true" />
        Read it again
      </Button>
      <div className="mt-[24px] rounded-[14px] bg-fg/[0.03] p-[16px]">
        <p className="text-[12.5px] font-medium text-night-400">What they sent</p>
        <p className="mt-[6px] max-h-[240px] overflow-y-auto whitespace-pre-line text-[13.5px] leading-[21px] text-night-300">
          {state.raw_input}
        </p>
      </div>
    </div>
  );
}

export default function ProposalWorkspace() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { data: state, isLoading, isError, error, refetch } = useProposal(id);
  const retry = useRetryProposal(id);
  const remove = useDeleteProposal();
  const [confirmDelete, setConfirmDelete] = useState(false);

  // The AI steps live here, not in each step, so one keeps running (and
  // shows as working) when you move between steps.
  const make = {
    brief: useStepMutation(id, "extraction", (note) => proposalsApi.rereadBrief(id, note)),
    hours: useStepMutation(id, "scope", (note) => proposalsApi.makeHours(id, note || "")),
    price: useStepMutation(id, "pricing", (note) => proposalsApi.makePrice(id, note || "")),
    proposal: useStepMutation(id, "proposal", () => proposalsApi.makeProposal(id)),
    contract: useStepMutation(id, "contract", () => proposalsApi.makeContract(id)),
    project: useStepMutation(id, "project_id", (clientId) => proposalsApi.makeProject(id, clientId)),
  };
  const making = Object.fromEntries(Object.entries(make).map(([k, m]) => [k, m.isPending]));

  if (isLoading) {
    return (
      <Page>
        <BackLink />
        <div className="mt-[22px] h-[40px] w-[320px] rounded-[12px] bg-fg/[0.04] motion-safe:animate-pulse" />
        <div className="mt-[24px] h-[54px] rounded-[16px] bg-fg/[0.04] motion-safe:animate-pulse" />
        <div className="mt-[24px] h-[320px] rounded-[20px] bg-fg/[0.04] motion-safe:animate-pulse" />
      </Page>
    );
  }

  if (isError || !state) {
    const missing = error?.response?.status === 404;
    return (
      <Page>
        <BackLink />
        <div className="mt-[28px] rounded-[20px] border border-dashed border-fg/[0.1]">
          <EmptyState
            icon={missing ? SearchX : TriangleAlert}
            title={missing ? "This proposal isn't here" : "Couldn't load this proposal"}
            action={
              missing ? null : (
                <Button variant="secondary" onClick={() => refetch()}>
                  Try again
                </Button>
              )
            }
          >
            {missing ? "It may have been deleted." : null}
          </EmptyState>
        </div>
      </Page>
    );
  }

  const furthest = stepIndex(furthestStep(state));
  const asked = params.get("step");
  const askedIndex = STEPS.findIndex((s) => s.id === asked);
  // Open the step asked for if it's reachable, else the furthest one made.
  const current = askedIndex >= 0 && askedIndex <= furthest + 1 && state.extraction ? asked : furthestStep(state);
  const go = (stepId) => setParams({ step: stepId });

  const spec = state.extraction || {};
  const client = spec.client?.company || spec.client?.name;
  const title = state.proposal?.title || spec.project_type || "New brief";

  const body = () => {
    if (!state.extraction) return <BriefProblem state={state} retry={retry} />;
    const props = { id, state, make, onGo: go };
    switch (current) {
      case "hours":
        return state.scope ? (
          <HoursStep {...props} />
        ) : (
          <MakeStep
            stepId="hours"
            description={MAKE_TEXT.hours}
            busy={make.hours.isPending}
            error={make.hours.error}
            onMake={() => make.hours.mutate()}
          />
        );
      case "price":
        return state.pricing ? (
          <PriceStep {...props} />
        ) : (
          <MakeStep
            stepId="price"
            description={MAKE_TEXT.price}
            busy={make.price.isPending}
            error={make.price.error}
            onMake={() => make.price.mutate()}
          />
        );
      case "proposal":
        return state.proposal ? (
          <ProposalStep {...props} />
        ) : (
          <MakeStep
            stepId="proposal"
            description={MAKE_TEXT.proposal}
            busy={make.proposal.isPending}
            error={make.proposal.error}
            onMake={() => make.proposal.mutate()}
          />
        );
      case "contract":
        return state.contract ? (
          <ContractStep {...props} />
        ) : (
          <MakeStep
            stepId="contract"
            description={MAKE_TEXT.contract}
            busy={make.contract.isPending}
            error={make.contract.error}
            onMake={() => make.contract.mutate()}
          >
            {!state.project_id && (
              <button
                type="button"
                onClick={() => go("project")}
                className={clsx("mt-[12px] rounded-[6px] text-[13.5px] font-medium text-accent hover:underline", focusRing)}
              >
                Skip to setting up the project
              </button>
            )}
          </MakeStep>
        );
      case "project":
        return <ProjectStep {...props} />;
      default:
        return <BriefStep {...props} />;
    }
  };

  const confirmRemove = () =>
    remove.mutate(id, {
      onSuccess: () => {
        toast.success("Proposal deleted");
        navigate("/proposals");
      },
      onError: () => toast.error("Couldn't delete the proposal"),
    });

  return (
    <Page>
      <BackLink />

      <div className="mt-[18px] flex items-start justify-between gap-[16px]">
        <div className="min-w-0">
          {client && <p className="text-[13.5px] text-night-400">For {client}</p>}
          <h1 className="mt-[4px] text-[28px] font-semibold leading-[1.15] tracking-[-0.035em] text-night-50 sm:text-[34px]">
            {title}
          </h1>
          <p className="mt-[8px] text-[13.5px] text-night-400">
            Started {format(new Date(state.created_at), "d MMM yyyy")}
            {state.pricing && (
              <>
                {" · "}
                <span className="text-night-50">{amountText(state.pricing.final_price, state.pricing.currency)}</span>
              </>
            )}
          </p>
        </div>
        <Menu as="div" className="relative shrink-0">
          <MenuButton
            className={clsx(
              "grid h-[40px] w-[40px] place-items-center rounded-full border border-fg/[0.1] text-night-300 transition-colors hover:border-fg/25 hover:text-night-50 data-[open]:text-night-50",
              focusRing,
            )}
          >
            <Ellipsis className="h-[18px] w-[18px]" aria-hidden="true" />
            <span className="sr-only">More</span>
          </MenuButton>
          <MenuItems anchor="bottom end" className={clsx(menuPanelClass, "mt-[6px]")}>
            <MenuItem>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className={clsx(menuItemClass, "data-[focus]:text-danger-soft")}
              >
                <Trash2 className="h-[15px] w-[15px]" aria-hidden="true" />
                Delete proposal
              </button>
            </MenuItem>
          </MenuItems>
        </Menu>
      </div>

      {state.extraction && <StepBar state={state} current={current} making={making} onGo={go} />}

      <div className="mt-[24px]">{body()}</div>

      <Modal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        icon={Trash2}
        tone="danger"
        size="sm"
        title="Delete this proposal?"
        description={
          state.project_id
            ? "The brief, price, proposal and contract go. The project you made from it stays."
            : "The brief, price, proposal and contract go for good."
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={confirmRemove} disabled={remove.isPending}>
              {remove.isPending && <Spinner />}
              Delete proposal
            </Button>
          </>
        }
      />
    </Page>
  );
}
