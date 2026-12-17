import * as React from 'react';
import { cn } from '@/lib/utils';
import { AlertCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react';

export interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'destructive' | 'success' | 'warning';
}

const Alert = React.forwardRef<HTMLDivElement, AlertProps>(
  ({ className, variant = 'default', children, ...props }, ref) => {
    const variants: Record<string, { container: string; icon: React.ReactNode }> = {
      default: {
        container: 'bg-blue-50 text-blue-900 border-blue-200',
        icon: <Info className="h-5 w-5 text-blue-600 mr-3 flex-shrink-0" />,
      },
      destructive: {
        container: 'bg-red-50 text-red-900 border-red-200',
        icon: <AlertCircle className="h-5 w-5 text-red-600 mr-3 flex-shrink-0" />,
      },
      success: {
        container: 'bg-green-50 text-green-900 border-green-200',
        icon: <CheckCircle2 className="h-5 w-5 text-green-600 mr-3 flex-shrink-0" />,
      },
      warning: {
        container: 'bg-yellow-50 text-yellow-900 border-yellow-200',
        icon: <AlertTriangle className="h-5 w-5 text-yellow-600 mr-3 flex-shrink-0" />,
      },
    };

    const current = variants[variant] || variants.default;

    return (
      <div
        ref={ref}
        role="alert"
        className={cn('flex items-start rounded-lg border p-4 text-sm', current.container, className)}
        {...props}
      >
        {current.icon}
        <div className="flex-1">{children}</div>
      </div>
    );
  }
);
Alert.displayName = 'Alert';

const AlertTitle = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className, ...props }, ref) => (
    <h5 ref={ref} className={cn('mb-1 font-semibold leading-none tracking-tight', className)} {...props} />
  )
);
AlertTitle.displayName = 'AlertTitle';

const AlertDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('text-sm [&_p]:leading-relaxed', className)} {...props} />
  )
);
AlertDescription.displayName = 'AlertDescription';

export { Alert, AlertTitle, AlertDescription };
