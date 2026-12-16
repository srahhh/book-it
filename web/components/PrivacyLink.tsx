import { TextLink } from "./TextLink";

/** A quiet link to the privacy policy, at the foot of the start, join and profile pages. */
export function PrivacyLink() {
  return <p className="legal"><TextLink href="/privacy">Privacy policy</TextLink></p>;
}
