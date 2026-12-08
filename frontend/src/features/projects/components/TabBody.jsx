import { clsx } from "clsx";

// The scrolling body of a project tab, lined up with the workspace header.
export default function TabBody({ children, className }) {
  return (
    <div className="h-full overflow-y-auto">
      <div className={clsx("mx-auto w-full max-w-[1320px] px-[16px] pb-[64px] pt-[24px] sm:px-[24px] lg:px-[40px]", className)}>
        {children}
      </div>
    </div>
  );
}
