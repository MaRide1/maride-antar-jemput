import {
  Bike,
  Car,
  Compass,
  Cpu,
  PlugZap,
  ShoppingBag,
  Smartphone,
  Snowflake,
  Utensils,
  Wrench,
} from 'lucide-react';
import type { ServiceItem } from '../types';

export function getServiceTileClasses(name: ServiceItem['iconName']): string {
  switch (name) {
    case 'bike':
      return 'bg-[#eaf1fa] dark:bg-blue-950/70';
    case 'car':
      return 'bg-[#e0f2fe] dark:bg-sky-950/70';
    case 'utensils':
      return 'bg-[#f3e8ff] dark:bg-purple-950/70';
    case 'shopping':
      return 'bg-[#fef9c3] dark:bg-amber-950/60';
    case 'snowflake':
      return 'bg-[#dcfce7] dark:bg-emerald-950/70';
    case 'wrench':
      return 'bg-[#fef3c7] dark:bg-amber-950/70';
    case 'cpu':
      return 'bg-[#fee2e2] dark:bg-rose-950/70';
    case 'plug':
      return 'bg-[#ffedd5] dark:bg-orange-950/70';
    case 'smartphone':
      return 'bg-[#dcfce7] dark:bg-emerald-950/70';
    case 'compass':
      return 'bg-[#ffedd5] dark:bg-orange-950/70';
  }
}

interface ServiceIconProps {
  name: ServiceItem['iconName'];
  className?: string;
}

export function ServiceIcon({ name, className = 'w-6 h-6' }: ServiceIconProps) {
  switch (name) {
    case 'bike':
      return <Bike className={`${className} text-[#013880] dark:text-blue-300`} />;
    case 'car':
      return <Car className={`${className} text-sky-700 dark:text-sky-300`} />;
    case 'utensils':
      return <Utensils className={`${className} text-purple-700 dark:text-purple-300`} />;
    case 'shopping':
      return <ShoppingBag className={`${className} text-amber-700 dark:text-amber-300`} />;
    case 'snowflake':
      return <Snowflake className={`${className} text-emerald-700 dark:text-emerald-300`} />;
    case 'wrench':
      return <Wrench className={`${className} text-amber-800 dark:text-amber-300`} />;
    case 'cpu':
      return <Cpu className={`${className} text-rose-700 dark:text-rose-300`} />;
    case 'plug':
      return <PlugZap className={`${className} text-orange-700 dark:text-orange-300`} />;
    case 'smartphone':
      return <Smartphone className={`${className} text-emerald-700 dark:text-emerald-300`} />;
    case 'compass':
      return <Compass className={`${className} text-orange-700 dark:text-orange-300`} />;
  }
}