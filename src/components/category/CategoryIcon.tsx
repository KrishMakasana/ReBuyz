import {
  Headphones,
  Laptop,
  Package,
  Refrigerator,
  Shirt,
  Smartphone,
  Sofa,
  type LucideProps,
} from "lucide-react";

const ICONS = {
  smartphone: Smartphone,
  laptop: Laptop,
  headphones: Headphones,
  refrigerator: Refrigerator,
  shirt: Shirt,
  sofa: Sofa,
  package: Package,
} as const;

export function CategoryIcon({ name, ...props }: { name: string } & LucideProps) {
  const Icon = ICONS[name as keyof typeof ICONS] ?? Package;
  return <Icon aria-hidden {...props} />;
}
