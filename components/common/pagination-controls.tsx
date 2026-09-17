import type { MouseEvent } from 'react';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from '~/components/ui/pagination';

type PaginationControlsProps = {
  page: number;
  hasNext: boolean;
  onPageChange: (page: number) => void;
  /** Accessible name for the landmark. Keep it specific to the list. */
  label: string;
  /** Locks both controls while the next page is in flight. */
  busy?: boolean;
};

// `size="default"` is 40px, below the 44px touch target, so both controls pin a
// min-height instead. `aria-disabled` needs its own dimming because
// `buttonVariants` only styles the native `disabled` attribute.
const controlClassName = 'min-h-11 aria-disabled:opacity-50 aria-disabled:cursor-not-allowed';

export const PaginationControls = ({
  page,
  hasNext,
  onPageChange,
  label,
  busy = false,
}: PaginationControlsProps) => {
  const canGoPrevious = page > 1 && !busy;
  const canGoNext = hasNext && !busy;

  // `PaginationPrevious`/`PaginationNext` render `<a role="button">`, so a
  // `disabled` prop lands on the anchor and is ignored. Lock a control by
  // swallowing its click instead, and publish the state as `aria-disabled`.
  const createNavigateHandler = (target: number, enabled: boolean) => {
    return (event: MouseEvent<HTMLAnchorElement>) => {
      if (!enabled) {
        event.preventDefault();

        return;
      }

      onPageChange(target);
    };
  };

  return (
    <Pagination aria-label={label} className="mt-6">
      <PaginationContent className="w-full justify-between gap-4">
        <PaginationItem>
          <PaginationPrevious
            text="Sebelumnya"
            aria-label="Halaman sebelumnya"
            aria-disabled={!canGoPrevious}
            tabIndex={canGoPrevious ? 0 : -1}
            className={controlClassName}
            onClick={createNavigateHandler(page - 1, canGoPrevious)}
          />
        </PaginationItem>

        <PaginationItem>
          <p aria-live="polite" className="text-muted-foreground text-sm">
            Halaman {page}
          </p>
        </PaginationItem>

        <PaginationItem>
          <PaginationNext
            text="Berikutnya"
            aria-label="Halaman berikutnya"
            aria-disabled={!canGoNext}
            tabIndex={canGoNext ? 0 : -1}
            className={controlClassName}
            onClick={createNavigateHandler(page + 1, canGoNext)}
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
};
