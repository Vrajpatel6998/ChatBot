import ChatWidget from "../components/ChatWidget";

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-24">
      <h1 className="text-6xl font-bold tracking-tighter mb-8 bg-gradient-to-r from-blue-400 to-indigo-600 bg-clip-text text-transparent">
        Enterprise AI Platform
      </h1>
      <p className="text-slate-400 text-lg mb-12 max-w-2xl text-center">
        Unlock insights from your asset data with our advanced AI-driven analytics engine.
      </p>

      <ChatWidget />
    </main>
  );
}
