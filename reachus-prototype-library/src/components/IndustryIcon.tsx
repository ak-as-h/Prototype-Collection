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
  Layers,
  ShoppingBag,
  Sprout,
  Stethoscope,
  Truck,
} from "lucide-react";

const ICON_MAP: Array<{ match: RegExp; Icon: typeof Layers }> = [
  { match: /health/i, Icon: Stethoscope },
  { match: /construct/i, Icon: HardHat },
  { match: /wholesale|distribut/i, Icon: Boxes },
  { match: /information\s*tech|\bit\b|software/i, Icon: Cpu },
  { match: /educat|school/i, Icon: GraduationCap },
  { match: /retail|grocery/i, Icon: ShoppingBag },
  { match: /real\s*estate|property/i, Icon: Building2 },
  { match: /manufactur/i, Icon: Factory },
  { match: /hospitality|hotel|accom/i, Icon: Hotel },
  { match: /counsel|career/i, Icon: Compass },
  { match: /auto/i, Icon: Car },
  { match: /agri/i, Icon: Sprout },
  { match: /logistic|fleet|freight/i, Icon: Truck },
];

export function IndustryIcon({ industry }: { industry: string }) {
  const found = ICON_MAP.find((entry) => entry.match.test(industry));
  const Icon = found ? found.Icon : Layers;
  return <Icon className="h-4 w-4 text-blue-700" strokeWidth={1.85} aria-hidden="true" />;
}
