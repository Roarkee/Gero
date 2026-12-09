import { Panel, PanelLink, STATUS, formatMoney, toNumber } from "./ui";

// Every invoice's total, grouped by where it stands. Bars share one scale;
// the row label names each one, and paid and overdue also carry their status colour.
const ROWS = [
  { key: "paid", label: "Paid", color: STATUS.good },
  { key: "sent", label: "Sent", color: "rgb(var(--accent))" },
  { key: "partly_paid", label: "Part paid", color: "rgb(var(--accent))" },
  { key: "overdue", label: "Overdue", color: STATUS.warning },
  { key: "draft", label: "Draft", color: "rgb(var(--night-500))" },
];

export default function InvoiceStatusCard({ breakdown = {}, className }) {
  const rows = ROWS.map((row) => ({ ...row, value: toNumber(breakdown[row.key]) }));
  const max = Math.max(...rows.map((row) => row.value), 0);
  const total = rows.reduce((sum, row) => sum + row.value, 0);

  return (
    <Panel
      title="Invoices by status"
      description="Total value of all your invoices"
      action={<PanelLink to="/invoices/list">Invoices</PanelLink>}
      className={className}
    >
      <p className="text-[13px] text-night-300">
        Invoiced in total{" "}
        <span className="ml-[4px] text-[15px] font-semibold tabular-nums text-night-50">{formatMoney(total, 0)}</span>
      </p>

      <ul role="list" className="mt-[18px] flex flex-1 flex-col justify-around gap-[14px]">
        {rows.map((row) => {
          const width = max > 0 ? (row.value / max) * 100 : 0;
          return (
            <li key={row.key} className="grid grid-cols-[76px_minmax(0,1fr)_auto] items-center gap-[12px]">
              <span className="text-[13px] text-night-300">{row.label}</span>
              <span className="h-[12px] rounded-r-[4px] bg-fg/[0.03]">
                {row.value > 0 && (
                  <span
                    className="block h-full rounded-r-[4px]"
                    style={{ width: `${width}%`, minWidth: 3, background: row.color }}
                  />
                )}
              </span>
              <span className="min-w-[96px] text-right text-[13px] font-medium tabular-nums text-night-50">
                {formatMoney(row.value, 0)}
              </span>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
