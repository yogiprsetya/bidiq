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
            <Button variant="ghost" size="icon-sm" aria-readonly className="cursor-default">
              <HelpCircle />
            </Button>
          }
        />
        <TooltipContent>
          <p>Opens your browser&apos;s print dialog - choose “Save as PDF”.</p>
        </TooltipContent>
      </Tooltip>
    </div>
  );
};
