import React, { useState } from 'react';
import { Shirt } from 'lucide-react';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  toneClass?: string;
  fallbackLabel?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  toneClass = '',
  fallbackLabel,
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className="w-full h-full bg-[#EFEAE1] flex flex-col items-center justify-center p-4 text-center"
        role="img"
        aria-label={alt}
      >
        <Shirt className="w-8 h-8 text-[#8C7355] mb-2 stroke-[1.3]" />
        <span className="text-xs text-[#5F5B56] line-clamp-2">{fallbackLabel || alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} ${toneClass}`}
      loading="lazy"
    />
  );
};
