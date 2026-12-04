import type { LocalizedText } from "@/data/inner/localization";

export type StaticCategoryId =
  | "gym-fitness"
  | "yoga"
  | "pilates"
  | "swimming-pool"
  | "spa-wellness"
  | "facial-treatments"
  | "makeup"
  | "salon-hair"
  | "nails-pedicure";
/** Built-in categories keep fixed art; CMS-created categories use any unique slug. */
export type CategoryId = string;
export type AccessModel = "membership" | "appointment" | "both";
export type Category = {
  id: CategoryId;
  title: LocalizedText;
  description: LocalizedText;
  access: AccessModel;
  group: "fitness" | "wellness" | "beauty";
  /** Gallery image key, or an uploaded image URL; see catalogueImageSrc. */
  image?: string;
};
export type ServiceGalleryImage = {
  src: string;
  alt: LocalizedText;
};

export type Service = {
  slug: string;
  category: CategoryId;
  title: LocalizedText;
  description: LocalizedText;
  access: AccessModel;
  /** Gallery image key, or an uploaded image URL; see catalogueImageSrc. */
  image?: string;
  /** Ordered gallery photography, with the lead image first. */
  gallery?: ServiceGalleryImage[];
  published: boolean;
  /** Null excludes this service. A number selects it and sets its homepage order. */
  homepageOrder: number | null;
};
export type MembershipPlan = {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  categories: CategoryId[];
  poolAccess: "included" | "not-included";
};
