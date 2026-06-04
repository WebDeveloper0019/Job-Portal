export default function AuthLayout({ children }) {
  return (
    <main className="relative min-h-screen flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#fff7ed] via-white to-[#eef6ff] px-4 py-16">
      <div className="absolute -top-32 left-1/2 h-[420px] w-[420px] -translate-x-1/2 rounded-full bg-orange-200/40 blur-3xl" />
      <div className="absolute bottom-0 right-0 h-[300px] w-[300px] rounded-full bg-blue-100/60 blur-3xl" />

      <div className="relative z-10 w-full flex justify-center">
        {children}
      </div>
    </main>
  );
}