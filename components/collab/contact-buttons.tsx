import { EnvelopeIcon, PhoneIcon, WhatsappLogoIcon } from "@phosphor-icons/react/dist/ssr";
import type { Icon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { contactLinks, type Contact, type ContactLink } from "@/lib/collab";

const ICON: Record<ContactLink["kind"], Icon> = {
  whatsapp: WhatsappLogoIcon,
  phone: PhoneIcon,
  email: EnvelopeIcon,
};

/* The ways to reach the other side of an accepted request: each address
   they gave, with the buttons that open the reader's own app for it,
   WhatsApp, the phone or their email. Nothing is written or sent on this
   site. The address is printed as well, for somebody on a computer who
   calls from their phone. */
export function ContactButtons({ contact, words }: { contact: Contact; words: { subject: string; message: string } }) {
  const links = contactLinks(contact, words);
  const addresses = [...new Set(links.map(({ value }) => value))];
  return (
    <ul className="divide-y divide-border">
      {addresses.map((address) => (
        <li
          key={address}
          className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3 py-4 first:pt-0 last:pb-0"
        >
          <p className="min-w-0 wrap-anywhere text-lg leading-[1.5] text-foreground tabular-nums">{address}</p>
          <div className="flex flex-wrap gap-2 max-sm:w-full">
            {links
              .filter(({ value }) => value === address)
              .map(({ kind, label, href }) => {
                const KindIcon = ICON[kind];
                const outside = kind === "whatsapp" ? { target: "_blank", rel: "noopener noreferrer nofollow" } : null;
                return (
                  <Button
                    key={kind}
                    size="pill"
                    // The first way there is, filled; the others beside it.
                    variant={kind === links[0].kind ? "default" : "outline"}
                    nativeButton={false}
                    render={<a href={href} {...outside} />}
                    className="h-11 px-5 has-data-[icon=inline-start]:ps-4 max-sm:flex-auto"
                  >
                    <KindIcon data-icon="inline-start" weight="bold" />
                    {label}
                    {outside && <span className="sr-only">(opens in new tab)</span>}
                  </Button>
                );
              })}
          </div>
        </li>
      ))}
    </ul>
  );
}
