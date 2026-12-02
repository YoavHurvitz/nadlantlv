import type { Metadata } from "next";

import { Landing } from "@/components/landing";
import { waitlistConfigured } from "@fj/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "משם לכאן — הדרך שעשו הוריכם, על מפה אחת",
  description:
    "מפה אינטראקטיבית של מסע המשפחה, תמונות ישנות שחוזרות לנוע בסרט, ומזכרת שמגיעה הביתה.",
};

export default function HomePage() {
  return <Landing connected={waitlistConfigured()} />;
}
