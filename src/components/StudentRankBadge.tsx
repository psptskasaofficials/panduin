import React, { useId } from 'react';
import { getStudentRankMeta, type StudentRankKey } from '../lib/studentRank';

interface StudentRankBadgeProps {
  level?: string | null;
  size?: 'xs' | 'sm' | 'md';
  showTooltip?: boolean;
  className?: string;
}

const CrestIcon: React.FC<{ rankKey: StudentRankKey; sizeClass: string }> = ({
  rankKey,
  sizeClass,
}) => {
  const uid = useId().replace(/:/g, '');

  if (rankKey === 'intervensi') {
    // WARRIOR — Bronze shield
    return (
      <svg
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={sizeClass}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`bronze-${uid}`} x1="4" y1="3" x2="24" y2="25" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E6A15C" />
            <stop offset="50%" stopColor="#C87533" />
            <stop offset="100%" stopColor="#7C3F12" />
          </linearGradient>
        </defs>
        <path
          d="M14 2.5L23.5 6.2V13.4C23.5 19.3 19.4 23.6 14 25.5C8.6 23.6 4.5 19.3 4.5 13.4V6.2L14 2.5Z"
          fill={`url(#bronze-${uid})`}
          stroke="#6B3410"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M14 5.2L20.8 7.9V13.2C20.8 17.6 17.8 20.9 14 22.5C10.2 20.9 7.2 17.6 7.2 13.2V7.9L14 5.2Z"
          fill="#9E5520"
          fillOpacity="0.45"
          stroke="#F4C794"
          strokeOpacity="0.7"
          strokeWidth="0.9"
        />
        <path
          d="M10.2 14.2L14 10.6L17.8 14.2"
          stroke="#FFF3E0"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="14" cy="17.2" r="1.4" fill="#FFE0B2" />
      </svg>
    );
  }

  if (rankKey === 'level_0') {
    // MASTER — Silver shield
    return (
      <svg
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={sizeClass}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`silver-${uid}`} x1="4" y1="2" x2="24" y2="25" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="45%" stopColor="#CBD5E1" />
            <stop offset="100%" stopColor="#64748B" />
          </linearGradient>
        </defs>
        <path
          d="M14 2.3L23.5 6V13.3C23.5 19.2 19.4 23.7 14 25.6C8.6 23.7 4.5 19.2 4.5 13.3V6L14 2.3Z"
          fill={`url(#silver-${uid})`}
          stroke="#475569"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M14 5L20.8 7.7V13.1C20.8 17.5 17.8 20.9 14 22.6C10.2 20.9 7.2 17.5 7.2 13.1V7.7L14 5Z"
          fill="#475569"
          fillOpacity="0.22"
          stroke="#FFFFFF"
          strokeOpacity="0.85"
          strokeWidth="0.9"
        />
        <path
          d="M9.8 15.6L14 11.8L18.2 15.6M10.8 12.2L14 9.2L17.2 12.2"
          stroke="#1E293B"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (rankKey === 'level_1_2') {
    // EPIC — Emerald green shield
    return (
      <svg
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={sizeClass}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`epic-${uid}`} x1="4" y1="2" x2="24" y2="25" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6EE7B7" />
            <stop offset="50%" stopColor="#10B981" />
            <stop offset="100%" stopColor="#047857" />
          </linearGradient>
        </defs>
        <path
          d="M14 2.2L23.8 5.8L22.8 14C22.2 19.5 18.8 23.6 14 25.6C9.2 23.6 5.8 19.5 5.2 14L4.2 5.8L14 2.2Z"
          fill={`url(#epic-${uid})`}
          stroke="#065F46"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M14 5L20.8 7.6L20 13.6C19.5 17.8 17.1 20.9 14 22.5C10.9 20.9 8.5 17.8 8 13.6L7.2 7.6L14 5Z"
          fill="#064E3B"
          fillOpacity="0.28"
          stroke="#D1FAE5"
          strokeOpacity="0.8"
          strokeWidth="0.9"
        />
        <path
          d="M14 8.5L17.6 13.5L14 18.5L10.4 13.5L14 8.5Z"
          fill="#ECFDF5"
          stroke="#047857"
          strokeWidth="1"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (rankKey === 'cakap') {
    // LEGEND — Gold crowned crest
    return (
      <svg
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={sizeClass}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`gold-${uid}`} x1="3" y1="2" x2="25" y2="25" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="50%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
        </defs>
        <path
          d="M8.5 5.2L10.5 2.5L14 4.2L17.5 2.5L19.5 5.2L23.8 6.5L22.8 14.2C22.2 19.6 18.8 23.8 14 25.8C9.2 23.8 5.8 19.6 5.2 14.2L4.2 6.5L8.5 5.2Z"
          fill={`url(#gold-${uid})`}
          stroke="#92400E"
          strokeWidth="1.45"
          strokeLinejoin="round"
        />
        <path
          d="M14 6.5L20.6 8.8L19.9 14C19.4 18.1 17 21.1 14 22.7C11 21.1 8.6 18.1 8.1 14L7.4 8.8L14 6.5Z"
          fill="#92400E"
          fillOpacity="0.24"
          stroke="#FEF9C3"
          strokeOpacity="0.9"
          strokeWidth="0.9"
        />
        <path
          d="M14 9.5L15.4 12.4L18.6 12.8L16.3 15L16.9 18.2L14 16.6L11.1 18.2L11.7 15L9.4 12.8L12.6 12.4L14 9.5Z"
          fill="#FFFBEB"
          stroke="#92400E"
          strokeWidth="0.8"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  // MYTHIC — Silver rim + Royal Purple jewel crest
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={sizeClass}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`mythic-rim-${uid}`} x1="3" y1="2" x2="25" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F8FAFC" />
          <stop offset="50%" stopColor="#CBD5E1" />
          <stop offset="100%" stopColor="#94A3B8" />
        </linearGradient>
        <linearGradient id={`mythic-core-${uid}`} x1="7" y1="6" x2="21" y2="23" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C084FC" />
          <stop offset="55%" stopColor="#7E22CE" />
          <stop offset="100%" stopColor="#4C1D95" />
        </linearGradient>
      </defs>
      <path
        d="M8.5 5L10.8 2.2L14 4L17.2 2.2L19.5 5L24.2 6.6L22.9 14.3C22.2 19.8 18.8 23.9 14 26C9.2 23.9 5.8 19.8 5.1 14.3L3.8 6.6L8.5 5Z"
        fill={`url(#mythic-rim-${uid})`}
        stroke="#475569"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M14 6L21.1 8.5L20.1 14.1C19.6 18.3 17.1 21.4 14 23C10.9 21.4 8.4 18.3 7.9 14.1L6.9 8.5L14 6Z"
        fill={`url(#mythic-core-${uid})`}
        stroke="#F1F5F9"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <path
        d="M14 9.2L15.6 12.6L19 14.2L15.6 15.8L14 19.2L12.4 15.8L9 14.2L12.4 12.6L14 9.2Z"
        fill="#F8FAFC"
        stroke="#DDD6FE"
        strokeWidth="0.7"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export const StudentRankBadge: React.FC<StudentRankBadgeProps> = ({
  level,
  size = 'md',
  showTooltip = true,
  className = '',
}) => {
  const meta = getStudentRankMeta(level);

  const sizeStyles =
    size === 'xs'
      ? {
          wrap: 'gap-1 pl-1 pr-2 py-0.5 text-[10px]',
          icon: 'w-4 h-4 shrink-0',
        }
      : size === 'sm'
      ? {
          wrap: 'gap-1.5 pl-1.5 pr-2.5 py-0.5 text-[10px]',
          icon: 'w-4 h-4 sm:w-[18px] sm:h-[18px] shrink-0',
        }
      : {
          wrap: 'gap-1.5 pl-1.5 pr-2.5 py-1 text-[11px]',
          icon: 'w-5 h-5 shrink-0',
        };

  return (
    <span
      title={showTooltip ? meta.tooltipText : undefined}
      aria-label={`Rank ${meta.rankName} (${meta.colorSummary})`}
      className={`inline-flex items-center rounded-full border font-extrabold tracking-wide shadow-2xs select-none whitespace-nowrap ${meta.pillClass} ${sizeStyles.wrap} ${className}`}
    >
      <CrestIcon rankKey={meta.key} sizeClass={sizeStyles.icon} />
      <span>{meta.uppercaseLabel}</span>
    </span>
  );
};
