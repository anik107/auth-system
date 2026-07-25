import type { ReactNode } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface AuthCardProps {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  icon?: ReactNode;
  className?: string;
}

/** Shared frame for every auth screen, so they read as one flow. */
export function AuthCard({
  title,
  description,
  children,
  footer,
  icon,
  className,
}: AuthCardProps) {
  return (
    <Card
      className={cn(
        'bg-card/85 w-full border-border/70 shadow-xl backdrop-blur-sm supports-[backdrop-filter]:bg-card/70',
        className,
      )}
    >
      <CardHeader className="gap-3">
        {icon ? (
          <div
            className="bg-primary/10 text-primary flex size-11 items-center justify-center rounded-xl"
            aria-hidden="true"
          >
            {icon}
          </div>
        ) : null}
        <div className="grid gap-1.5">
          <CardTitle className="text-xl">{title}</CardTitle>
          {description ? <CardDescription>{description}</CardDescription> : null}
        </div>
      </CardHeader>

      <CardContent className="grid gap-5">{children}</CardContent>

      {footer ? (
        <div className="text-muted-foreground border-t px-6 pt-5 text-center text-sm">
          {footer}
        </div>
      ) : null}
    </Card>
  );
}
