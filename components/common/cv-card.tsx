'use client';

import Link from 'next/link';
import { Badge } from '~/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '~/components/ui/select';
import type { Cv } from '~/db/schema';
import { cvStatusEnum, type CvStatus } from '~/schema';

export const STATUS_OPTIONS: CvStatus[] = cvStatusEnum.options.filter((status) => status !== 'generated');

export const STATUS_BADGE_VARIANT: Record<CvStatus, 'secondary' | 'info' | 'default' | 'destructive' | 'outline'> =
  {
    draft: 'secondary',
    generated: 'secondary',
    applied: 'info',
    interview: 'default',
    reject: 'destructive',
    ghosting: 'outline',
  };

type CvCardProps = {
  cv: Pick<Cv, 'id' | 'jobTitle' | 'company' | 'status'>;
  showStatusSelect?: boolean;
  onStatusChange?: (id: string, status: CvStatus) => void;
};

export const CvCard = ({ cv, showStatusSelect = false, onStatusChange }: CvCardProps) => {
  const handleStatusChange = (status: string | null) => {
    if (status === null) return;

    onStatusChange?.(cv.id, status as CvStatus);
  };

  return (
    <Card data-testid={`recent-cv-${cv.id}`}>
      <CardHeader>
        <CardTitle className="flex items-center gap-3">
          {cv.jobTitle}

          <Badge
            className="capitalize"
            variant={STATUS_BADGE_VARIANT[cv.status as CvStatus] ?? 'secondary'}
            data-testid={`cv-status-badge-${cv.id}`}
          >
            {cv.status}
          </Badge>
        </CardTitle>

        <CardDescription>{cv.company}</CardDescription>
      </CardHeader>

      <CardContent className="flex items-center justify-between">
        <p className="text-muted-foreground text-xs">Download gratis, tidak memotong credit.</p>

        <div className="flex items-center gap-3">
          {showStatusSelect ? (
            <Select value={cv.status} onValueChange={handleStatusChange}>
              <SelectTrigger aria-label={`Ubah status ${cv.jobTitle}`} className="w-36">
                <SelectValue className="capitalize" />
              </SelectTrigger>

              <SelectContent>
                {STATUS_OPTIONS.map((status) => (
                  <SelectItem key={status} value={status} className="capitalize">
                    {status}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : null}

          <Link
            href={`/api/cv/${cv.id}/pdf`}
            className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-10 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-normal"
          >
            Download PDF
          </Link>
        </div>
      </CardContent>
    </Card>
  );
};
