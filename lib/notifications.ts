import dayjs from "dayjs";

export function notificationTimeLabel(value: string) {
  const created = dayjs(value);
  const minutes = dayjs().diff(created, "minute");

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;

  const hours = dayjs().diff(created, "hour");
  if (hours < 24) return `${hours} hr ago`;

  const days = dayjs().diff(created, "day");
  if (days < 7) return `${days} d ago`;

  return created.format("DD MMM YYYY");
}
