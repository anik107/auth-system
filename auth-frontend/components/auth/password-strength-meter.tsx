'use client';

import { Check, X } from 'lucide-react';
import { scorePassword } from '@/lib/validations/auth';
import { cn } from '@/lib/utils';

const SEGMENT_COLORS = [
  'bg-muted',
  'bg-destructive',
  'bg-destructive',
  'bg-warning',
  'bg-success',
  'bg-success',
] as const;

/**
 * Live feedback on password quality.
 *
 * Accessibility: strength is conveyed as a `progressbar` with an explicit text
 * label and a per-rule checklist, never by colour alone — the bar is decoration
 * on top of information that is already readable.
 */
export function PasswordStrengthMeter({
  password,
  className,
}: {
  password: string;
  className?: string;
}) {
  const { score, label, rules } = scorePassword(password);
  const filledSegments = Math.max(score, password.length > 0 ? 1 : 0);

  return (
    <div className={cn('grid gap-2.5', className)}>
      <div
        className="flex items-center gap-1.5"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={5}
        aria-valuenow={score}
        aria-valuetext={`Password strength: ${label}`}
      >
        {Array.from({ length: 5 }, (_, index) => (
          <span
            key={index}
            className={cn(
              'h-1.5 flex-1 rounded-full transition-colors duration-300',
              index < filledSegments ? SEGMENT_COLORS[score] : 'bg-muted',
            )}
          />
        ))}
      </div>

      <p className="text-muted-foreground text-xs">
        Strength: <span className="text-foreground font-medium">{label}</span>
      </p>

      <ul className="grid gap-1 sm:grid-cols-2">
        {rules.map((rule) => (
          <li
            key={rule.id}
            className={cn(
              'flex items-center gap-1.5 text-xs transition-colors',
              rule.satisfied ? 'text-success' : 'text-muted-foreground',
            )}
          >
            {rule.satisfied ? (
              <Check className="size-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <X className="size-3.5 shrink-0 opacity-60" aria-hidden="true" />
            )}
            <span>{rule.label}</span>
            <span className="sr-only">{rule.satisfied ? '— met' : '— not met'}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
