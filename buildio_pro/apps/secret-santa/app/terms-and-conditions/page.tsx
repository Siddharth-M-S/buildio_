import type { Metadata } from "next";

import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = {
  title: "Terms and Conditions | Secret Santa",
  description: "Terms for using Secret Santa gift-exchange rooms.",
  alternates: {
    canonical: "https://secret-santa.buildio.pro/terms-and-conditions",
  },
};

export default function TermsAndConditionsPage() {
  return (
    <LegalPage title="Terms and Conditions">
      <section>
        <h2>Using Secret Santa</h2>
        <p>
          Secret Santa helps people organize gift exchanges by creating rooms,
          inviting participants, sharing wishlists, and drawing assignments. You
          must use the service lawfully and provide information you are entitled
          to share. You are responsible for keeping your sign-in access secure
          and for activity associated with your account.
        </p>
      </section>
      <section>
        <h2>Gift exchanges and participant conduct</h2>
        <p>
          Participants are responsible for their own gifts, spending decisions,
          shipping, and arrangements with other participants. The service does
          not buy, sell, deliver, insure, or guarantee gifts, and it cannot
          guarantee that participants will follow through.
        </p>
        <p className="mt-3">
          Do not use the service to harass, threaten, impersonate, disrupt, gain
          unauthorized access to rooms or accounts, or share unlawful or harmful
          content. Room hosts are responsible for inviting people who should
          have access to their room.
        </p>
      </section>
      <section>
        <h2>Availability and changes</h2>
        <p>
          The service is provided as an online tool and may be changed,
          interrupted, or discontinued. Features and room data may be
          unavailable during maintenance or due to technical issues. Do not rely
          on the service as the only copy of information you need for an
          exchange.
        </p>
      </section>
      <section>
        <h2>Limitations</h2>
        <p>
          To the extent permitted by applicable law, the project and its
          maintainers are not responsible for indirect or consequential losses
          arising from use of the service, missed gifts, participant conduct, or
          temporary unavailability. Nothing in these terms excludes a
          responsibility that applicable law does not allow to be excluded.
        </p>
      </section>
      <section>
        <h2>Applicable law and updates</h2>
        <p>
          These terms are subject to applicable law. The applicable rules and
          rights depend on the circumstances and cannot be specified here for
          every user. Terms may be updated as the service changes; the effective
          date above identifies this version. Continued use after an update
          means you accept the revised terms where applicable law permits.
        </p>
      </section>
      <section>
        <h2>Questions</h2>
        <p>
          For questions about these terms, contact the project maintainer
          through the{" "}
          <a
            href="https://github.com/varunteja007006/buildio/issues"
            target="_blank"
            rel="noopener noreferrer"
          >
            Buildio GitHub repository
          </a>
          . Do not post passwords or sign-in tokens in an issue.
        </p>
      </section>
    </LegalPage>
  );
}
