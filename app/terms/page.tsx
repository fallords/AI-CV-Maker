import type { Metadata } from "next";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { TermsContent } from "@/components/pages/TermsContent";

export const metadata: Metadata = {
  title: "Terms of use",
  description: "The terms for using Free AI CV Maker, a free CV and cover letter builder that runs in your browser.",
};

export default function Page() {
  return (
    <>
      <SiteHeader />
      <TermsContent />
      <SiteFooter />
    </>
  );
}
