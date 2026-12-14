import type { ButtonHTMLAttributes } from "react";

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-pressed"> & {
  /** Toggle chips (RSVP, filters, quick picks) pass `pressed`; plain action chips leave it out. */
  pressed?: boolean;
};

/** Chip: a pill toggle. Selected chips go yellow with a tick. */
export function Chip({ pressed, className, type = "button", ...rest }: Props) {
  return <button type={type} className={["chip", className].filter(Boolean).join(" ")} aria-pressed={pressed} {...rest} />;
}
