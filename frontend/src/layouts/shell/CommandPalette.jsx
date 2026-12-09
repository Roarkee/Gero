import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Combobox, ComboboxInput, ComboboxOption, ComboboxOptions, Dialog, DialogBackdrop, DialogPanel } from "@headlessui/react";
import {
  Bell,
  Briefcase,
  CalendarClock,
  ChartColumn,
  Columns3,
  CreditCard,
  CornerDownLeft,
  FileSignature,
  FileText,
  House,
  PiggyBank,
  Receipt,
  ReceiptText,
  Search,
  Settings,
  Tag,
  Users,
} from "lucide-react";
import { clsx } from "clsx";

import { useClients } from "../../features/clients/hooks/useClients";
import { useProjects } from "../../features/projects/hooks/useProjects";
import { useInvoices } from "../../features/invoices/hooks/useInvoices";
import { CREATE } from "./create";
import { THEMES, useThemeStore } from "../../store/themeStore";

const PAGES = [
  { label: "Home", to: "/dashboard", icon: House },
  { label: "Projects", to: "/projects", icon: Briefcase },
  { label: "Clients", to: "/clients", icon: Users },
  { label: "Client pipeline", to: "/clients/board", icon: Columns3, keywords: "board stages" },
  { label: "Follow-ups", to: "/clients/follow-ups", icon: CalendarClock, keywords: "reminders" },
  { label: "Invoices", to: "/invoices", icon: FileText },
  { label: "All invoices", to: "/invoices/list", icon: ReceiptText },
  { label: "Invoice insights", to: "/invoices/insights", icon: ChartColumn, keywords: "revenue reports" },
  { label: "Expenses", to: "/expenses", icon: Receipt, keywords: "spending costs" },
  { label: "All expenses", to: "/expenses/list", icon: Receipt },
  { label: "Budgets", to: "/expenses/budgets", icon: PiggyBank, keywords: "spending limit" },
  { label: "Expense categories", to: "/expenses/categories", icon: Tag },
  { label: "Proposals", to: "/proposals", icon: FileSignature, keywords: "ai brief quote contract" },
  { label: "Notifications", to: "/notifications", icon: Bell },
  { label: "Settings", to: "/settings", icon: Settings },
  { label: "Payment methods", to: "/settings/payments", icon: CreditCard, keywords: "momo bank paystack" },
];

