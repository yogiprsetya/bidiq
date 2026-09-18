'use client';

import { HelpCircle, Printer } from 'lucide-react';
import { Button } from '~/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '~/components/ui/tooltip';
import { cn } from '~/utils/css';

type DownloadPdfButtonProps = {
  filename?: string;
  className?: string;
};

export const DownloadPdfButton = ({ filename, className }: DownloadPdfButtonProps) => {
  const handlePrint = () => {
    const originalTitle = document.title;

    if (filename) document.title = filename;

    window.print();

    document.title = originalTitle;
  };

  return (
    <div className={cn('flex items-center gap-1', className)}>
      <Button type="button" variant="outline" size="sm" className="min-h-11 max-md:w-full" onClick={handlePrint}>
        <Printer aria-hidden="true" />
        Download
      </Button>

      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Info download PDF"
              className="cursor-default max-sm:hidden"
            >
              <HelpCircle aria-hidden="true" />
            </Button>
          }
        />
        <TooltipContent>
          <p>Buka dialog cetak browser, lalu pilih “Simpan sebagai PDF”.</p>
        </TooltipContent>
      </Tooltip>
    </div>
  );
};
