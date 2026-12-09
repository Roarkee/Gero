import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/react";
import { BriefcaseBusiness, FilePlus2, FileSignature, Plus, ReceiptText, UserPlus } from "lucide-react";
import { clsx } from "clsx";

import NewInvoiceModal from "../../features/invoices/components/NewInvoiceModal";
import ClientFormModal from "../../features/clients/components/ClientFormModal";
import CreateProjectModal from "../../features/projects/CreateProjectModal";
import ExpenseModal from "../../features/expenses/components/ExpenseModal";
import { focusRing, menuItemClass, menuPanelClass } from "@/components/app";

// The things a freelancer starts most often, from anywhere in the app.
export const CREATE = [
  { kind: "proposal", label: "New proposal", icon: FileSignature, keywords: "quote brief ai contract" },
  { kind: "invoice", label: "New invoice", icon: FilePlus2, keywords: "bill charge" },
  { kind: "client", label: "New client", icon: UserPlus, keywords: "lead customer" },
  { kind: "project", label: "New project", icon: BriefcaseBusiness, keywords: "job work" },
  { kind: "expense", label: "Log an expense", icon: ReceiptText, keywords: "spend cost receipt" },
];

// `create(kind)` opens the matching dialog; `dialogs` renders them.
// Each dialog mounts only while open, so nothing loads until it's needed.
export function useCreate() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(null);
  const close = () => setOpen(null);

  const create = (kind) => {
    // A proposal starts on its own page: there's a brief to paste.
    if (kind === "proposal") return navigate("/proposals/new");
    setOpen(kind);
  };

  const dialogs = (
    <>
      {open === "invoice" && <NewInvoiceModal open onClose={close} />}
      {open === "client" && (
        <ClientFormModal open onClose={close} onCreated={(client) => client?.id && navigate(`/clients/${client.id}`)} />
      )}
      {open === "project" && <CreateProjectModal isOpen onClose={close} />}
      {open === "expense" && <ExpenseModal open onClose={close} />}
    </>
  );

  return { create, dialogs };
}

// The sidebar's "New" button and its short menu.
export function NewMenu({ collapsed, onCreate }) {
  return (
    <Menu as="div" className="relative">
      <MenuButton
        title={collapsed ? "New" : undefined}
        className={clsx(
          "flex h-[40px] w-full items-center rounded-[12px] border border-fg/[0.09] bg-fg/[0.04] text-[14px] font-medium text-night-50 transition-colors hover:border-fg/20 hover:bg-fg/[0.07] data-[open]:border-fg/20 data-[open]:bg-fg/[0.07]",
          collapsed ? "justify-center" : "gap-[10px] px-[10px]",
          focusRing,
        )}
      >
        <span className="grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full bg-accent text-night-950">
          <Plus className="h-[14px] w-[14px]" strokeWidth={2.6} aria-hidden="true" />
        </span>
        {collapsed ? <span className="sr-only">New</span> : "New"}
      </MenuButton>
      <MenuItems anchor={collapsed ? "right start" : "bottom start"} className={clsx(menuPanelClass, collapsed ? "ml-[10px]" : "mt-[6px]", "w-[224px]")}>
        {CREATE.map((item) => (
          <MenuItem key={item.kind}>
            <button type="button" onClick={() => onCreate(item.kind)} className={menuItemClass}>
              <item.icon className="h-[15px] w-[15px]" aria-hidden="true" />
              {item.label}
            </button>
          </MenuItem>
        ))}
      </MenuItems>
    </Menu>
  );
}
