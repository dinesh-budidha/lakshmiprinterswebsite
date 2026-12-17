import { useState } from 'react';
import { Printer, FileText, Layers, Award, Sparkles } from 'lucide-react';

interface PrintSpecimenVisualProps {
  imageUrl?: string;
  title: string;
  category: string;
  subtitle?: string;
  aspect?: '4/3' | '16/9' | '1/1';
  variant?: 'physical' | 'digital' | 'download';
}

export function PrintSpecimenVisual({
  imageUrl,
  title,
  category,
  subtitle,
  aspect = '4/3',
  variant = 'physical',
}: PrintSpecimenVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const aspectClass =
    aspect === '16/9' ? 'aspect-[16/9]' : aspect === '1/1' ? 'aspect-square' : 'aspect-[4/3]';

  if (imageUrl && !imgFailed) {
    return (
      <div className={`${aspectClass} w-full overflow-hidden bg-white border-b border-slate-200 relative p-2`}>
        <img
          src={imageUrl}
          alt={title}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-contain"
        />
      </div>
    );
  }

  // Bespoke print-studio specimen card (CMYK registration marks + clean editorial typography)
  const Icon =
    variant === 'digital' ? Layers : variant === 'download' ? FileText : category.includes('Industrial') ? Printer : category.includes('Corporate') ? Award : Sparkles;

  const accentBg =
    variant === 'digital'
      ? 'bg-[#0B4A99]/[0.04]'
      : variant === 'download'
        ? 'bg-slate-50'
        : 'bg-[#F8F9FB]';

  return (
    <div
      className={`${aspectClass} w-full ${accentBg} border-b border-slate-200 relative p-5 flex flex-col justify-between overflow-hidden select-none`}
    >
      {/* Subtle CMYK corner registration marks */}
      <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
        <span className="truncate max-w-[75%]">{category}</span>
        <div className="flex items-center gap-1" aria-hidden="true">
          <span className="w-2 h-2 bg-[#00AEEF]" />
          <span className="w-2 h-2 bg-[#EC008C]" />
          <span className="w-2 h-2 bg-[#FACC15]" />
          <span className="w-2 h-2 bg-[#18181B]" />
        </div>
      </div>

      {/* Center specimen sheet */}
      <div className="my-auto py-3">
        <div className="bg-white border border-slate-200/90 rounded p-4 shadow-xs">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-medium text-[#0B4A99] truncate">
                {variant === 'digital'
                  ? 'Editable Digital Template'
                  : variant === 'download'
                    ? 'Free Print Resource'
                    : 'Custom Print Specification'}
              </div>
              <div className="mt-1 text-sm font-semibold text-slate-900 line-clamp-2 font-display">
                {title}
              </div>
              {subtitle && <div className="mt-1 text-xs text-slate-500 truncate">{subtitle}</div>}
            </div>
            <div className="w-8 h-8 rounded bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0 text-[#D6231F]">
              <Icon className="w-4 h-4" />
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
        <span>300 DPI · CMYK</span>
        <span>LAKSHMI PRINTERS</span>
      </div>
    </div>
  );
}
