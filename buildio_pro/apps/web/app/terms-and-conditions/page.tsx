import type { Metadata } from "next";

import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = {
  title: "Terms and Conditions | Buildio.pro",
  description: "Terms for using Buildio.pro and its apps.",
  alternates: { canonical: "https://buildio.pro/terms-and-conditions" },
};

export default function TermsAndConditionsPage() {
  return (
    <LegalPage title="Terms and Conditions">
      <section>
        <h2>Using Buildio</h2>
        <p>
          Buildio.pro is a directory linking to independently operated tools
          maintained by Varun Teja, including Secret Santa, Billezy, Housie,
          Poker Planner, and Scribble. By using the directory or an app, you
          agree to use it lawfully, provide information you are entitled to
          share, and follow any instructions and app-specific terms shown within
          that service.
        </p>
      </section>
      <section>
        <h2>Your responsibilities</h2>
        <p>
          You are responsible for activity associated with your browser session
          or account, keeping access details private, and ensuring that content
          you submit is appropriate and lawful. Do not harass or threaten
          others, impersonate someone, disrupt an app, bypass access controls,
          or upload content that violates another person&apos;s rights. Room and
          group hosts are responsible for inviting people who should have
          access.
        </p>
      </section>
      <section>
        <h2>App content and transactions</h2>
        <p>
          Buildio apps provide planning and entertainment tools. Participants
          remain responsible for their own gifts, payments, purchases, and
          arrangements with one another. Buildio does not act as a seller,
          payment processor, shipping provider, or guarantor of participant
          conduct. Keep your own copy of information you need; an app may remove
          or change data under its stated retention rules.
        </p>
      </section>
      <section>
        <h2>Availability and changes</h2>
        <p>
          Apps are provided online and may be changed, interrupted, or
          discontinued. Features and stored information may be unavailable due
          to maintenance, technical issues, or app-specific retention. Links to
          third-party websites are provided for convenience and are subject to
          those providers&apos; terms.
        </p>
      </section>
      <section>
        <h2>Limitations</h2>
        <p>
          To the extent permitted by applicable law, Buildio and its maintainer
          are not responsible for indirect or consequential loss arising from
          use of the directory or apps, participant conduct, or temporary
          unavailability. Nothing in these terms excludes responsibility or
          rights that applicable law does not allow to be excluded or limited.
        </p>
      </section>
      <section>
        <h2>Applicable law, updates, and contact</h2>
        <p>
          These terms are subject to applicable law, including any mandatory
          consumer protections that apply to you. They may be updated as the
          services change; the effective date above identifies this version. For
          questions, contact{" "}
          <a href="mailto:varunteja007006@gmail.com">
            varunteja007006@gmail.com
          </a>
          .
        </p>
      </section>
    </LegalPage>
  );
}
