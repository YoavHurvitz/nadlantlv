import type { Metadata } from "next";

import { Landing } from "@/components/landing";

export const metadata: Metadata = {
  title: "משם לכאן — הדרך שעשו הוריכם, על מפה אחת",
  description:
    "מפה אינטראקטיבית של מסע המשפחה, תמונות ישנות שחוזרות לנוע בסרט, ואלבום עם קישור לסרט.",
};

export default function HomePage() {
  return <Landing />;
}
