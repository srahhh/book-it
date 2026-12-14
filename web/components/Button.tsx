import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "highlight";

type Common = {
  variant?: Variant;
  size?: "md" | "sm";
  wide?: boolean;
  /** Icon shown before the label (decorative). */
  icon?: ReactNode;
  /** Icon shown after the label, e.g. the arrow on "Book it". */
  iconAfter?: ReactNode;
  children: string;
  className?: string;
};

type AsButton = Common & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "className"> & { href?: undefined };
type AsLink = Common & { href: string; target?: string; rel?: string };

/**
 * Button: Primary (pink), Secondary (paper), Highlight (yellow).
 * The label is doubled for the hover roll; the second copy is hidden from screen readers.
 * Pass `href` to render a link that looks like a button.
 */
export function Button(props: AsButton | AsLink) {
  const { variant = "primary", size = "md", wide, icon, iconAfter, children, className } = props;
  const cls = ["btn", `btn--${variant}`, size === "sm" && "btn--sm", wide && "btn--wide", className].filter(Boolean).join(" ");
  const inner = (
    <>
      {icon}
      <span className="roll">
        <span className="roll-a">{children}</span>
        <span className="roll-b" aria-hidden="true">{children}</span>
      </span>
      {iconAfter}
    </>
  );

  if (props.href !== undefined) {
    const { href, target, rel } = props;
    return <Link href={href} target={target} rel={rel} className={cls}>{inner}</Link>;
  }
  const { variant: _v, size: _s, wide: _w, icon: _i, iconAfter: _ia, children: _c, className: _cn, type = "button", ...rest } = props;
  return <button type={type} className={cls} {...rest}>{inner}</button>;
}
