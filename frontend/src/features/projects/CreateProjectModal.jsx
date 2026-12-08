import { useState } from "react";
import { Briefcase, Plus } from "lucide-react";
import toast from "react-hot-toast";
import { useCreateProject } from "../../api/queries/useProjects";
import { useClients, useCreateClient } from "../../api/queries/useClients";
import { Button, Field, Modal, Select, Spinner, inputClass, textareaClass } from "@/components/app";

// A project needs a client: the dashboard and invoices read the client's name.
export default function CreateProjectModal({ isOpen, onClose, defaultClientId = "" }) {
  const [formData, setFormData] = useState({ name: "", description: "", client: defaultClientId });
  const [isCreatingClient, setIsCreatingClient] = useState(false);
  const [clientData, setClientData] = useState({ name: "", email: "", company_name: "" });

  const { mutateAsync: createProject, isPending } = useCreateProject();
  const { data: clients, isLoading: loadingClients } = useClients();
  const { mutateAsync: createClient, isPending: creatingClient } = useCreateClient();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) return toast.error("Give the project a name");
    if (!formData.client) return toast.error("Choose a client");

    try {
      await createProject({ ...formData, name: formData.name.trim() });
      toast.success("Project created");
      setFormData({ name: "", description: "", client: defaultClientId });
      onClose();
    } catch (error) {
      console.error(error);
      toast.error("Couldn't create the project");
    }
  };

  const handleCreateClient = async () => {
    if (!clientData.name.trim()) return toast.error("Client name is required");
    if (!clientData.email.trim()) return toast.error("Client email is required");

    try {
      const newClient = await createClient(clientData);
      toast.success("Client added");
      setFormData({ ...formData, client: newClient.id });
      setIsCreatingClient(false);
      setClientData({ name: "", email: "", company_name: "" });
    } catch {
      toast.error("Couldn't add the client");
    }
  };

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      icon={Briefcase}
      title="New project"
      description="Add the work, then plan its tasks on the board."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            type="submit"
            form="create-project-form"
            disabled={isPending || !formData.client || !formData.name.trim() || isCreatingClient}
          >
            {isPending && <Spinner />}
            Create project
          </Button>
        </>
      }
    >
      <form id="create-project-form" onSubmit={handleSubmit} className="space-y-[18px]">
        <Field label="Project name" htmlFor="project-name">
          <input
            id="project-name"
            autoFocus
            className={inputClass}
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="e.g. Website redesign"
          />
        </Field>

        <div className="rounded-[14px] border border-white/[0.07] bg-white/[0.02] p-[14px]">
          <div className="mb-[8px] flex items-center justify-between">
            <label htmlFor="project-client" className="text-[13px] font-medium text-night-300">
              Client
            </label>
            {!isCreatingClient && (
              <button
                type="button"
                onClick={() => setIsCreatingClient(true)}
                className="inline-flex items-center gap-[4px] rounded-[6px] text-[13px] font-medium text-accent hover:underline"
              >
                <Plus className="h-[13px] w-[13px]" aria-hidden="true" />
                New client
              </button>
            )}
          </div>

          {isCreatingClient ? (
            <div className="space-y-[10px]">
              <input
                aria-label="Client name"
                placeholder="Client name"
                className={inputClass}
                value={clientData.name}
                onChange={(e) => setClientData({ ...clientData, name: e.target.value })}
              />
              <input
                aria-label="Client email"
                placeholder="Email"
                type="email"
                className={inputClass}
                value={clientData.email}
                onChange={(e) => setClientData({ ...clientData, email: e.target.value })}
              />
              <input
                aria-label="Company"
                placeholder="Company (optional)"
                className={inputClass}
                value={clientData.company_name}
                onChange={(e) => setClientData({ ...clientData, company_name: e.target.value })}
              />
              <div className="flex justify-end gap-[8px] pt-[2px]">
                <Button size="sm" variant="ghost" onClick={() => setIsCreatingClient(false)}>
                  Cancel
                </Button>
                <Button size="sm" variant="primary" onClick={handleCreateClient} disabled={creatingClient}>
                  {creatingClient && <Spinner />}
                  Save client
                </Button>
              </div>
            </div>
          ) : (
            <Select
              id="project-client"
              value={formData.client}
              onChange={(e) => setFormData({ ...formData, client: e.target.value })}
              disabled={loadingClients}
            >
              <option value="">{loadingClients ? "Loading clients…" : "Choose a client"}</option>
              {clients?.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.company_name && client.company_name !== client.name
                    ? `${client.name} (${client.company_name})`
                    : client.name}
                </option>
              ))}
            </Select>
          )}
        </div>

        <Field label="Description" hint="Optional. What you're making, for whom, and by when." htmlFor="project-description">
          <textarea
            id="project-description"
            rows={3}
            className={textareaClass}
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="A short summary of the work"
          />
        </Field>
      </form>
    </Modal>
  );
}
