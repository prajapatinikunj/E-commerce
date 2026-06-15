// components/SkeletonCard.jsx
export default function SkeletonCard() {
  return (
    <div className="glass-card flex flex-col p-4 animate-pulse">
      <div className="bg-white/10 rounded-xl h-48 w-full mb-4 skeleton" />
      <div className="bg-white/10 rounded h-6 w-3/4 mb-2 skeleton" />
      <div className="bg-white/10 rounded h-4 w-1/2 mb-4 skeleton" />
      <div className="flex justify-between items-center mt-auto">
        <div className="bg-white/10 rounded h-8 w-1/3 skeleton" />
        <div className="bg-white/10 rounded-full h-10 w-10 skeleton" />
      </div>
    </div>
  );
}
