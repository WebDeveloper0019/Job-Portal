import CandidateHeader from "@/components/candidate/CandidateHeader";

export default function CandidateLayout({ children }) {
  return (
    <section className="min-h-screen bg-[#F6FBFF]">
      <CandidateHeader />

      <main className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {children}
      </main>
    </section>
  );
}