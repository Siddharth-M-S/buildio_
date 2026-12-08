import type { Metadata } from "next";

import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = {
  title: "Privacy Policy | Secret Santa",
  description:
    "How Secret Santa handles account, room, and wishlist information.",
  alternates: { canonical: "https://secret-santa.buildio.pro/privacy-policy" },
};

export default function PrivacyPolicyPage() {
  return (
    <LegalPage title="Privacy Policy">
      <section>
        <h2>About this policy</h2>
        <p>
          This policy explains how Buildio Secret Santa at
          secret-santa.buildio.pro handles personal information. The project is
          maintained by Varun Teja, who can be contacted using the email below.
        </p>
      </section>
      <section>
        <h2>Information used by the service</h2>
        <p>
          Secret Santa uses the information needed to create an account and run
          gift-exchange rooms. Guest accounts have a browser-stored identifier
          and a profile name, with optional emoji and role preferences. If you
          choose Google sign-in, the service receives basic Google profile
          information, including your name and email address, to create and
          recognize your account. Guest and Google profiles are separate.
        </p>
        <p className="mt-3">
          Room information can include room settings, participant profiles,
          wishlists, draw assignments, and anonymous private Santa chat messages
          or reactions. Room members can see participant wishlists. Assignments
          and private conversations are shown according to the room features and
          access rules.
        </p>
      </section>
      <section>
        <h2>Google account data and permissions</h2>
        <p>
          Google sign-in requests only the openid, email, and profile
          permissions. Google provides an account identifier, email address and
          verification status, and, when available, your name, profile picture
          URL, and Google Workspace domain. This information is processed to
          verify your identity and recognize your account when you return. We do
          not request access to Gmail, Google Drive, contacts, or calendars.
        </p>
        <p className="mt-3">
          Convex stores the link between your Google account identifier and your
          Secret Santa profile, together with authentication session data. Your
          Google name is used as the initial room display name; you can change
          your display name in the app. The app does not copy your Google email
          address or picture into your room profile. Google sign-in data is used
          only for authentication and account access, not for advertising, sale
          to data brokers, or training AI models.
        </p>
        <p className="mt-3">
          You can remove Secret Santa&apos;s access through your{" "}
          <a href="https://myaccount.google.com/connections">
            Google Account connections
          </a>
          . Removing access does not itself delete existing Secret Santa
          profiles, room information, or account records. To request their
          removal, use the contact instructions under Retention and deletion
          requests below.
        </p>
      </section>
      <section>
        <h2>How information is used</h2>
        <p>
          Account and room information is used to provide sign-in, operate gift
          exchanges and room features, and respond to support or security
          issues. Hosting and backend providers process information as needed to
          run the website and its data services. We do not sell personal
          information or use Google account data for advertising.
        </p>
      </section>
      <section>
        <h2>Browser storage and service providers</h2>
        <p>
          Guest access stores its identifier in your browser&apos;s local
          storage. When you choose Google sign-in, the sign-in session uses an
          HTTP-only refresh cookie. These are used to keep you signed in and
          associate your activity with the right profile.
        </p>
        <p className="mt-3">
          The website is hosted through Netlify and account and room data are
          handled by Convex. Google is used only for sign-in; Secret Santa does
          not request access to Gmail or Google Drive.
        </p>
      </section>
      <section>
        <h2>Sharing and security</h2>
        <p>
          Participant profiles and wishlists are visible to room members. Your
          recipient is visible to you; the host can see the full pairing list
          only after all participants approve the reveal. Private Santa chat is
          available to the matched participants. Authorized maintainers and
          service providers may access data to operate the service, address
          security or support issues, or meet legal obligations. Hosting and
          backend providers may process technical information such as IP
          addresses, browser details, and request logs.
        </p>
        <p className="mt-3">
          Keep room codes and guest credentials private, and avoid sharing
          sensitive information in wishlists or chat. Linked websites and
          externally hosted wishlist images may receive technical information
          from your browser and follow their own privacy policies. No online
          service can guarantee complete security.
        </p>
      </section>
      <section>
        <h2>Retention and deletion requests</h2>
        <p>
          Signing out removes the browser&apos;s guest credential, but does not
          delete the guest or Google profile or associated room data. There is
          no in-app account or whole-room deletion control. To request review of
          account or room data removal, email the project maintainer at{" "}
          <a href="mailto:varunteja007006@gmail.com">
            varunteja007006@gmail.com
          </a>
          . Include the account email or profile name and relevant room code;
          never send passwords or sign-in tokens. You can also use the{" "}
          <a
            href="https://github.com/varunteja007006/buildio/issues"
            target="_blank"
            rel="noopener noreferrer"
          >
            Buildio GitHub repository
          </a>{" "}
          for general questions, but avoid posting personal information
          publicly.
        </p>
        <p className="mt-3">
          Wishlist items, draw assignments, and private Santa chat messages are
          eligible for automated cleanup once they are more than 45 days old.
          Game records may remain longer when later draw or scheduled-draw
          activity exists. Guest and Google profiles, room records, and
          memberships and Google account links are not covered by this cleanup
          and remain until a separate removal process. Sign-in sessions are
          managed separately and can expire or be ended by signing out. The
          project does not promise a fixed time to process removal requests.
        </p>
      </section>
      <section>
        <h2>Policy changes and contact</h2>
        <p>
          This policy may be updated as the service changes. The effective date
          above indicates the latest version. For questions or privacy requests,
          email{" "}
          <a href="mailto:varunteja007006@gmail.com">
            varunteja007006@gmail.com
          </a>
          .
        </p>
      </section>
    </LegalPage>
  );
}
