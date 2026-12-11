import { Loader2 } from 'lucide-react';

const Spinner = ({ size = 'md', label }) => {
  const sizes = {
    sm: 'h-4 w-4',
    md: 'h-7 w-7',
    lg: 'h-10 w-10',
  };

  return (
    <div className="flex flex-col items-center justify-center gap-2.5 py-6 text-slate-500 dark:text-slate-400">
      <Loader2 className={`animate-spin text-brand-600 dark:text-brand-400 ${sizes[size] || sizes.md}`} />
      {label && <span className="text-sm font-medium">{label}</span>}
    </div>
  );
};

export default Spinner;
