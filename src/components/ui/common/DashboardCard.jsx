"use client";
import { createMemoizedComponent } from '@/lib/optimizeComponent';

/**
 * Each card colour as a hex value. Exported so the list under a dashboard can colour its
 * title bar the same as the card that was clicked (SectionCard `color`).
 */
export const CARD_COLORS = {
  default: '#3482AE',
  primary: '#3482AE',
  blue: '#5aa7ff',
  success: '#2ed8b6',
  warning: '#FFB64D',
  danger: '#e74c3c',
  info: '#3482AE',
  teal: '#20c997',
  purple: '#6f42c1',
  pink: '#e83e8c',
  orange: '#fd7e14',
  indigo: '#6610f2',
};
export const cardColor = (variant) => CARD_COLORS[variant] || CARD_COLORS.default;

const DashboardCard = createMemoizedComponent(({
  title,
  icon,
  onClick,
  variant = 'default',
  loading = false,
  disabled = false,
  counter = null,
  bgColor,
  className = '',
}) => {
  // bgColor (a Tailwind class) still wins when given; otherwise the variant's colour.
  return (
    <div
      onClick={!disabled && !loading ? onClick : undefined}
      style={bgColor ? undefined : { backgroundColor: cardColor(variant) }}
      className={`
        ${bgColor || ''} text-white rounded-[3px] p-4
        ${onClick && !disabled ? 'cursor-pointer' : ''}
        ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
        transition-all duration-200 shadow-md h-[78px] flex flex-col items-center justify-center text-center
        ${className}
      `}
    >
      {/* The number and the icon share ONE 26px slot (in px — h-6 would be only 18px here, as the
          root font is 12px, and the 24px Admin Setting icons spilled onto the title). So every
          title sits on the same line whether the card shows a count (Pending 5) or an icon, and
          no icon overlaps its title. The icon is held at the top of the slot. */}
      {counter !== null && (
        <div className="fs-keep flex h-[26px] items-center text-2xl font-bold leading-none mb-1">{loading ? '...' : counter}</div>
      )}
      {counter === null && icon && (
        <div className="flex h-[26px] items-start text-white mb-1">{icon}</div>
      )}
      {/* Same as the TMS card: 13px label, normal weight, 3px corners, 78px high, no hover effect. */}
      <p className="text-[13px] uppercase leading-tight">{title}</p>
    </div>
  );
});

export default DashboardCard;
