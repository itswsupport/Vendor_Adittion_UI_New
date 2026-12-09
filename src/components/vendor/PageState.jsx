// Loading spinner / error box shared by the vendor pages.
export function PageLoader() {
  return (
    <div className="flex items-center justify-center py-20">
      <div className="w-10 h-10 border-4 border-[#3482AE] border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

export function PageError({ message, onRetry }) {
  return (
    <div className="bg-white border border-red-200 rounded shadow p-6 text-center">
      <p className="text-red-600 font-semibold">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="mt-4 px-4 py-2 bg-[#3482AE] text-white text-sm rounded hover:bg-[#2a6d8f]">
          TRY AGAIN
        </button>
      )}
    </div>
  );
}
