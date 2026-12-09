// Pieces every proposal step uses.
import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Copy, Printer, RotateCcw, Sparkles, TriangleAlert } from "lucide-react";
import { clsx } from "clsx";
import toast from "react-hot-toast";

import { MAKE, STEPS, stepIndex } from "../proposalLook";
import { aiErrorText } from "../api/proposals.api";
import { Button, Spinner, focusRing, inputClass } from "@/components/app";

// While the AI works on a step.
export function Working({ stepId }) {
  return (
    <div className="flex flex-col items-center rounded-[20px] border border-fg/[0.06] bg-night-800 px-[24px] py-[56px] text-center">
      <span className="grid h-[48px] w-[48px] place-items-center rounded-full bg-accent/[0.12] text-accent">
        <Spinner className="h-[20px] w-[20px] border-[2.5px]" />
      </span>
      <p className="mt-[16px] text-[16px] font-medium text-night-50">{MAKE[stepId]?.working || "Working on it…"}</p>
      <p className="mt-[6px] max-w-[360px] text-[13.5px] leading-[20px] text-night-400">
        This usually takes under a minute. Keep this page open.
      </p>
    </div>
  );
}

// A step that hasn't been made yet: what it is, and the button that makes it.
export function MakeStep({ stepId, description, children, onMake, busy, error, disabled }) {
  const step = STEPS[stepIndex(stepId)];
  if (busy) return <Working stepId={stepId} />;
  return (
    <div className="rounded-[20px] border border-fg/[0.06] bg-night-800 p-[24px] sm:p-[32px]">
      <span className="grid h-[44px] w-[44px] place-items-center rounded-full bg-fg/[0.05] text-night-50">
        <step.icon className="h-[20px] w-[20px]" aria-hidden="true" />
      </span>
      <h2 className="mt-[16px] text-[20px] font-semibold tracking-[-0.02em] text-night-50">{step.title}</h2>
      <p className="mt-[6px] max-w-[560px] text-[14px] leading-[21px] text-night-300">{description}</p>
      {children}
      {error && <ErrorNote error={error} />}
      <Button variant="primary" className="mt-[22px]" onClick={onMake} disabled={disabled}>
        <Sparkles className="h-[16px] w-[16px]" aria-hidden="true" />
        {error ? "Try again" : MAKE[stepId].button}
      </Button>
    </div>
  );
}

export function ErrorNote({ error, className }) {
  return (
    <p
      role="alert"
      className={clsx(
        "mt-[16px] flex items-start gap-[8px] rounded-[12px] bg-warning/[0.1] px-[12px] py-[10px] text-[13.5px] leading-[19px] text-warning-soft",
        className,
      )}
    >
      <TriangleAlert className="mt-[2px] h-[14px] w-[14px] shrink-0" aria-hidden="true" />
      {aiErrorText(error)}
    </p>
  );
}

// "This was made before you changed the price."
export function StaleNote({ because, onRedo, busy, redoLabel }) {
  if (!because) return null;
  return (
    <div className="mb-[16px] flex flex-col gap-[12px] rounded-[16px] border border-warning/25 bg-warning/[0.08] px-[16px] py-[12px] sm:flex-row sm:items-center sm:justify-between">
      <p className="flex items-start gap-[8px] text-[13.5px] leading-[19px] text-night-50">
        <TriangleAlert className="mt-[2px] h-[15px] w-[15px] shrink-0 text-warning" aria-hidden="true" />
        Made before you changed {because.noun}. It may not match any more.
      </p>
      {onRedo && (
        <Button size="sm" variant="secondary" onClick={onRedo} disabled={busy}>
          {busy ? <Spinner /> : <RotateCcw className="h-[13px] w-[13px]" aria-hidden="true" />}
          {redoLabel}
        </Button>
      )}
    </div>
  );
}

// A note to the AI, to make this step again with changes.
export function AskForChanges({ placeholder, onSubmit, busy, error, label = "Ask for changes" }) {
  const [note, setNote] = useState("");
  const submit = (e) => {
    e.preventDefault();
    if (!note.trim()) return;
    onSubmit(note.trim(), { onSuccess: () => setNote("") });
  };
  return (
    <form onSubmit={submit} className="rounded-[20px] border border-fg/[0.06] bg-night-800 p-[16px] sm:p-[20px]">
      <label htmlFor="ask-changes" className="flex items-center gap-[8px] text-[14px] font-medium text-night-50">
        <Sparkles className="h-[15px] w-[15px] text-accent" aria-hidden="true" />
        {label}
      </label>
      <p className="mt-[3px] text-[12.5px] text-night-400">Tell Gero what to change, and it'll do this step again.</p>
      <div className="mt-[12px] flex flex-col gap-[8px] sm:flex-row">
        <input
          id="ask-changes"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={placeholder}
          disabled={busy}
          className={inputClass}
        />
        <Button type="submit" variant="secondary" disabled={busy || !note.trim()}>
          {busy && <Spinner />}
          {busy ? "Working…" : "Do it again"}
        </Button>
      </div>
      {error && <ErrorNote error={error} className="mt-[10px]" />}
    </form>
  );
}

