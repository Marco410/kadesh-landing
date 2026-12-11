'use client';

import { useState } from 'react';
import Image from 'next/image';
import { HugeiconsIcon } from '@hugeicons/react';
import { FavouriteIcon } from '@hugeicons/core-free-icons';

/**
 * Foto de un caso de «Ya volvieron a casa». Las fotos son URLs firmadas que caducan a la hora: si
 * la página llega de una caché vieja o la foto no existe, se pinta el mismo marco con un corazón en
 * lugar del ícono roto y el texto alternativo encima.
 */
export default function ReunionCover({ src, alt, sizes }: { src: string | null; alt: string; sizes: string }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className="flex h-full w-full items-center justify-center bg-gradient-to-br from-emerald-50 to-kadesh-50 text-emerald-600/70 dark:from-emerald-500/10 dark:to-kadesh-500/10 dark:text-emerald-300/60"
        aria-hidden="true"
      >
        <HugeiconsIcon icon={FavouriteIcon} size={44} strokeWidth={1.4} />
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      className="object-cover transition-transform duration-500 group-hover:scale-105"
      sizes={sizes}
      onError={() => setFailed(true)}
    />
  );
}
