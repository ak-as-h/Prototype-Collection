"use client";

import {
  Boxes,
  Building2,
  Car,
  Compass,
  Cpu,
  Factory,
  GraduationCap,
  HardHat,
  Hotel,
  Landmark,
  Layers,
  ShoppingBag,
  Sprout,
  Stethoscope,
  Truck,
  type LucideProps,
} from "lucide-react";
import { getIndustryMeta } from "@/lib/normalize";

const ICONS = {
  Stethoscope,
  HardHat,
  Boxes,
  Cpu,
  GraduationCap,
  ShoppingBag,
  Building2,
  Factory,
  Hotel,
  Compass,
  Car,
  Sprout,
  Truck,
  Landmark,
  Layers,
} as const;

export function IndustryIcon({
  industryName,
  iconKey,
  ...props
}: { industryName: string; iconKey?: string } & LucideProps) {
  const key = iconKey || getIndustryMeta(industryName).icon;
  const Icon = ICONS[key as keyof typeof ICONS] || Layers;
  return <Icon {...props} />;
}
