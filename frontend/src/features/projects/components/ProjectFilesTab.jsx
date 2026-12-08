import { useRef, useState } from "react";
import { format } from "date-fns";
import { Download, File, FileArchive, FileImage, FileSpreadsheet, FileText, Paperclip, TriangleAlert, UploadCloud } from "lucide-react";
import { clsx } from "clsx";
import toast from "react-hot-toast";

import { useProjectAttachments } from "../hooks/useProjects";
import { useClients } from "../../../api/queries/useClients";
import TabBody from "./TabBody";
import { Button, EmptyState, Spinner, focusRing, plural } from "@/components/app";

function fileSize(bytes) {
  if (!bytes) return null;
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / 1024 ** i;
  return `${value >= 10 || i === 0 ? Math.round(value) : value.toFixed(1)} ${units[i]}`;
}

function fileIcon(file) {
  const type = file.mime_type || "";
  const name = (file.file_name || "").toLowerCase();
  if (type.startsWith("image/")) return FileImage;
  if (type.includes("pdf") || type.startsWith("text/") || /\.(docx?|pdf|txt|md)$/.test(name)) return FileText;
  if (type.includes("sheet") || /\.(xlsx?|csv)$/.test(name)) return FileSpreadsheet;
  if (type.includes("zip") || /\.(zip|rar|7z)$/.test(name)) return FileArchive;
  return File;
}

function Switch({ checked, onChange, label, disabled }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className={clsx(
        "relative h-[22px] w-[38px] shrink-0 rounded-full transition-colors disabled:opacity-50",
        checked ? "bg-[#34d399]" : "bg-white/[0.12] hover:bg-white/[0.18]",
        focusRing,
      )}
    >
      <span
        aria-hidden="true"
        className={clsx(
          "absolute top-[3px] h-[16px] w-[16px] rounded-full bg-white shadow transition-[left] duration-150",
          checked ? "left-[19px]" : "left-[3px]",
        )}
      />
    </button>
  );
}