// Back and next at the foot of a step.
export function StepFooter({ backTo, onGo, next }) {
  const back = backTo ? STEPS[stepIndex(backTo)] : null;
  return (
    <div className="mt-[28px] flex flex-wrap items-center justify-between gap-[12px] border-t border-fg/[0.06] pt-[20px]">
      {back ? (
        <Button variant="ghost" onClick={() => onGo(back.id)}>
          <ArrowLeft className="h-[15px] w-[15px]" aria-hidden="true" />
          {back.label}
        </Button>
      ) : (
        <span />
      )}
      {next}
    </div>
  );
}

// Go to the next step, or make it if it isn't there yet.
export function NextButton({ nextId, state, make, onGo }) {
  const next = STEPS[stepIndex(nextId)];
  const exists = !!state?.[next.key];
  if (exists) {
    return (
      <Button variant="primary" onClick={() => onGo(next.id)}>
        Next: {next.label}
        <ArrowRight className="h-[15px] w-[15px]" aria-hidden="true" />
      </Button>
    );
  }
  return (
    <Button
      variant="primary"
      onClick={() => {
        onGo(next.id);
        if (nextId !== "project") make?.mutate(undefined);
      }}
      disabled={make?.isPending}
    >
      <Sparkles className="h-[15px] w-[15px]" aria-hidden="true" />
      {MAKE[nextId].button}
    </Button>
  );
}

// ── Documents ────────────────────────────────────────────────────────────────

// Prints just this document; the browser's print dialog can save it as a PDF.
export function printDocument(title, element) {
  if (!element) return;
  const win = window.open("", "_blank", "width=900,height=1100");
  if (!win) {
    toast.error("Allow pop-ups for Gero to print or save a PDF");
    return;
  }
  const doc = win.document;
  doc.title = title;
  const style = doc.createElement("style");
  style.textContent = `
    @page { margin: 22mm 20mm; }
    body { font: 14px/1.6 "Geist", Inter, system-ui, sans-serif; color: #18181b; margin: 0; }
    h1 { font-size: 26px; line-height: 1.2; letter-spacing: -0.02em; margin: 0 0 4px; }
    h2 { font-size: 15px; margin: 26px 0 8px; }
    p { margin: 0 0 10px; white-space: pre-line; }
    ul { margin: 0; padding-left: 18px; } li { margin: 0 0 4px; }
    table { width: 100%; border-collapse: collapse; } td { padding: 6px 0; border-bottom: 1px solid #e4e4e7; }
    td:last-child { text-align: right; } .muted { color: #52525b; font-size: 12.5px; }
    [data-no-print] { display: none !important; }
  `;
  doc.head.appendChild(style);
  doc.body.innerHTML = element.innerHTML;
  win.focus();
  // Give the page a moment to lay out before the dialog opens.
  setTimeout(() => {
    win.print();
    win.close();
  }, 250);
}

export async function copyText(text, what = "Text") {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`${what} copied`);
  } catch {
    toast.error("Couldn't copy. Select the text and copy it instead.");
  }
}

// The white page a client would read, with copy and print beside it.
export function Paper({ children, paperRef, actions }) {
  return (
    <div>
      {actions && <div className="mb-[12px] flex flex-wrap items-center justify-end gap-[6px]">{actions}</div>}
      <article
        ref={paperRef}
        className="rounded-[16px] bg-white px-[24px] py-[28px] text-[14px] leading-[22px] text-[#18181b] shadow-[0_30px_60px_-30px_rgba(0,0,0,0.9)] sm:px-[48px] sm:py-[44px]"
      >
        {children}
      </article>
    </div>
  );
}

export function PaperActions({ onEdit, onCopy, onPrint, onRedo, redoLabel, busy }) {
  const btn = clsx(
    "inline-flex h-[34px] items-center gap-[7px] rounded-full px-[12px] text-[13px] font-medium text-night-300 transition-colors hover:bg-fg/[0.06] hover:text-night-50",
    focusRing,
  );
  return (
    <>
      {onRedo && (
        <button type="button" onClick={onRedo} disabled={busy} className={clsx(btn, "disabled:opacity-50")}>
          <RotateCcw className="h-[14px] w-[14px]" aria-hidden="true" />
          {redoLabel}
        </button>
      )}
      <button type="button" onClick={onCopy} className={btn}>
        <Copy className="h-[14px] w-[14px]" aria-hidden="true" />
        Copy text
      </button>
      <button type="button" onClick={onPrint} className={btn}>
        <Printer className="h-[14px] w-[14px]" aria-hidden="true" />
        Print or save PDF
      </button>
      {onEdit && (
        <Button size="sm" variant="secondary" onClick={onEdit}>
          Edit
        </Button>
      )}
    </>
  );
}

export function Done({ children }) {
  return (
    <span className="inline-flex items-center gap-[6px] text-[13px] text-good-soft">
      <Check className="h-[14px] w-[14px]" aria-hidden="true" />
      {children}
    </span>
  );
}
