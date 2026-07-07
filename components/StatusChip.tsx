type Status = "live" | "open" | "locked" | "eliminated" | "qualified";

const LABELS: Record<Status, string> = {
  live: "Live",
  open: "Registration open",
  locked: "Locked",
  eliminated: "Eliminated",
  qualified: "Qualified",
};

export default function StatusChip({
  status,
  label,
}: {
  status: Status;
  label?: string;
}) {
  return <span className={`chip chip-${status}`}>{label ?? LABELS[status]}</span>;
}
