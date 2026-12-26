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

  const pinFill =
    variant === 'light'
      ? '#ffffff'
      : variant === 'dark'
      ? '#013880'
      : 'currentColor';

  const baseTextColor =
    variant === 'light'
      ? 'text-white'
      : variant === 'dark'
      ? 'text-[#013880]'
      : 'text-[#013880] dark:text-white';

  return (
    <span className={`inline-flex items-center gap-2 font-extrabold whitespace-nowrap shrink-0 ${baseTextColor}`}>
      <svg
        viewBox="0 0 64 64"
        className={`${iconClass} shrink-0`}
        aria-hidden="true"
      >
        <path
          d="M32 2C20.954 2 12 10.954 12 22C12 36.5 32 62 32 62C32 62 52 36.5 52 22C52 10.954 43.046 2 32 2Z"
          fill={pinFill}
        />
        <circle cx="32" cy="22" r="8" fill="#EAA32A" />
      </svg>
      <span className={textClass}>
        MaRide <span className="text-[#EAA32A]">ANTAR JEMPUT</span>
      </span>
    </span>
  );
}
