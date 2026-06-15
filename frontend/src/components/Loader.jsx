export default function Loader() {
  return (
    <div className="flex w-full min-h-[50vh] flex-col items-center justify-center gap-4">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-orange-500/30 border-t-orange-500" />
      <p className="text-sm font-semibold tracking-wide text-orange-500/80 animate-pulse">Loading...</p>
    </div>
  );
}
