'use client';

import Link from 'next/link';
import { Badge } from '~/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '~/components/ui/select';
import type { Cv } from '~/db/schema';
import { cvStatusEnum, type CvStatus } from '~/schema';
import { buttonVariants } from '../ui/button';

export const STATUS_OPTIONS: CvStatus[] = cvStatusEnum.options.filter(
  (status) => status !== 'generated' && status !== 'draft'
);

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
  cv: Pick<Cv, 'id' | 'jobTitle' | 'company' | 'status'> & { jobLink?: string | null };
  showStatusSelect?: boolean;
  onStatusChange?: (id: string, status: CvStatus) => void;
};

export const CvCard = ({ cv, showStatusSelect = false, onStatusChange }: CvCardProps) => {
  const isDraft = cv.status === 'draft';

  const handleStatusChange = (status: string | null) => {
    if (status === null) return;

    onStatusChange?.(cv.id, status as CvStatus);
  };

  return (
    <Card data-testid={`recent-cv-${cv.id}`} className="grid grid-cols-2 justify-between">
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

        <CardDescription>
          {cv.company}{' '}
          {cv.jobLink && (
            <>
              <Link href={cv.jobLink} target="_blank" className={buttonVariants({ variant: 'link', size: 'sm' })}>
                Link
              </Link>
            </>
          )}
        </CardDescription>
      </CardHeader>

      <CardContent className="flex items-center justify-end gap-3">
        {showStatusSelect ? (
          <Select value={cv.status} onValueChange={handleStatusChange} disabled={isDraft}>
            <SelectTrigger size="sm" aria-label={`Ubah status ${cv.jobTitle}`} className="w-36">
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

        {isDraft ? (
          <Link href={`/dashboard/cv/${cv.id}`} className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
            Generate
          </Link>
        ) : (
          <Link href={`/api/cv/${cv.id}/pdf`} className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
            Download PDF
          </Link>
        )}
      </CardContent>
    </Card>
  );
};
