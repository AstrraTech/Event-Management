'use client';
import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Icon } from '@/components/Icon';

export function Gallery({ images, name, icon }: { images: string[]; name: string; icon?: string }) {
  const [i, setI] = useState(0);
  if (images.length === 0) {
    return (
      <div className="grid aspect-[16/9] place-items-center rounded-2xl bg-gradient-to-br from-peacock-600 to-peacock-800 text-white/85">
        <div className="text-center">
          <Icon name={icon} size={52} strokeWidth={1.4} className="mx-auto" />
          <p className="mt-3 text-sm text-peacock-100">Photos not added yet</p>
        </div>
      </div>
    );
  }
  const go = (d: number) => setI((n) => (n + d + images.length) % images.length);
  return (
    <div className="space-y-3">
      <div className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-peacock-100">
        <img src={images[i]} alt={`${name} — photo ${i + 1} of ${images.length}`} className="h-full w-full object-cover" />
        {images.length > 1 && (
          <>
            <button type="button" aria-label="Previous photo" onClick={() => go(-1)} className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow hover:bg-white"><ChevronLeft size={20} /></button>
            <button type="button" aria-label="Next photo" onClick={() => go(1)} className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow hover:bg-white"><ChevronRight size={20} /></button>
            <span className="absolute bottom-3 right-3 rounded-full bg-ink/70 px-2.5 py-1 text-xs font-medium text-white">{i + 1} / {images.length}</span>
          </>
        )}
      </div>
      {images.length > 1 && (
        <ul className="flex gap-2 overflow-x-auto pb-1">
          {images.map((src, n) => (
            <li key={src + n}>
              <button type="button" onClick={() => setI(n)} aria-label={`Show photo ${n + 1}`} aria-current={n === i} className={`h-16 w-24 overflow-hidden rounded-lg ring-2 ${n === i ? 'ring-peacock-600' : 'ring-transparent opacity-80 hover:opacity-100'}`}>
                <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
