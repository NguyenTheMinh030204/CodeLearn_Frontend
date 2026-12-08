import { Check, Circle } from 'lucide-react';
import { cn } from '@/shared/utils/cn';
import { getPasswordRuleChecks } from '@/shared/utils/validation';

export interface PasswordRulesChecklistProps {
  password: string;
  className?: string;
}

export function PasswordRulesChecklist({ password, className }: PasswordRulesChecklistProps) {
  const rules = getPasswordRuleChecks(password);

  return (
    <ul
      aria-label="Quy tắc mật khẩu"
      className={cn(
        'mt-1.5 grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1 text-[12px]',
        className
      )}
    >
      {rules.map((rule) => (
        <li
          key={rule.id}
          className={cn(
            'flex items-center gap-1.5 transition-colors',
            rule.passed
              ? 'text-[#16A34A] dark:text-[#4ADE80] font-medium'
              : 'text-[#64748B] dark:text-[#94A3B8]'
          )}
        >
          {rule.passed ? (
            <Check className="h-3.5 w-3.5 shrink-0 text-[#16A34A] dark:text-[#4ADE80]" />
          ) : (
            <Circle className="h-3 w-3 shrink-0 text-[#94A3B8] dark:text-[#64748B]" />
          )}
          <span>{rule.label}</span>
        </li>
      ))}
    </ul>
  );
}
