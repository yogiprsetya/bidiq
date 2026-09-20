'use client';

import { HelpCircle, Printer } from 'lucide-react';
import { Button } from '~/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '~/components/ui/tooltip';
import { ButtonGroup } from '../ui/button-group';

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
    <ButtonGroup className={className}>
      <Button type="button" variant="outline" className="max-md:w-full" onClick={handlePrint}>
        <Printer aria-hidden="true" />
        Download
      </Button>

      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="outline"
              size="icon"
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
    </ButtonGroup>
  );
};
