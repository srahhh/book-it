import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Common = {
  children: ReactNode;
  /** Small icon in a rounded square. */
  icon?: ReactNode;
  /** "after" for forward links (Next, Newer, See all); "before" for back links (Previous, Older). */
  iconPosition?: "before" | "after";
  className?: string;
};
type AsButton = Common & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "className"> & { href?: undefined };
type AsLink = Common & {
  href: string;
  /** Opens in a new tab. */
  external?: boolean;
  /** A plain link for files the browser hands to another app (the calendar's .ics), not an in-app page. */
  file?: boolean;
};

/**
 * Text link: 12/500 graphite, underlined. On hover the words turn ink and the underline redraws left to right.
 * Renders a <button> for actions and a link for navigation.
 */
export function TextLink(props: AsButton | AsLink) {
  const { children, icon, iconPosition = "after", className } = props;
  const cls = ["link", icon && "link--icon", icon && iconPosition === "before" && "link--lead", className].filter(Boolean).join(" ");
  const ib = icon ? <span className="ib">{icon}</span> : null;
  const inner = iconPosition === "before" ? <>{ib}{children}</> : <>{children}{ib}</>;

  if (props.href !== undefined) {
    if (props.external) {
      return <a href={props.href} className={cls} target="_blank" rel="noopener noreferrer">{inner}</a>;
    }
    if (props.file) return <a href={props.href} className={cls}>{inner}</a>;
    return <Link href={props.href} className={cls}>{inner}</Link>;
  }
  const { children: _c, icon: _i, iconPosition: _p, className: _cn, type = "button", ...rest } = props;
  return <button type={type} className={cls} {...rest}>{inner}</button>;
}
