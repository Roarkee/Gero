import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FilePlus2 } from "lucide-react";
import toast from "react-hot-toast";

import { useClients } from "../../clients/hooks/useClients";
import { useProjects } from "../../projects/hooks/useProjects";
import { usePaymentProviders } from "../../payments/hooks/usePayments";
import { useCreateInvoice } from "../hooks/useInvoices";
import { errorText } from "../api/invoices.api";
import { inDaysIso, todayIso } from "../invoiceLook";
import { Button, Field, Modal, Select, Spinner, inputClass } from "@/components/app";

// Starts a draft: who it's for and what it's about. The rest is filled in on
// the invoice itself, with the preview beside it.
export default function NewInvoiceModal({ open, onClose, defaultClientId, defaultProjectId }) {
  const navigate = useNavigate();
  const { data: clients = [] } = useClients();
  const { projectsQuery } = useProjects();
  const { data: providers = [] } = usePaymentProviders();
  const create = useCreateInvoice();

  const [clientId, setClientId] = useState("");
  const [projectId, setProjectId] = useState("");
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setClientId(defaultClientId ? String(defaultClientId) : "");
    setProjectId(defaultProjectId ? String(defaultProjectId) : "");
    setTitle("");
    setError("");
  }, [open, defaultClientId, defaultProjectId]);

  const projects = useMemo(() => {
    const raw = projectsQuery.data;
    return (raw?.results || raw || []).filter((p) => clientId && String(p.client) === clientId);
  }, [projectsQuery.data, clientId]);

  const sortedClients = useMemo(() => [...clients].sort((a, b) => a.name.localeCompare(b.name)), [clients]);

  const project = projects.find((p) => String(p.id) === projectId);

  const submit = async (e) => {
    e.preventDefault();
    if (!clientId) return setError("Choose who the invoice is for.");
    setError("");
    try {
      const invoice = await create.mutateAsync({
        client: Number(clientId),
        project: projectId ? Number(projectId) : null,
        title: title.trim() || project?.name || "Services",
        issue_date: todayIso(),
        due_date: inDaysIso(14),
        payment_provider_ids: providers.filter((p) => p.is_active !== false).map((p) => p.id),
      });
      onClose();
      navigate(`/invoices/${invoice.id}`);
    } catch (err) {
      toast.error(errorText(err, "Couldn't start the invoice"));
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      icon={FilePlus2}
      title="New invoice"
      description="Start a draft. You'll add the work and check how it looks before anything is sent."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="new-invoice" disabled={create.isPending}>
            {create.isPending && <Spinner />}
            Start draft
          </Button>
        </>
      }
    >
      <form id="new-invoice" onSubmit={submit} className="space-y-[16px]">
        <Field label="Client" htmlFor="ni-client" hint={!clients.length ? "Add a client first, from the Clients page." : null}>
          <Select
            id="ni-client"
            value={clientId}
            onChange={(e) => {
              setClientId(e.target.value);
              setProjectId("");
              setError("");
            }}
            aria-invalid={!!error}
            autoFocus
          >
            <option value="">Choose a client</option>
            {sortedClients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.company_name && c.company_name !== c.name ? `${c.name} · ${c.company_name}` : c.name}
              </option>
            ))}
          </Select>
          {error && <p className="mt-[6px] text-[12.5px] text-danger-soft">{error}</p>}
        </Field>

        <Field
          label="Project"
          htmlFor="ni-project"
          hint={clientId && !projects.length ? "This client has no projects. That's fine: bill them directly." : "Optional. Lets you add the time you tracked on it."}
        >
          <Select id="ni-project" value={projectId} onChange={(e) => setProjectId(e.target.value)} disabled={!clientId || !projects.length}>
            <option value="">No project</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="What it's for" htmlFor="ni-title">
          <input
            id="ni-title"
            className={inputClass}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={project?.name || "Website redesign, March retainer…"}
            maxLength={200}
          />
        </Field>
      </form>
    </Modal>
  );
}
