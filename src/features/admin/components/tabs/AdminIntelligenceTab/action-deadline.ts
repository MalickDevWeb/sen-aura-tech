export type ProspectActionDeadline = "overdue" | "today" | "tomorrow" | "upcoming" | "invalid";

const isSameLocalDay = (left: Date, right: Date): boolean =>
  left.getFullYear() === right.getFullYear() &&
  left.getMonth() === right.getMonth() &&
  left.getDate() === right.getDate();

export const getProspectActionDeadline = (dueAt: string, now = new Date()): ProspectActionDeadline => {
  const dueDate = new Date(dueAt);
  if (!Number.isFinite(dueDate.getTime())) return "invalid";
  if (dueDate.getTime() < now.getTime()) return "overdue";
  if (isSameLocalDay(dueDate, now)) return "today";

  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  if (isSameLocalDay(dueDate, tomorrow)) return "tomorrow";
  return "upcoming";
};
