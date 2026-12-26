interface BrandMarkProps {
  variant?: 'light' | 'dark' | 'auto';
  size?: 'sm' | 'md' | 'lg';
}

export function BrandMark({ variant = 'light', size = 'md' }: BrandMarkProps) {
  const iconClass = size === 'lg' ? 'w-12 h-12' : size === 'sm' ? 'w-6 h-6' : 'w-7 h-7';
  const textClass =
    size === 'lg'
      ? 'text-2xl tracking-tight'
      : size === 'sm'
      ? 'text-sm tracking-tight'
      : 'text-base sm:text-lg tracking-tight';

  const baseTextColor =
    variant === 'light'
      ? 'text-white'
      : variant === 'dark'
      ? 'text-[#013880]'
      : 'text-[#013880] dark:text-white';

  return (
    <span className={`inline-flex items-center gap-2 font-extrabold whitespace-nowrap shrink-0 ${baseTextColor}`}>
      <img
        src="/logo.png"
        alt="Logo MaRide"
        className={`${iconClass} object-contain shrink-0 rounded-lg`}
      />
      <span className={textClass}>
        MaRide <span className="text-[#EAA32A]">ANTAR JEMPUT</span>
      </span>
    </span>
  );
}