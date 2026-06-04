import CandidateSidebar from "@/components/candidate/CandidateSidebar";
import CandidateHeader from "@/components/candidate/CandidateHeader";

export default function CandidateLayout({ children }) {
  return (
    <section className="min-h-screen bg-[#FFF8F1]">
      <div className="flex min-h-screen">
        <CandidateSidebar />

        <div className="flex min-h-screen flex-1 flex-col">
          <CandidateHeader />

          <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
            {children}
          </main>
        </div>
      </div>
    </section>
  );
}