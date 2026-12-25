"use client";

import Link from "next/link";
import { Fragment } from "react";
import { SITE } from "@/lib/site";

const linkClass = "underline decoration-1 underline-offset-[3px] hover:decoration-2";

/**
 * One paragraph of the privacy notice or the terms. "{operator}" becomes the operator's name,
 * "{email}" a mailto link, "{privacy}" and "{terms}" links to those pages, labelled with the
 * text given in `links`.
 */
export function LegalText({ text, links }: { text: string; links: { privacy: string; terms: string } }) {
  const parts = text.split(/(\{operator\}|\{email\}|\{privacy\}|\{terms\})/);
  return (
    <>
      {parts.map((part, i) => {
        if (part === "{operator}") return <Fragment key={i}>{SITE.operator}</Fragment>;
        if (part === "{email}")
          return (
            <a key={i} className={linkClass} href={`mailto:${SITE.contactEmail}`}>
              {SITE.contactEmail}
            </a>
          );
        if (part === "{privacy}")
          return (
            <Link key={i} className={linkClass} href="/privacy/">
              {links.privacy}
            </Link>
          );
        if (part === "{terms}")
          return (
            <Link key={i} className={linkClass} href="/terms/">
              {links.terms}
            </Link>
          );
        return <Fragment key={i}>{part}</Fragment>;
      })}
    </>
  );
}
