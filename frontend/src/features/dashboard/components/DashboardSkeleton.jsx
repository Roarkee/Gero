// Placeholder shapes while the dashboard loads, laid out like the real page.
const block = "rounded-[20px] bg-white/[0.04]";

export default function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading your dashboard" className="motion-safe:animate-pulse">
      <div className="flex flex-col gap-[20px] md:flex-row md:items-end md:justify-between">
        <div className="space-y-[12px]">
          <div className="h-[12px] w-[140px] rounded-full bg-white/[0.06]" />
          <div className="h-[36px] w-[300px] max-w-full rounded-[10px] bg-white/[0.06]" />
          <div className="h-[14px] w-[360px] max-w-full rounded-full bg-white/[0.04]" />
        </div>
        <div className="flex gap-[8px]">
          {[40, 120, 120, 130].map((width, i) => (
            <div key={i} className="h-[40px] rounded-full bg-white/[0.05]" style={{ width }} />
          ))}
        </div>
      </div>
      <div className="mt-[32px] grid gap-[16px] xl:grid-cols-12 xl:gap-[20px]">
        <div className={`h-[320px] xl:col-span-7 ${block}`} />
        <div className={`h-[320px] xl:col-span-5 ${block}`} />
      </div>
      <div className="mt-[16px] grid grid-cols-3 gap-[10px] sm:gap-[16px] xl:mt-[20px] xl:grid-cols-4 xl:gap-[20px]">
        <div className={`col-span-3 h-[150px] xl:col-span-1 ${block}`} />
        <div className={`h-[150px] ${block}`} />
        <div className={`h-[150px] ${block}`} />
        <div className={`h-[150px] ${block}`} />
      </div>
      <div className="mt-[16px] grid gap-[16px] xl:mt-[20px] xl:grid-cols-12 xl:gap-[20px]">
        <div className={`h-[420px] xl:col-span-7 ${block}`} />
        <div className={`h-[420px] xl:col-span-5 ${block}`} />
      </div>
    </div>
  );
}
