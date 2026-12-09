import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, FileText, Paperclip, Sparkles, X } from "lucide-react";
import { clsx } from "clsx";

import { useCreateProposal } from "../hooks/useProposals";
import { aiErrorText } from "../api/proposals.api";
import { Working } from "../components/StepParts";
import { Button, Page, focusRing, textareaClass } from "@/components/app";

const MAX_MB = 10;
const OK_TYPES = [".pdf", ".docx"];

export default function NewProposal() {
  const navigate = useNavigate();
  const create = useCreateProposal();
  const fileInput = useRef(null);
  const [message, setMessage] = useState("");
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");

  const pick = (f) => {
    if (!f) return;
    const name = f.name.toLowerCase();
    if (!OK_TYPES.some((t) => name.endsWith(t))) return setError("Attach a PDF or a Word (.docx) file.");
    if (f.size > MAX_MB * 1024 * 1024) return setError(`That file is over ${MAX_MB} MB.`);
    setError("");
    setFile(f);
  };

  const submit = (e) => {
    e.preventDefault();
    if (!message.trim() && !file) return setError("Paste their message, or attach the brief they sent.");
    setError("");
    create.mutate(
      { message: message.trim(), file },
      {
        onSuccess: (data) => navigate(`/proposals/${data.id}`),
        onError: (err) => {
          // The brief was saved but couldn't be read: open it so they can try again.
          const id = err?.response?.data?.id;
          if (id) navigate(`/proposals/${id}`);
          else setError(aiErrorText(err, "Couldn't read that. Try again."));
        },
      },
    );
  };

  return (
    <Page>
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

      <div className="mx-auto mt-[18px] max-w-[760px]">
        <h1 className="text-[30px] font-semibold leading-[1.1] tracking-[-0.035em] text-night-50 sm:text-[36px]">New proposal</h1>
        <p className="mt-[10px] text-[15px] leading-[22px] text-night-300">
          Start with what the client sent you. Gero reads it and pulls out what they want, the timeline and the budget.
        </p>

        {create.isPending ? (
          <div className="mt-[28px]">
            <Working stepId="brief" />
          </div>
        ) : (
          <form onSubmit={submit} className="mt-[28px] rounded-[20px] border border-fg/[0.06] bg-night-800 p-[20px] sm:p-[24px]">
            <label htmlFor="np-message" className="block text-[14px] font-medium text-night-50">
              Their message
            </label>
            <p className="mt-[2px] text-[12.5px] text-night-400">An email, a WhatsApp chat or your notes from a call.</p>
            <textarea
              id="np-message"
              autoFocus
              rows={10}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                setError("");
              }}
              placeholder={
                "Hi, we're a bakery in Osu and we'd like a website where people can order cakes and pay with mobile money. We'd love it before Christmas. Our budget is about GH₵ 5,000."
              }
              className={clsx(textareaClass, "mt-[10px] min-h-[200px]")}
            />

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                pick(e.dataTransfer.files?.[0]);
              }}
              className={clsx(
                "mt-[14px] rounded-[14px] border border-dashed px-[16px] py-[14px] transition-colors",
                dragging ? "border-accent/60 bg-accent/[0.06]" : "border-fg/[0.12]",
              )}
            >
              {file ? (
                <div className="flex items-center gap-[10px]">
                  <FileText className="h-[18px] w-[18px] shrink-0 text-accent" aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate text-[13.5px] text-night-50">{file.name}</span>
                  <span className="shrink-0 text-[12.5px] text-night-400">{Math.max(1, Math.round(file.size / 1024))} KB</span>
                  <Button size="icon-sm" variant="ghost" onClick={() => setFile(null)}>
                    <X className="h-[15px] w-[15px]" aria-hidden="true" />
                    <span className="sr-only">Remove {file.name}</span>
                  </Button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-x-[10px] gap-y-[6px] text-[13.5px] text-night-400">
                  <Paperclip className="h-[16px] w-[16px]" aria-hidden="true" />
                  <span>Have a brief as a file?</span>
                  <button
                    type="button"
                    onClick={() => fileInput.current?.click()}
                    className={clsx("rounded-[6px] font-medium text-accent hover:underline", focusRing)}
                  >
                    Attach a PDF or Word file
                  </button>
                  <span className="text-[12.5px]">up to {MAX_MB} MB, or drop it here</span>
                </div>
              )}
              <input
                ref={fileInput}
                type="file"
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                className="sr-only"
                tabIndex={-1}
                onChange={(e) => {
                  pick(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </div>

            {error && (
              <p role="alert" className="mt-[12px] text-[13.5px] text-warning-soft">
                {error}
              </p>
            )}

            <div className="mt-[20px] flex flex-col-reverse gap-[12px] sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[12.5px] leading-[18px] text-night-400">Read by Gero's AI. Nothing is sent to the client.</p>
              <Button type="submit" variant="primary">
                <Sparkles className="h-[16px] w-[16px]" aria-hidden="true" />
                Read the brief
              </Button>
            </div>
          </form>
        )}
      </div>
    </Page>
  );
}
