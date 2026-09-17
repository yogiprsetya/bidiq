'use client';

import { HelpCircle, Printer } from 'lucide-react';
import { Button } from '~/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '~/components/ui/tooltip';

type DownloadPdfButtonProps = {
  filename?: string;
};

export const DownloadPdfButton = ({ filename }: DownloadPdfButtonProps) => {
  const handlePrint = () => {
    const originalTitle = document.title;

    if (filename) document.title = filename;

    window.print();

    document.title = originalTitle;
  };

  return (
    <div className="flex items-center gap-1">
      <Button type="button" variant="outline" size="sm" className="min-h-11" onClick={handlePrint}>
        <Printer aria-hidden="true" />
        Download
      </Button>

      <Tooltip>
        <TooltipTrigger
          render={
            // `aria-label` is required: the icon is `aria-hidden` and there is
            // no text, so the trigger would otherwise be an unnamed button in
            // the tab order. `aria-readonly` is not allowed on `role="button"`
            // and does not block activation either.
            <Button variant="ghost" size="icon-sm" aria-label="Info download PDF" className="cursor-default">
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
