import type { ButtonHTMLAttributes } from "react";

export type AvatarSize = "sm" | "md" | "xl" | "xxl"; // 34, 42, 84, 120

type Props = {
  /** Key from the picture set (public/assets/avatars/<key>.webp). Without one, the first letter shows. */
  avatarKey?: string | null;
  name: string;
  size?: AvatarSize;
  className?: string;
};

const PX: Record<AvatarSize, number> = { sm: 34, md: 42, xl: 84, xxl: 120 };

/** Avatar picture. Decorative by default: the name is almost always written next to it. */
export function Avatar({ avatarKey, name, size = "md", className }: Props) {
  const cls = ["av", `av--${size}`, className].filter(Boolean).join(" ");
  if (!avatarKey) {
    return <span className={`${cls} av--letter`} aria-hidden="true">{name.trim().charAt(0).toUpperCase() || "?"}</span>;
  }
  return (
    <img className={cls} src={`/assets/avatars/${avatarKey}.webp`} alt="" width={PX[size]} height={PX[size]} loading="lazy" decoding="async" />
  );
}

type ButtonProps = Props & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  /** What the button does, for screen readers, e.g. "Your profile and settings". */
  label: string;
};

/** An avatar you can press. Gets a light grey ring on hover. */
export function AvatarButton({ avatarKey, name, size, label, className, type = "button", ...rest }: ButtonProps) {
  return (
    <button type={type} className={["av-btn", className].filter(Boolean).join(" ")} aria-label={label} {...rest}>
      <Avatar avatarKey={avatarKey} name={name} size={size} />
    </button>
  );
}
