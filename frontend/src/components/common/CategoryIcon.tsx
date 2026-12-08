import {
  Cpu,
  Flower2,
  Paintbrush,
  Sparkles,
  Truck,
  Wind,
  Wrench,
  Zap,
  ShieldCheck,
} from 'lucide-react';

export function CategoryIcon({
  name,
  className = 'h-5 w-5',
}: {
  name: string;
  className?: string;
}) {
  switch (name) {
    case 'Sparkles':
      return <Sparkles className={className} />;
    case 'Wrench':
      return <Wrench className={className} />;
    case 'Zap':
      return <Zap className={className} />;
    case 'Wind':
      return <Wind className={className} />;
    case 'Paintbrush':
      return <Paintbrush className={className} />;
    case 'Flower2':
      return <Flower2 className={className} />;
    case 'Cpu':
      return <Cpu className={className} />;
    case 'Truck':
      return <Truck className={className} />;
    default:
      return <ShieldCheck className={className} />;
  }
}
