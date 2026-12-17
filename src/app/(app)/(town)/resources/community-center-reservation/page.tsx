import type { Metadata } from "next";
import Image from "next/image";
import {
  COMMUNITY_CENTER_EQUIPMENT,
  COMMUNITY_CENTER_EQUIPMENT_NOTE,
  COMMUNITY_CENTER_GUIDELINES_PDF_PATH,
  COMMUNITY_CENTER_RULES,
} from "@/data/town/community-center-guidelines";
import { getCommunityCenterPhotos } from "@/lib/community-center-photos";
import { CommunityCenterReservationForm } from "@/components/modules/town/community-center-reservation-form";
import { siteConfig } from "@/config/site-config";
import { getMapUrl } from "@/lib/map-utils";
import { PhoneCopyButton } from "@/components/town/phone-copy-button";
import { AddressCopyButton } from "@/components/town/address-copy-button";
import { getBuilderSettings } from "@/lib/town-settings-server";

export const metadata: Metadata = {
  title: "Community Center Reservation",
  description:
    "How to reserve the Harmony Community Center for your event, including capacity, rental rules, and contact information for the Town of Harmony, NC.",
  alternates: {
    canonical: `${siteConfig.url}/resources/community-center-reservation`,
  },
  openGraph: {
    title: "Harmony Community Center Reservation",
    description:
      "How to reserve the Harmony Community Center for your event, including capacity, rental rules, and contact information for the Town of Harmony, NC.",
    url: `${siteConfig.url}/resources/community-center-reservation`,
  },
};

export default async function CommunityCenterReservationPage() {
  const [settings, photos] = await Promise.all([getBuilderSettings(), getCommunityCenterPhotos()]);
  return (
    <article className="bg-cream py-12">
      <div className="container mx-auto max-w-3xl px-4">
        <h1 className="mb-4 font-serif text-3xl font-bold text-sage-dark md:text-4xl">
          Community Center Reservation
        </h1>
        <p className="mb-6 text-[#2D2A24]">
          The Harmony Community Center may be reserved for community gatherings, private events, and
          meetings. Submit the application form below to request a reservation, or contact Town Hall
          directly:
        </p>

        <div className="mb-8 rounded border border-stone bg-white p-5">
          <p className="font-semibold">Town Hall</p>
          <p>
            <span className="inline-flex items-center gap-1">
              <a
                href={`tel:${settings.contactInfo.phone.replace(/[^\d+]/g, "")}`}
                className="text-sage-dark hover:underline"
              >
                {settings.contactInfo.phone}
              </a>
              <PhoneCopyButton
                phone={settings.contactInfo.phone}
                label="Town Hall"
                tone="default"
              />
            </span>
          </p>
          <p className="mt-2 text-sm text-[#4A4640]">
            <span className="inline-flex items-center gap-1">
              <a
                href={getMapUrl(settings.contactInfo.address)}
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors hover:text-sage-dark hover:underline"
              >
                {settings.contactInfo.address}
              </a>
              <AddressCopyButton
                address={settings.contactInfo.address}
                label="Town Hall"
                tone="default"
              />
            </span>
            <br />
            {settings.officeHours.weekday}
          </p>
        </div>

        {photos.length > 0 && (
          <section aria-label="Community Center photos" className="mb-8">
            <ul className="grid gap-4 sm:grid-cols-2">
              {photos.map((photo) => (
                <li key={photo.src}>
                  <figure>
                    <Image
                      src={photo.src}
                      alt={photo.alt}
                      width={800}
                      height={600}
                      sizes="(min-width: 768px) 384px, 100vw"
                      className="h-auto w-full rounded border border-stone object-cover"
                    />
                    {photo.caption && (
                      <figcaption className="mt-1 text-sm text-[#4A4640]">
                        {photo.caption}
                      </figcaption>
                    )}
                  </figure>
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className="mb-6">
          <a
            href={COMMUNITY_CENTER_GUIDELINES_PDF_PATH}
            download
            className="inline-flex items-center gap-2 rounded bg-sage-dark px-4 py-2 font-semibold text-white hover:opacity-90"
          >
            Download the guidelines (PDF)
          </a>
        </p>

        <h2 className="mb-3 font-serif text-2xl font-bold text-sage-dark">Equipment Included</h2>
        <ul className="mb-6 list-inside list-disc space-y-1 text-[#2D2A24]">
          {COMMUNITY_CENTER_EQUIPMENT.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="mb-6 text-sm text-[#4A4640]">{COMMUNITY_CENTER_EQUIPMENT_NOTE}</p>

        <h2 className="mb-3 font-serif text-2xl font-bold text-sage-dark">Reservation Rules</h2>
        <ul className="mb-6 list-inside list-disc space-y-1 text-[#2D2A24]">
          {COMMUNITY_CENTER_RULES.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>

        <h2
          id="reservation-form"
          className="mb-3 scroll-mt-24 font-serif text-2xl font-bold text-sage-dark"
        >
          Reservation Application
        </h2>
        <p className="mb-4 text-[#2D2A24]">
          Submitting this form sends your request to Town Hall. A reservation is not confirmed until
          the application and payment are received.
        </p>
        <CommunityCenterReservationForm />
      </div>
    </article>
  );
}
