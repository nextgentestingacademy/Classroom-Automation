import { Loader2 } from 'lucide-react';

export default function Loading() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="flex flex-col items-center space-y-4">
        <Loader2 className="w-8 h-8 animate-spin text-primary-900" />
        <p className="text-sm font-medium text-gray-500">Loading NGTA Platform...</p>
      </div>
    </div>
  );
}
