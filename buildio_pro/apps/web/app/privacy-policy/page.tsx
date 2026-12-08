import type { Metadata } from "next";

import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = {
  title: "Privacy Policy | Buildio.pro",
  description: "How Buildio.pro and its suite of apps handle information.",
  alternates: { canonical: "https://buildio.pro/privacy-policy" },
};

export default function PrivacyPolicyPage() {
  return (
    <LegalPage title="Privacy Policy">
      <section>
        <h2>About this policy</h2>
        <p>
          Buildio.pro is a public directory for independently usable apps
          maintained by Varun Teja. This policy covers the directory and gives
          an overview of the Buildio suite: Secret Santa, Billezy, Housie, Poker
          Planner, and Scribble. Where an app publishes its own privacy policy,
          that policy supplements this shared overview and explains its features
          in more detail. Apps may have different data, sign-in, storage,
          retention, and deletion practices.
        </p>
      </section>
      <section>
        <h2>Information and how it is used</h2>
        <p>
          Visiting the directory does not require an account. The directory
          displays public app names, descriptions, and links; it does not ask
          visitors to submit personal profile information. When you use an app,
          that app may handle information you provide or create, such as a
          display name, room or group details, game activity, messages,
          drawings, or planning data. This information is used to provide the
          features you choose, maintain service security, and respond to support
          requests.
        </p>
        <p className="mt-3">
          The five apps currently use guest access or app-specific browser
          sessions. Google basic profile authentication is currently enabled
          only in Secret Santa. Other apps may offer Google sign-in later; check
          the relevant app for its current choices. The suite does not provide a
          single shared account, and signing in to one app does not sign you in
          to another.
        </p>
      </section>
      <section>
        <h2>Google sign-in in Secret Santa</h2>
        <p>
          Google authentication is currently available only in Secret Santa.
          When you choose it, the app requests the openid, email, and profile
          permissions. Google may provide an account identifier, email address
          and verification status, and, when available, your name, profile
          picture URL, and Google Workspace domain. This information is used to
          verify your identity and recognize your Secret Santa account. The app
          does not request access to Gmail, Google Drive, contacts, or
          calendars.
        </p>
        <p className="mt-3">
          Convex stores the link between your Google account identifier and
          Secret Santa profile, together with authentication session data. Your
          Google name may be used as the initial room display name; the app does
          not copy your Google email address or picture into your room profile.
          Google account data is used for authentication and account access, not
          for advertising, sale to data brokers, or training AI models.
        </p>
        <p className="mt-3">
          You can remove Secret Santa&apos;s access through your{" "}
          <a href="https://myaccount.google.com/connections">
            Google Account connections
          </a>
          . Revoking access does not itself delete existing profiles, room
          information, or account records. Contact us using the deletion request
          instructions below to ask about removing those records.
        </p>
      </section>
      <section>
        <h2>App-specific information</h2>
        <ul>
          <li>
            Secret Santa uses profile and room information, participant
            wishlists, draw assignments, and private room conversations. Its
            guest identifier is stored in browser storage; Google sign-in uses
            basic identity information and an authentication session. Its
            <a
              href="https://secret-santa.buildio.pro/privacy-policy"
              target="_blank"
              rel="noopener noreferrer"
            >
              separate privacy policy
            </a>{" "}
            describes visibility and its 45-day cleanup for eligible room
            activity.
          </li>
          <li>
            Billezy stores bill groups, participant names and optional payment
            details, expenses, and repayment records. Anyone with a group link
            can view its information and edit expenses or repayment records. Its
            recent-bill list stores group identifiers and names in this
            browser&apos;s local storage; this is not a backup. Groups are
            subject to the app&apos;s six-month expiry policy, and deleted
            expenses have app-specific trash controls.
          </li>
          <li>
            Housie can store the number-generator state in this browser&apos;s
            local storage so a game can be resumed. Poker Planner and Scribble
            use guest profiles and room data, such as planning votes or game
            activity, drawings, and chat. Their backend cleanup rules vary by
            data type and are not a single suite-wide retention period.
          </li>
        </ul>
        <p className="mt-3">
          These descriptions are summaries, not a promise that every app has the
          same features. Review the current privacy page within an app, if
          provided, before entering information there.
        </p>
      </section>
      <section>
        <h2>Browser storage, hosting, and sharing</h2>
        <p>
          Apps may store preferences, guest credentials, or limited recent-item
          information in browser storage, and may use cookies for authentication
          where that app offers it. Secret Santa Google sessions use an
          HTTP-only refresh cookie. Clearing browser storage can remove local
          state or sign you out, but does not necessarily delete information
          already stored by an app. Buildio apps use hosting and backend
          providers, including Netlify and Convex for the listed games, to
          deliver pages and process app data. Providers may process technical
          request information such as IP address, browser details, and logs.
        </p>
        <p className="mt-3">
          Information may be visible to other people according to the app and
          room or group settings. Do not enter sensitive information into public
          or shared app spaces. App links, external images, and third-party
          services are governed by their own privacy practices. Buildio does not
          sell personal information for advertising.
        </p>
      </section>
      <section>
        <h2>Retention and deletion requests</h2>
        <p>
          Retention depends on the app and type of information. Some apps
          automatically remove certain old activity; other records may remain
          until an app-specific expiry or deletion action. There is no universal
          account, room, or data deletion control across the suite. Removing
          local browser data or withdrawing Google access does not necessarily
          delete server-held records.
        </p>
        <p className="mt-3">
          To ask about or request deletion of information, email{" "}
          <a href="mailto:varunteja007006@gmail.com">
            varunteja007006@gmail.com
          </a>
          . Identify the app and provide the account email, profile name, or
          relevant room/group details needed to locate the data. Do not send
          passwords or sign-in tokens. Requests are reviewed under applicable
          law and the app&apos;s capabilities; no fixed completion time is
          promised.
        </p>
      </section>
      <section>
        <h2>Changes and contact</h2>
        <p>
          This policy may change as the directory and apps evolve. The effective
          date above identifies this version. For privacy questions or requests,
          contact{" "}
          <a href="mailto:varunteja007006@gmail.com">
            varunteja007006@gmail.com
          </a>
          .
        </p>
      </section>
    </LegalPage>
  );
}
