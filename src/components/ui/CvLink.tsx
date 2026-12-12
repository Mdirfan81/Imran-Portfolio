import type { ComponentPropsWithRef } from "react";
import { SITE } from "../../data/site";

/**
 * Link to the CV. `__HAS_CV__` is set at build time from whether
 * public/cv.pdf exists: with the file it downloads; without it the link
 * becomes an email request, so visitors never download a broken file.
 */
const cvProps = __HAS_CV__
  ? { href: SITE.cv, download: true }
  : { href: `mailto:${SITE.email}?subject=${encodeURIComponent("CV request")}` };

/** Pass the wording for a real download, and for the email fallback. */
function CvLink({ label, requestLabel, ...rest }: Omit<ComponentPropsWithRef<"a">, "href" | "children"> & { label: string; requestLabel: string }) {
  return (
    <a {...cvProps} {...rest}>
      {__HAS_CV__ ? label : requestLabel}
    </a>
  );
}

export default CvLink;
