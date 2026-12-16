import { LegalContent } from "@/components/inner/legal-content";
import { legalDocuments, type LegalSlug } from "@/data/legal";
import { AboutContent } from "@/components/inner/about";
import { ServicesDirectoryHero } from "@/components/inner/catalogue-heroes";
import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pages } from "@/data/inner-pages";
import { pageLayouts } from "@/data/catalogue/page-layouts";
import { supportingPages } from "@/data/catalogue/supporting";
import { ui } from "@/data/inner/ui";
import { SiteFrame } from "@/components/inner/site-frame";
import { Hero, Story } from "@/components/inner/editorial";
import { Questions } from "@/components/inner/questions";
import { ServiceCards } from "@/components/inner/service-cards";
import { GalleryGrid } from "@/components/inner/gallery-grid";
import { PhotoGallery } from "@/components/inner/photo-gallery";
import { getGalleryPhotos } from "@/data/inner/gallery-photos";
import { PackageCards } from "@/components/inner/package-cards";
import {
  ContactDetails,
  ContactIntro,
} from "@/components/inner/contact-details";
import { AppointmentFromQuery } from "@/components/inner/appointment-enquiry";
import { OnlineBookingFlow } from "@/components/inner/online-booking/online-booking-flow";
import { isAltegioConfigured } from "@/lib/altegio/config";
import {
  CatalogueIntro,
  CategoryCards,
  PoolAccess,
} from "@/components/inner/catalogue";
import { Memberships, Journey } from "@/components/inner/memberships";
import { hydrateCatalogue } from "@/lib/cms/catalogue";
import { getServiceGroups } from "@/data/catalogue/enquiry-groups";

type InnerPageProps = { params: Promise<{ lang: string; section: string }> };
async function resolvePage(lang: string, section: string) {
  await hydrateCatalogue();
  if (lang !== "en" && lang !== "ar") notFound();
  if (!Object.hasOwn(pages, section) || !Object.hasOwn(pageLayouts, section))
    notFound();
  return { lang, page: pages[section], layout: pageLayouts[section] } as const;
}
export function generateStaticParams() {
  return ["en", "ar"].flatMap((lang) =>
    Object.keys(pageLayouts).map((section) => ({ lang, section })),
  );
}
export async function generateMetadata({
  params,
}: InnerPageProps): Promise<Metadata> {
  const { lang: language, section } = await params;
  const { lang, page } = await resolvePage(language, section);
  return {
    title: `${page.title[lang]} | Royal Longevity`,
    description: page.description[lang],
    alternates: { languages: { en: `/en/${section}`, ar: `/ar/${section}` } },
    ...(Object.hasOwn(supportingPages, section) &&
    supportingPages[section].status === "awaiting-content"
      ? { robots: { index: false, follow: true } }
      : {}),
  };
}
export default async function InnerPage({ params }: InnerPageProps) {
  const { lang: language, section } = await params;
  const { lang, page, layout } = await resolvePage(language, section);
  return (
    <SiteFrame lang={lang} path={section}>
      {section === "contact" ? (
        <ContactIntro
          lang={lang}
          title={page.title[lang]}
          description={page.description[lang]}
          eyebrow={page.eyebrow[lang]}
        />
      ) : section === "services" ? (
        <ServicesDirectoryHero lang={lang} />
      ) : layout.hero === "intro" ? (
        <CatalogueIntro
          lang={lang}
          eyebrow={page.eyebrow[lang]}
          title={page.title[lang]}
          description={page.description[lang]}
        />
      ) : (
        <Hero page={page} lang={lang} />
      )}
      {Object.hasOwn(legalDocuments, section) && (
        <LegalContent lang={lang} slug={section as LegalSlug} />
      )}
      {layout.sections.map((block) => {
        switch (block) {
          case "about":
            return <AboutContent key={block} page={page} lang={lang} />;
          case "story":
            return <Story key={block} page={page} lang={lang} />;
          case "categories":
            return <CategoryCards key={block} lang={lang} />;
          case "beauty-categories":
            return <CategoryCards key={block} lang={lang} group="beauty" />;
          case "wellness-categories":
            return <CategoryCards key={block} lang={lang} group="wellness" />;
          case "salon-services":
            return (
              <ServiceCards key={block} lang={lang} category="salon-hair" />
            );
          case "gallery":
            return section === "gallery" ? (
              <PhotoGallery
                key={block}
                lang={lang}
                images={getGalleryPhotos(lang)}
              />
            ) : (
              <GalleryGrid key={block} lang={lang} />
            );
          case "packages":
            return <PackageCards key={block} lang={lang} />;
          case "contact":
            return <ContactDetails key={block} lang={lang} />;
          case "appointments":
            if (isAltegioConfigured()) {
              return <OnlineBookingFlow key={block} lang={lang} />;
            }
            return (
              <Suspense
                key={block}
                fallback={
                  <p className="py-10" role="status">
                    {ui.select[lang]}
                  </p>
                }
              >
                <AppointmentFromQuery
                  lang={lang}
                  serviceGroups={getServiceGroups(lang)}
                />
              </Suspense>
            );
          case "memberships":
            return <Memberships key={block} lang={lang} />;
          case "appointment-journey":
            return <Journey key={block} lang={lang} />;
          case "pool-access":
            return <PoolAccess key={block} lang={lang} />;
          case "questions":
            return <Questions key={block} lang={lang} />;
          case "all-questions":
            return <Questions key={block} lang={lang} full />;
        }
      })}
    </SiteFrame>
  );
}