function Results({ onClose, onCreate }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const { data: clients = [] } = useClients();
  const { projectsQuery } = useProjects();
  const { data: invoices = [] } = useInvoices();
  const projects = projectsQuery.data?.results || projectsQuery.data || [];
  const { theme, setTheme } = useThemeStore();

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const match = (...values) => !q || values.some((v) => String(v || "").toLowerCase().includes(q));
    const list = [
      {
        name: "Create",
        items: CREATE.filter((c) => match(c.label, c.keywords)).map((c) => ({
          id: `create-${c.kind}`,
          label: c.label,
          icon: c.icon,
          run: () => onCreate(c.kind),
        })),
      },
      {
        name: "Go to",
        items: PAGES.filter((p) => match(p.label, p.keywords)).map((p) => ({
          id: `page-${p.to}`,
          label: p.label,
          icon: p.icon,
          run: () => navigate(p.to),
        })),
      },
    ];
    // Records and settings only show once there's something to look for.
    if (q) {
      list.push(
        {
          name: "Theme",
          items: THEMES.filter((t) => t.value !== theme && match(t.label, "theme appearance mode colour color")).map((t) => ({
            id: `theme-${t.value}`,
            label: t.value === "system" ? "Match my device's theme" : `Switch to ${t.label.toLowerCase()} theme`,
            icon: t.icon,
            run: () => setTheme(t.value),
          })),
        },
        {
          name: "Clients",
          items: clients
            .filter((c) => match(c.name, c.company_name, c.email))
            .slice(0, 5)
            .map((c) => ({
              id: `client-${c.id}`,
              label: c.name,
              hint: c.company_name && c.company_name !== c.name ? c.company_name : null,
              icon: Users,
              run: () => navigate(`/clients/${c.id}`),
            })),
        },
        {
          name: "Projects",
          items: projects
            .filter((p) => match(p.name, p.client_name))
            .slice(0, 5)
            .map((p) => ({ id: `project-${p.id}`, label: p.name, hint: p.client_name, icon: Briefcase, run: () => navigate(`/projects/${p.id}`) })),
        },
        {
          name: "Invoices",
          items: invoices
            .filter((i) => match(i.invoice_number, i.client_name, i.title))
            .slice(0, 5)
            .map((i) => ({
              id: `invoice-${i.id}`,
              label: i.title || i.invoice_number,
              hint: `${i.invoice_number}${i.client_name ? ` · ${i.client_name}` : ""}`,
              icon: FileText,
              run: () => navigate(`/invoices/${i.id}`),
            })),
        },
      );
    }
    return list.filter((g) => g.items.length);
  }, [query, clients, projects, invoices, navigate, onCreate, theme, setTheme]);

  return (
    <Combobox
      onChange={(item) => {
        if (!item) return;
        onClose();
        item.run();
      }}
    >
      <div className="flex items-center gap-[12px] border-b border-fg/[0.06] px-[18px]">
        <Search className="h-[18px] w-[18px] shrink-0 text-night-400" aria-hidden="true" />
        <ComboboxInput
          autoFocus
          aria-label="Search or jump to"
          placeholder="Search clients, projects, invoices or pages"
          onChange={(e) => setQuery(e.target.value)}
          className="h-[56px] w-full border-0 bg-transparent px-0 text-[15.5px] text-night-50 placeholder:text-night-400 focus:outline-none focus:ring-0"
        />
        <kbd className="hidden shrink-0 rounded-[6px] border border-fg/[0.1] px-[6px] py-[2px] font-brand-mono text-[11px] text-night-400 sm:block">
          Esc
        </kbd>
      </div>

      <ComboboxOptions static className="max-h-[min(60vh,480px)] overflow-y-auto p-[6px] focus:outline-none">
        {groups.length === 0 ? (
          <p className="px-[14px] py-[28px] text-center text-[14px] text-night-400">Nothing matches &ldquo;{query}&rdquo;</p>
        ) : (
          groups.map((group) => (
            <div key={group.name} role="presentation">
              <p className="px-[12px] pb-[4px] pt-[10px] font-brand-mono text-[11px] font-medium uppercase tracking-[0.08em] text-night-400">
                {group.name}
              </p>
              {group.items.map((item) => (
                <ComboboxOption
                  key={item.id}
                  value={item}
                  className="group flex cursor-pointer items-center gap-[12px] rounded-[10px] px-[12px] py-[9px] text-[14px] text-night-300 data-[focus]:bg-fg/[0.06] data-[focus]:text-night-50"
                >
                  <item.icon className="h-[16px] w-[16px] shrink-0 text-night-400 group-data-[focus]:text-accent" aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate">
                    {item.label}
                    {item.hint && <span className="ml-[8px] text-[12.5px] text-night-400">{item.hint}</span>}
                  </span>
                  <CornerDownLeft className="hidden h-[14px] w-[14px] shrink-0 text-night-400 group-data-[focus]:block" aria-hidden="true" />
                </ComboboxOption>
              ))}
            </div>
          ))
        )}
      </ComboboxOptions>
    </Combobox>
  );
}

// Ctrl/⌘ K anywhere: find a client, project or invoice, jump to a page, or start something.
export default function CommandPalette({ open, onClose, onCreate }) {
  return (
    <Dialog open={open} onClose={onClose} className="relative z-50">
      <DialogBackdrop
        transition
        className="fixed inset-0 bg-[rgb(var(--backdrop))] backdrop-blur-sm transition-opacity duration-150 data-[closed]:opacity-0"
      />
      <div className="fixed inset-0 overflow-y-auto p-[12px] pt-[10vh] sm:pt-[14vh]">
        <DialogPanel
          transition
          className={clsx(
            "mx-auto w-full max-w-[600px] overflow-hidden rounded-[20px] border border-fg/[0.08] bg-night-800 font-brand shadow-[0_40px_90px_-20px_rgba(0,0,0,0.9)]",
            "transition duration-150 ease-out data-[closed]:scale-[0.98] data-[closed]:opacity-0",
          )}
        >
          {open && <Results onClose={onClose} onCreate={onCreate} />}
        </DialogPanel>
      </div>
    </Dialog>
  );
}
