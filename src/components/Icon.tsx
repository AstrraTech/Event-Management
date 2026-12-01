import {
  Baby, BedDouble, Bus, Briefcase, Brush, Cake, CakeSlice, Camera, ClipboardList, Drum, Flame, Flower, Flower2, Gem, Gift, Hand,
  Heart, House, Landmark, Lightbulb, Mail, Mic, Music, PartyPopper, Shirt, Sparkles, Tent, Users, UtensilsCrossed, Wine,
  type LucideProps,
} from 'lucide-react';

// Curated map: admin picks an icon by name; unknown names fall back to Sparkles.
const ICONS = {
  Baby, BedDouble, Bus, Briefcase, Brush, Cake, CakeSlice, Camera, ClipboardList, Drum, Flame, Flower, Flower2, Gem, Gift, Hand,
  Heart, Home: House, Landmark, Lightbulb, Mail, Mic, Music, PartyPopper, Shirt, Sparkles, Tent, Users, UtensilsCrossed, Wine,
} as const;

export const ICON_NAMES = Object.keys(ICONS);

export function Icon({ name, ...props }: { name?: string | null } & LucideProps) {
  const C = (name && (ICONS as Record<string, React.ComponentType<LucideProps>>)[name]) || Sparkles;
  return <C aria-hidden="true" {...props} />;
}
