import type { ElementType, HTMLAttributes } from "react";

type Props = HTMLAttributes<HTMLElement> & {
  /** "dashed" for add slots, "host" for the host's periwinkle outline, "you" for your own butter tile. */
  variant?: "plain" | "dashed" | "host" | "you";
  as?: ElementType;
};

/** Card: the card fill with a 2px white edge. */
export function Card({ variant = "plain", as: Tag = "section", className, ...rest }: Props) {
  const cls = ["card", variant !== "plain" && `card--${variant}`, className].filter(Boolean).join(" ");
  return <Tag className={cls} {...rest} />;
}
