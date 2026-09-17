'use client';

import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { Badge } from '~/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '~/components/ui/select';
import type { Cv } from '~/db/schema';
import { cvStatusEnum, type CvStatus } from '~/schema';
import { buttonVariants } from '../ui/button';

export const STATUS_OPTIONS: CvStatus[] = cvStatusEnum.options.filter(
  (status) => status !== 'generated' && status !== 'draft'
);

export const STATUS_BADGE_VARIANT: Record<
  CvStatus,
  'secondary' | 'info' | 'default' | 'destructive' | 'outline' | 'accent' | 'ghost'
> = {
  // Ramp ordered by what the user has to do about it. "draft" and "generated"
  // used to share one badge, so the list could not show which CV still needs a
  // generate. Purple is DESIGN.md's badge accent, spent here on the one
  // good-news state; "ghosting" drops all chrome because it is a closed state
  // that asks nothing of the user.
  draft: 'outline',
  generated: 'secondary',
  applied: 'info',
  interview: 'accent',
  reject: 'destructive',
  ghosting: 'ghost',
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
    <Card
      data-testid={`recent-cv-${cv.id}`}
      className="hover:border-highlight hover:shadow-floating flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
    >
      <CardHeader className="flex-1">
        <CardTitle className="flex flex-wrap items-center gap-2">
          {cv.jobTitle}

          <Badge
            className="capitalize"
            variant={STATUS_BADGE_VARIANT[cv.status as CvStatus] ?? 'secondary'}
            data-testid={`cv-status-badge-${cv.id}`}
          >
            {cv.status}
          </Badge>
        </CardTitle>

        <CardDescription className="flex items-center gap-1.5">
          <span>{cv.company}</span>

          {cv.jobLink && (
            <Link
              href={cv.jobLink}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Lihat lowongan ${cv.jobTitle}`}
              title={`Lihat lowongan ${cv.jobTitle}`}
              className={buttonVariants({ variant: 'link', size: 'icon-sm', className: 'min-h-11 min-w-11' })}
            >
              <ExternalLink aria-hidden="true" />
            </Link>
          )}
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-wrap items-end gap-2 sm:justify-end">
        {showStatusSelect ? (
          <Select value={cv.status} onValueChange={handleStatusChange} disabled={isDraft}>
            <SelectTrigger size="sm" aria-label={`Ubah status ${cv.jobTitle}`} className="min-h-11 w-36">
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
          <Link href={`/dashboard/cv/${cv.id}`} className={buttonVariants({ size: 'sm', className: 'min-h-11' })}>
            Generate
          </Link>
        ) : (
          <Link
            href={`/dashboard/cv/${cv.id}`}
            className={buttonVariants({ variant: 'secondary', size: 'sm', className: 'min-h-11' })}
          >
            Edit & Download
          </Link>
        )}
      </CardContent>
    </Card>
  );
};