function FileRow({ file, clientName, fromClient }) {
  const { updateAttachment, deleteAttachment } = useProjectAttachments(file.project);
  const [confirming, setConfirming] = useState(false);
  const Icon = fileIcon(file);
  // The client portal lists project files, not files attached to a task.
  const shareable = !file.task;

  const toggleShared = () =>
    updateAttachment.mutate(
      { id: file.id, client_visible: !file.client_visible },
      {
        onSuccess: () =>
          toast.success(file.client_visible ? `Hidden from ${clientName}` : `${clientName} can see ${file.file_name}`),
        onError: () => toast.error("Couldn't change who can see it"),
      },
    );

  const remove = () => {
    if (!confirming) return setConfirming(true);
    deleteAttachment.mutate(file.id, {
      onSuccess: () => toast.success("File deleted"),
      onError: () => toast.error("Couldn't delete the file"),
    });
  };

  return (
    <li className="group flex flex-wrap items-center gap-x-[14px] gap-y-[10px] px-[20px] py-[14px] sm:flex-nowrap sm:px-[24px]">
      <span className="grid h-[40px] w-[40px] shrink-0 place-items-center rounded-[10px] bg-white/[0.05]">
        <Icon className="h-[18px] w-[18px] text-night-300" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <a
          href={file.file}
          target="_blank"
          rel="noreferrer"
          className={clsx("block truncate rounded-[4px] text-[14px] font-medium text-night-50 hover:underline", focusRing)}
        >
          {file.file_name}
        </a>
        <p className="mt-[2px] truncate text-[12.5px] text-night-400">
          {[
            fileSize(file.file_size),
            format(new Date(file.uploaded_at), "d MMM yyyy"),
            fromClient ? `From ${clientName}` : null,
            file.task_title ? `On “${file.task_title}”` : null,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>

      {shareable && (
        <div className="flex items-center gap-[10px]">
          <span className={clsx("text-[12.5px]", file.client_visible ? "text-[#6ee7b7]" : "text-night-400")}>
            {file.client_visible ? "Client can see" : "Only you"}
          </span>
          <Switch
            checked={!!file.client_visible}
            onChange={toggleShared}
            label={`Show ${file.file_name} in ${clientName}'s portal`}
          />
        </div>
      )}

      <div className="flex items-center gap-[2px] sm:ml-[6px]">
        <a
          href={file.file}
          download={file.file_name}
          target="_blank"
          rel="noreferrer"
          className={clsx(
            "grid h-[30px] w-[30px] place-items-center rounded-[8px] text-night-400 transition-colors hover:bg-white/[0.06] hover:text-night-50",
            focusRing,
          )}
        >
          <Download className="h-[15px] w-[15px]" aria-hidden="true" />
          <span className="sr-only">Download {file.file_name}</span>
        </a>
        <button
          type="button"
          onClick={remove}
          onBlur={() => setConfirming(false)}
          className={clsx(
            "h-[30px] rounded-[8px] px-[8px] text-[12.5px] transition-[opacity,color,background-color] focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100",
            confirming ? "bg-[#f87171]/10 text-[#fca5a5] opacity-100" : "text-night-400 opacity-0 hover:text-[#fca5a5]",
            focusRing,
          )}
        >
          {confirming ? "Delete?" : "Delete"}
          <span className="sr-only"> {file.file_name}</span>
        </button>
      </div>
    </li>
  );
}

export default function ProjectFilesTab({ project }) {
  const { attachmentsQuery, createAttachment } = useProjectAttachments(project.id);
  const { data: clients } = useClients();
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(0);

  const raw = attachmentsQuery.data;
  const files = (raw?.results || raw || []).filter((a) => a.project === project.id);
  const client = (clients?.results || clients || []).find((c) => c.id === project.client);
  const clientName = project.client_name || client?.name || "your client";
  const shared = files.filter((f) => f.client_visible && !f.task).length;

  const upload = async (list) => {
    const chosen = [...(list || [])];
    if (!chosen.length) return;
    setUploading(chosen.length);
    let done = 0;
    for (const file of chosen) {
      const form = new FormData();
      form.append("file", file);
      form.append("project", project.id);
      form.append("file_name", file.name);
      try {
        await createAttachment.mutateAsync(form);
        done += 1;
      } catch (err) {
        const data = err?.response?.data;
        toast.error(`${file.name}: ${data?.file?.[0] || data?.detail || "couldn't upload"}`);
      }
      setUploading((n) => n - 1);
    }
    if (done) toast.success(done === 1 ? "File uploaded" : `${done} files uploaded`);
    if (inputRef.current) inputRef.current.value = "";
  };

  const dragProps = {
    onDragOver: (e) => {
      e.preventDefault();
      setDragging(true);
    },
    onDragLeave: (e) => {
      if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false);
    },
    onDrop: (e) => {
      e.preventDefault();
      setDragging(false);
      upload(e.dataTransfer.files);
    },
  };

  return (
    <TabBody className="space-y-[16px]">
      <input ref={inputRef} type="file" multiple className="sr-only" tabIndex={-1} onChange={(e) => upload(e.target.files)} />

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={uploading > 0}
        {...dragProps}
        className={clsx(
          "flex w-full flex-col items-center justify-center gap-[10px] rounded-[20px] border border-dashed px-[20px] py-[32px] text-center transition-colors",
          dragging ? "border-accent/70 bg-accent/[0.06]" : "border-white/[0.12] hover:border-white/25 hover:bg-white/[0.02]",
          focusRing,
        )}
      >
        <span className="grid h-[44px] w-[44px] place-items-center rounded-full bg-white/[0.05]">
          {uploading ? (
            <Spinner className="h-[18px] w-[18px] text-night-300" />
          ) : (
            <UploadCloud className="h-[20px] w-[20px] text-night-300" aria-hidden="true" />
          )}
        </span>
        <span className="text-[15px] font-medium text-night-50">
          {uploading ? `Uploading ${plural(uploading, "file")}…` : dragging ? "Drop to upload" : "Drop files here, or choose some"}
        </span>
        <span className="text-[13px] text-night-400">Briefs, drafts, contracts, final exports. Only you see them until you share one.</span>
      </button>

      <section className="overflow-hidden rounded-[20px] border border-white/[0.06] bg-night-800">
        <header className="flex flex-wrap items-baseline justify-between gap-[8px] px-[20px] py-[16px] sm:px-[24px]">
          <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-night-50">Files</h2>
          {files.length > 0 && (
            <p className="text-[13px] text-night-400">
              {plural(files.length, "file")} · {shared} shared with {clientName}
            </p>
          )}
        </header>
        {attachmentsQuery.isLoading ? (
          <div className="space-y-[8px] px-[24px] pb-[24px]">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-[52px] rounded-[10px] bg-white/[0.04] motion-safe:animate-pulse" />
            ))}
          </div>
        ) : attachmentsQuery.isError ? (
          <EmptyState
            icon={TriangleAlert}
            title="Couldn't load the files"
            className="pb-[40px] pt-[16px]"
            action={
              <Button size="sm" variant="secondary" onClick={() => attachmentsQuery.refetch()}>
                Try again
              </Button>
            }
          >
            The file service didn't answer. Your files are safe.
          </EmptyState>
        ) : files.length === 0 ? (
          <EmptyState icon={Paperclip} title="No files yet" className="pb-[40px] pt-[16px]">
            Turn on “Client can see” for a file and it appears in {clientName}'s portal.
          </EmptyState>
        ) : (
          <ul className="divide-y divide-white/[0.05] border-t border-white/[0.05]">
            {files.map((file) => (
              <FileRow
                key={file.id}
                file={file}
                clientName={clientName}
                fromClient={!!client?.email && file.uploaded_by_email === client.email}
              />
            ))}
          </ul>
        )}
      </section>
    </TabBody>
  );
}
