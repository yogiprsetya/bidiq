import { Button } from '~/components/ui/button';

type PaginationControlsProps = {
  page: number;
  hasNext: boolean;
  onPageChange: (page: number) => void;
  /** Accessible name for the landmark. Keep it specific to the list. */
  label: string;
  /** Locks both buttons while the next page is in flight. */
  busy?: boolean;
};

export const PaginationControls = ({
  page,
  hasNext,
  onPageChange,
  label,
  busy = false,
}: PaginationControlsProps) => {
  return (
    <nav aria-label={label} className="mt-6 flex items-center justify-between gap-4">
      {/* `size="default"` is 40px, below the 44px touch target, so both buttons
          pin a min-height instead. */}
      <Button
        variant="outline"
        className="min-h-11"
        disabled={page === 1 || busy}
        onClick={() => onPageChange(page - 1)}
      >
        Sebelumnya
      </Button>

      <p aria-live="polite" className="text-muted-foreground text-sm">
        Halaman {page}
      </p>

      <Button
        variant="outline"
        className="min-h-11"
        disabled={!hasNext || busy}
        onClick={() => onPageChange(page + 1)}
      >
        Berikutnya
      </Button>
    </nav>
  );
};
