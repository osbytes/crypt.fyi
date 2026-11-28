import { useCallback, type ReactNode } from 'react';
import { Card } from '@/components/ui/card';

/** Shared shell for every "here is what happened, here is what to do" recipient state. */
export function StatusCard({
  title,
  description,
  children,
  focusTitle = true,
}: {
  title: string;
  description?: ReactNode;
  children?: ReactNode;
  /**
   * Move focus to the title when the card appears, so keyboard and screen
   * reader users land on the new state instead of the page body. Turn off when
   * the card's content focuses a field itself.
   */
  focusTitle?: boolean;
}) {
  const titleRef = useCallback(
    (node: HTMLHeadingElement | null) => {
      if (focusTitle) node?.focus();
    },
    [focusTitle],
  );

  return (
    <div className="mx-auto w-full max-w-xl pt-4 sm:pt-12">
      <Card className="flex flex-col items-start gap-4 p-6 sm:p-8">
        <div className="space-y-2">
          <h1
            ref={titleRef}
            tabIndex={-1}
            className="font-display text-2xl font-semibold tracking-tight outline-none sm:text-3xl"
          >
            {title}
          </h1>
          {description && <div className="text-muted-foreground">{description}</div>}
        </div>
        {children}
      </Card>
    </div>
  );
}
