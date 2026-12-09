import { createMemoizedComponent } from '@/lib/optimizeComponent';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

const PageTitle = ({ title, subtitle, actions, showBack = true, className = '' }) => {
  const router = useRouter();

  return (
    <div className={`mb-4 ${className}`}>
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-[14px] font-bold text-[#3482AE]">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-gray-600">{subtitle}</p>}
        </div>
        <div className="flex items-center space-x-3">
          {actions}
          {/* Shape, icon and hover of the TMS Back button. */}
          {showBack && (
            <button
              onClick={() => router.back()}
              className="flex items-center gap-1 rounded px-3 py-1.5 text-white bg-[#3482AE] hover:bg-[#2a6d8f]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              BACK
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default createMemoizedComponent(PageTitle);
