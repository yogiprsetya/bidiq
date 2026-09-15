'use client';

import { Printer } from 'lucide-react';
import { Button } from '~/components/ui/button';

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
    <Button type="button" variant="outline" size="sm" className="min-h-11" onClick={handlePrint}>
      <Printer aria-hidden="true" />
      Download PDF
    </Button>
  );
};
