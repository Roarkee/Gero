import { useMemo, useState } from "react";
import { ArrowRight, CalendarClock, CircleCheck, ListChecks, Wallet } from "lucide-react";
import { addWeeks, format } from "date-fns";

import { useClients } from "../../clients/hooks/useClients";
import { amountText } from "../proposalLook";
import { ErrorNote, StepFooter, Working } from "./StepParts";
import { Button, ButtonLink, Field, Select, plural } from "@/components/app";
import { Sparkles } from "lucide-react";

// Last step: a Gero project with task lists and tasks from the plan, linked to
// the client, with the price and due date filled in.
export default function ProjectStep({ state, make, onGo }) {
  const { data: clients = [] } = useClients();
  const spec = state.extraction || {};
  const pricing = state.pricing || {};
  const wanted = (spec.client?.company || spec.client?.name || "").toLowerCase();

  const sorted = useMemo(() => [...clients].sort((a, b) => a.name.localeCompare(b.name)), [clients]);
  // Start with the client the brief came from, if they're already in Gero.
  const match = sorted.find((c) => [c.company_name, c.name].some((n) => n && n.toLowerCase() === wanted));
  const [clientId, setClientId] = useState(null);
  const chosen = clientId ?? (match ? String(match.id) : "");

  if (state.project_id) {
    return (
      <div>
        <div className="flex flex-col items-center rounded-[20px] border border-fg/[0.06] bg-night-800 px-[24px] py-[48px] text-center">
          <span className="grid h-[52px] w-[52px] place-items-center rounded-full bg-good/[0.12] text-good">
            <CircleCheck className="h-[24px] w-[24px]" aria-hidden="true" />
          </span>
          <h2 className="mt-[16px] text-[20px] font-semibold tracking-[-0.02em] text-night-50">The project is set up</h2>
          <p className="mt-[6px] max-w-[420px] text-[14px] leading-[21px] text-night-300">
            Its task lists and tasks are ready. Track time on them as you work, and bill it from the project.
          </p>
          <ButtonLink to={`/projects/${state.project_id}`} variant="primary" className="mt-[20px]">
            Open the project
            <ArrowRight className="h-[15px] w-[15px]" aria-hidden="true" />
          </ButtonLink>
        </div>
        <StepFooter backTo="contract" onGo={onGo} />
      </div>
    );
  }

  if (make.project.isPending) {
    return <Working stepId="project" />;
  }

  const inCedis = ["GHS", "GH₵", ""].includes((pricing.currency || "").toUpperCase());
  const due = spec.timeline_weeks ? addWeeks(new Date(), spec.timeline_weeks) : null;

  const what = [
    { icon: ListChecks, text: "Task lists and tasks, worked out from the proposal" },
    inCedis && pricing.final_price
      ? { icon: Wallet, text: `A fixed price of ${amountText(pricing.final_price, pricing.currency)}` }
      : null,
    due
      ? { icon: CalendarClock, text: `Due ${format(due, "d MMMM yyyy")}, ${plural(spec.timeline_weeks, "week")} from today` }
      : null,
  ].filter(Boolean);

  return (
    <div>
      <div className="rounded-[20px] border border-fg/[0.06] bg-night-800 p-[24px] sm:p-[32px]">
        <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-night-50">Set up the project</h2>
        <p className="mt-[6px] max-w-[560px] text-[14px] leading-[21px] text-night-300">
          When they say yes, turn this into a project in Gero. You don't need the contract first.
        </p>

        <ul className="mt-[20px] space-y-[10px]">
          {what.map((w) => (
            <li key={w.text} className="flex items-center gap-[10px] text-[14px] text-night-50">
              <span className="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-full bg-fg/[0.05]">
                <w.icon className="h-[15px] w-[15px] text-night-300" aria-hidden="true" />
              </span>
              {w.text}
            </li>
          ))}
        </ul>

        <Field
          label="Client"
          htmlFor="pj-client"
          className="mt-[22px] max-w-[420px]"
          hint={
            !match && wanted
              ? `${spec.client?.company || spec.client?.name} isn't in your clients yet. You can link them later from the project.`
              : null
          }
        >
          <Select id="pj-client" value={chosen} onChange={(e) => setClientId(e.target.value)}>
            <option value="">No client for now</option>
            {sorted.map((c) => (
              <option key={c.id} value={c.id}>
                {c.company_name && c.company_name !== c.name ? `${c.name} · ${c.company_name}` : c.name}
              </option>
            ))}
          </Select>
        </Field>

        {make.project.error && <ErrorNote error={make.project.error} />}

        <Button variant="primary" className="mt-[22px]" onClick={() => make.project.mutate(chosen || undefined)}>
          <Sparkles className="h-[16px] w-[16px]" aria-hidden="true" />
          {make.project.error ? "Try again" : "Create the project"}
        </Button>
      </div>
      <StepFooter backTo="contract" onGo={onGo} />
    </div>
  );
}
