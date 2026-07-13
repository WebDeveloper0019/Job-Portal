import { SimpleLoader } from "@/components/ui/kitchen";

export default function GlobalLoading() {
  return (
    <main className="kj-section min-h-[70vh]">
      <div className="kj-container">
        <SimpleLoader label="Loading KitchenJobs..." fullHeight />
      </div>
    </main>
  );
}
