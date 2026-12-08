import { MoreAppsFooter } from "@workspace/ui/components/more-apps";

import ContactIcons from "../home/contact-icons";

export function Footer() {
  return (
    <MoreAppsFooter current="portfolio">
      <div className="mt-8 space-y-10 px-4 sm:px-6">
        <ContactIcons />
        <div className="flex flex-col items-center justify-center gap-4 font-semibold md:flex-row">
          <p>{`-- Made with React 💙 & Next JS 🤍 --`}</p>

          <p>{`< Developer />`}</p>

          <p>{`-- Varun Teja K --`}</p>
        </div>
      </div>
    </MoreAppsFooter>
  );
}
