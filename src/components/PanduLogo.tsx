import React from 'react';

interface PanduLogoProps {
  className?: string;
}

export const PanduLogo: React.FC<PanduLogoProps> = ({ className = 'w-8 h-8' }) => {
  return (
    <svg
      viewBox="0 0 100 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Logo PANDU TKA Pacitan"
    >
      {/* Bentuk Utama Huruf P Toska Terang */}
      <path
        d="M12 8H88V58C88 80 70 92 44 92H36V112H12V8ZM36 32V56H52C60 56 64 51 64 44C64 37 60 32 52 32H36Z"
        fill="#6EC5CE"
      />
      {/* Aksen Lipatan Bawah Toska Gelap */}
      <path
        d="M44 98C66 98 83 87 88 68V74C88 97 68 112 42 112H38C41 108 43 103 44 98Z"
        fill="#1E8FA3"
      />
    </svg>
  );
};