import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRightIcon } from "@phosphor-icons/react/dist/ssr";
import { ContactButtons } from "@/components/collab/contact-buttons";
import { CollabFrame, CollabLoading, inlineLink } from "@/components/collab/frame";
import { PackageFacts } from "@/components/collab/package-facts";
import { RequestStatus } from "@/components/collab/request-status";
import { framedCard, framedCardInner } from "@/components/convention/section-heading";
import { Banner, BannerNote } from "@/components/form/banner";
import { Section } from "@/components/form/section";
import { requireUser } from "@/lib/auth";
import {
  REQUESTS,
  SOMETHING_ELSE,
  UUID,
  firstWords,
  formatDay,
  formatMoney,
  requestHref,
  requestsHref,
  type Contact,
} from "@/lib/collab";
import { getMyRequest, lastSharedContact, type RequestView } from "@/lib/collab-requests";
import { creatorHref } from "@/lib/creators";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AcceptRequest } from "./accept-request";
import { DeclineRequest, WithdrawRequest } from "./close-request";

export const metadata: Metadata = { title: "Request", robots: { index: false } };

/* Every request has its own address and the header reads it, so there is
   no static shell to prefetch (see ../../packages/[id]/page.tsx). */
export const instant = false;

export default function RequestPage(props: PageProps<"/collaborate/requests/[id]">) {
  return (
    <main className="flex flex-1 flex-col bg-background">
      <Suspense fallback={<CollabLoading>{REQUESTS.loading}</CollabLoading>}>
        <Request params={props.params} />
      </Suspense>
    </main>
  );
}

/* One request, for either side of it. What the reader can do comes first
   once it is accepted: the ways to reach the other side. The contact
   details are not on the page before that, hidden or otherwise;
   getMyRequest leaves them out. */
async function Request({ params }: { params: PageProps<"/collaborate/requests/[id]">["params"] }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const user = await requireUser(requestHref(id));
  const request = await getMyRequest(user.id, id);
  // Somebody else's request is not here, and nobody is told it exists.
  if (!request) notFound();

  const { side, status, businessName, creatorName } = request;
  const received = side === "received";
  const other = received ? businessName : creatorName;
  const shared = received && status === "sent" ? await lastSharedContact(user.id) : null;

  return (
    <CollabFrame
      eyebrow={received ? REQUESTS.from : REQUESTS.to}
      title={
        !received && request.cardId ? (
          <Link
            href={creatorHref(request.cardId)}
            className="rounded-sm underline decoration-transparent decoration-1 underline-offset-[0.16em] transition-[text-decoration-color] duration-150 ease-hover hover:decoration-foreground/40 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            <bdi>{other}</bdi>
          </Link>
        ) : (
          <bdi>{other}</bdi>
        )
      }
      status={<RequestStatus status={status} side={side} />}
      back={{ href: requestsHref(side), label: REQUESTS.back[side] }}
    >
      <WhereItStands request={request} />
      {request.contact && (
        <Section title={REQUESTS.contact.title(other)} description={REQUESTS.contact.body}>
          <ContactButtons contact={request.contact} words={firstWords(request, side)} />
        </Section>
      )}

      <Section title={REQUESTS.asked[side]}>
        <dl className="-my-3.5 divide-y divide-border">
          <Fact label={REQUESTS.fields.package}>
            {request.packageTitle ?? SOMETHING_ELSE}
            {request.packagePlatform && <PackageFacts platform={request.packagePlatform} className="mt-1" />}
          </Fact>
          {request.packagePrice !== null && (
            <Fact label={REQUESTS.fields.price}>
              <span className="tabular-nums">{formatMoney(request.packagePrice, request.currency!)}</span>
            </Fact>
          )}
          {request.budget !== null && (
            <Fact label={REQUESTS.fields.budget}>
              <span className="tabular-nums">{formatMoney(request.budget, request.currency!)}</span>
            </Fact>
          )}
          {request.neededBy && <Fact label={REQUESTS.fields.neededBy}>{formatDay(request.neededBy)}</Fact>}
          {request.website && (
            <Fact label={REQUESTS.fields.website}>
              <a
                href={request.website}
                target="_blank"
                // Typed by the business, not checked by us.
                rel="noopener noreferrer nofollow"
                className={inlineLink}
              >
                {request.website}
                <ArrowUpRightIcon aria-hidden weight="bold" className="ms-1 inline size-3.5 align-[-0.1em]" />
                <span className="sr-only">(opens in new tab)</span>
              </a>
            </Fact>
          )}
          <Fact label={REQUESTS.fields.message}>
            <span className="whitespace-pre-line">{request.message}</span>
          </Fact>
          <Fact label={REQUESTS.fields.sent}>{formatDate(request.createdAt)}</Fact>
          {request.shared && (
            <Fact label={REQUESTS.fields.shared}>
              <Shared contact={request.shared} />
              {status === "sent" && (
                <span className="mt-1 block text-sm leading-[1.5] text-muted-foreground">
                  {REQUESTS.sharedLater(creatorName)}
                </span>
              )}
            </Fact>
          )}
        </dl>
      </Section>

      {status === "sent" &&
        (received ? (
          /* The decision, floating at the foot of the screen as a form's
             buttons do: a long message would push it out of reach. */
          <div className={cn(framedCard, "sticky bottom-[max(1rem,env(safe-area-inset-bottom,0px))] z-30")}>
            <div
              className={cn(framedCardInner, "flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 shadow-float")}
            >
              <AcceptRequest
                id={id}
                businessName={businessName}
                contact={{
                  email: shared ? (shared.email ?? "") : user.email,
                  phone: shared?.phone ?? "",
                  whatsapp: shared?.whatsapp ?? false,
                }}
              />
              <DeclineRequest id={id} businessName={businessName} />
            </div>
          </div>
        ) : (
          <div>
            <WithdrawRequest id={id} creatorName={creatorName} />
          </div>
        ))}
    </CollabFrame>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 py-3.5 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-5">
      <dt className="text-sm leading-[1.6] text-muted-foreground">{label}</dt>
      <dd className="min-w-0 wrap-anywhere text-base leading-[1.6] text-foreground">{children}</dd>
    </div>
  );
}

function Shared({ contact }: { contact: Contact }) {
  return (
    <>
      {contact.email && <span className="block">{contact.email}</span>}
      {contact.phone && (
        <span className="block tabular-nums">
          {contact.phone}
          {contact.whatsapp && " (WhatsApp)"}
        </span>
      )}
    </>
  );
}

/* How the request stands, where the reader has nothing to do about it,
   and the note the creator sent with the answer. */
function WhereItStands({ request }: { request: RequestView }) {
  const { side, status, businessName, creatorName, replyNote } = request;
  const received = side === "received";
  const date = formatDate(request.respondedAt);
  const { stands } = REQUESTS;
  if (status === "sent") return received ? null : <Banner tone="waiting">{stands.waiting(creatorName)}</Banner>;
  if (status === "withdrawn") {
    return <Banner>{received ? stands.withdrawn(businessName, date) : stands.withdrawnByYou(date)}</Banner>;
  }
  const note = replyNote && (
    <>
      {received ? REQUESTS.ownNote : REQUESTS.note(creatorName)}
      <BannerNote good={status === "accepted"}>{replyNote}</BannerNote>
    </>
  );
  if (status === "accepted") {
    // The contact details right under it say that it was accepted.
    return note ? <Banner tone="good">{note}</Banner> : null;
  }
  return (
    <Banner tone="bad">
      {received ? stands.declinedByYou(date) : stands.declined(creatorName, date)}
      {note && <span className="mt-2 block">{note}</span>}
    </Banner>
  );
}
