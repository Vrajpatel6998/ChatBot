"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { askAI, exportExcel, exportPDF } from "../services/api";

interface Message {
  role: "user" | "assistant";
  content: string;
  allowDownload?: boolean;
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const [latestData, setLatestData] = useState<any[]>([]);
  const [latestColumns, setLatestColumns] = useState<string[]>([]);
  const [showTable, setShowTable] = useState(false);

  const [exportOpen, setExportOpen] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);

  const [queryId, setQueryId] = useState<string | null>(null);


  const messagesEndRef = useRef<HTMLDivElement | null>(null);








  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  };


  useEffect(() => {
    scrollToBottom();
  }, [messages]);


  // ===============================
  // VIEW TABLE
  // ===============================
  const viewTable = () => {
    if (!latestData.length) return;
    setShowTable(true);
  };

  // ===============================
  // CSV DOWNLOAD (Frontend)
  // ===============================
  const downloadCSV = () => {
    if (!latestData.length) return;

    const headers = latestColumns.join(",");
    const rows = latestData.map((row) =>
      latestColumns.map((col) => row[col]).join(",")
    );

    const csvContent = [headers, ...rows].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = "report.csv";
    a.click();

    window.URL.revokeObjectURL(url);
  };

  // ===============================
  // PROFESSIONAL EXPORT HANDLER
  // ===============================
  const handleExport = async (type: "excel" | "pdf" | "csv") => {
    if (!latestData.length) return;

    try {
      setExportLoading(true);

      if (type === "excel") {
        await exportExcel(queryId!);
      }

      if (type === "pdf") {
        await exportPDF(queryId!);
      }

      if (type === "csv") {
        downloadCSV();
      }
    } catch (error) {
      console.error("Export failed", error);
      alert("Export failed. Please try again.");
    } finally {
      setExportLoading(false);
      setExportOpen(false);
    }
  };

  // ===============================
  // SEND MESSAGE
  // ===============================
  const sendMessage = async () => {
    if (!input.trim()) return;

    const userMessage: Message = {
      role: "user",
      content: input,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    const response = await askAI(input);

    if (!response.success)  {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: response.error || "Something went wrong" },
      ]);
    } else {
      setLatestData(response.data || []);
      setLatestColumns(response.columns || []);

      setQueryId(response.query_id);

      // Add empty assistant message first
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "",
          allowDownload: false,
        },
      ]);

      // Start typing animation
      await typeMessage(response.message);

      // After typing completes, enable download if needed
      setMessages((prev) => {
        const updated = [...prev];
        updated[updated.length - 1].allowDownload =
          response.allow_download;
        return updated;
      });

    }

    setLoading(false);
  };

  const typeMessage = async (text: string) => {
    let currentText = "";

    for (let i = 0; i < text.length; i++) {
      currentText += text[i];

      setMessages((prev) => {
        const updated = [...prev];
        updated[updated.length - 1].content = currentText;
        return updated;
      });

      await new Promise((resolve) => setTimeout(resolve, 15)); // speed control
    }
  };


  return (
    <>
      {/* Floating Button */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="fixed bottom-10 right-10 bg-blue-600 hover:bg-blue-500 w-16 h-16 rounded-full shadow-2xl text-white text-3xl transition-all duration-300 transform hover:scale-110 flex items-center justify-center hover:shadow-blue-500/50"
        >
          🤖
        </button>
      )}

      {/* Chat Panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 80, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 80, scale: 0.95 }}
            className="fixed bottom-10 right-10 w-[420px] h-[650px] bg-slate-900/90 backdrop-blur-xl border border-slate-700/50 rounded-3xl shadow-2xl flex flex-col text-white overflow-hidden ring-1 ring-white/10"
          >
            {/* Header */}
            <div className="p-5 bg-gradient-to-r from-blue-600 to-indigo-700 flex justify-between items-center">
              <div className="flex items-center gap-3">
                 <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-md animate-pulse">
                   ✨
                 </div>
                 <div>
                    <h3 className="font-bold text-lg tracking-tight">Enterprise AI Copilot</h3>
                    <p className="text-[10px] text-blue-100/70 font-medium">REAL-TIME DATA ENGINE</p>
                 </div>
              </div>
              <button 
                onClick={() => setOpen(false)}
                className="w-10 h-10 hover:bg-black/20 rounded-full transition-colors flex items-center justify-center"
              >
                ✕
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 p-5 overflow-y-auto space-y-4 scroll-smooth">
              {messages.length === 0 && (
                 <div className="h-full flex flex-col items-center justify-center opacity-50 px-10 text-center">
                    <span className="text-4xl mb-4">🚀</span>
                    <p className="text-sm font-medium">Welcome! Ask me any question about your assets.</p>
                 </div>
              )}

              {messages.map((msg, index) => (
                <motion.div
                  initial={{ opacity: 0, x: msg.role === "user" ? 20 : -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  key={index}
                  className={`p-4 rounded-2xl max-w-[85%] text-sm leading-relaxed shadow-lg ${msg.role === "user"
                    ? "bg-blue-600 text-white ml-auto rounded-tr-none"
                    : "bg-slate-800/80 text-slate-100 rounded-tl-none border border-slate-700/50"
                    }`}
                >
                  <div style={{ whiteSpace: "pre-line" }}>
                    {msg.content}
                  </div>

                  {/* PROFESSIONAL EXPORT UI */}
                  {msg.allowDownload && (
                    <div className="mt-4 space-y-2 border-t border-slate-700 pt-4">
                      <button
                        onClick={viewTable}
                        className="bg-white/10 hover:bg-white/20 w-full p-2.5 rounded-xl transition-all font-semibold flex items-center justify-center gap-2"
                      >
                        📊 View Full Dataset
                      </button>

                      {/* Export Dropdown */}
                      <div className="relative">
                        <button
                          onClick={() =>
                            setExportOpen(!exportOpen)
                          }
                          disabled={exportLoading}
                          className="bg-indigo-600 hover:bg-indigo-500 w-full p-2.5 rounded-xl transition-all font-semibold flex items-center justify-center gap-2"
                        >
                          {exportLoading
                            ? "Exporting..."
                            : "💾 Export Options"}
                        </button>

                        <AnimatePresence>
                        {exportOpen && (
                          <motion.div 
                           initial={{ opacity: 0, y: 10 }}
                           animate={{ opacity: 1, y: 0 }}
                           exit={{ opacity: 0, y: 10 }}
                           className="absolute w-full mt-2 bg-slate-800 border border-slate-700 rounded-xl shadow-2xl overflow-hidden z-20 backdrop-blur-xl"
                          >
                            <div
                              onClick={() => handleExport("excel")}
                              className="p-3 hover:bg-blue-600 transition-colors cursor-pointer flex items-center gap-3"
                            >
                              📁 Microsoft Excel (.xlsx)
                            </div>
                            <div
                              onClick={() => handleExport("pdf")}
                              className="p-3 hover:bg-blue-600 transition-colors cursor-pointer flex items-center gap-3"
                            >
                              📄 PDF Enterprise Report
                            </div>
                            <div
                              onClick={() => handleExport("csv")}
                              className="p-3 hover:bg-blue-600 transition-colors cursor-pointer flex items-center gap-3"
                            >
                              🗂 Standard CSV File
                            </div>
                          </motion.div>
                        )}
                        </AnimatePresence>
                      </div>
                    </div>
                  )}
                </motion.div>
              ))}

              {loading && (
                <div className="flex gap-2 p-4 bg-slate-800/40 rounded-2xl w-fit">
                   <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" />
                   <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce [animation-delay:-.3s]" />
                   <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce [animation-delay:-.5s]" />
                </div>
              )}

              <div ref={messagesEndRef} />



            </div>

            {/* Input Overlay */}
            <div className="p-5 bg-slate-800/80 border-t border-slate-700/50 backdrop-blur-lg">
              <div className="relative group">
                <textarea
                  className="w-full p-4 pr-14 rounded-2xl bg-slate-900 border border-slate-700 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/50 transition-all resize-none text-sm placeholder:text-slate-500 min-h-[56px] max-h-32"
                  rows={2}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      sendMessage();
                    }
                  }}
                  placeholder="Ask about assets, maintenance or vendors..."
                />


                <button
                  onClick={sendMessage}
                  className="absolute right-3 bottom-3 bg-blue-600 hover:bg-blue-500 w-10 h-10 rounded-xl transition-all flex items-center justify-center shadow-lg group-hover:scale-105"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-send-horizontal"><path d="m3 3 3 9-3 9 19-9Z"/><path d="M6 12h16"/></svg>
                </button>
              </div>
              <p className="text-[10px] text-slate-500 mt-3 text-center">Powered by Advanced Enterprise AI Engine</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* TABLE MODAL */}
      <AnimatePresence>
        {showTable && (
          <motion.div
            className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-10"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-900 border border-slate-700 text-white rounded-3xl w-full max-w-6xl max-h-full overflow-hidden shadow-2xl flex flex-col"
            >
              <div className="flex justify-between items-center p-6 border-b border-slate-700 bg-slate-800/50">
                <div className="flex items-center gap-3">
                   <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
                     📊
                   </div>
                   <div>
                    <h2 className="text-xl font-bold tracking-tight">Enterprise Dataset View</h2>
                    <p className="text-xs text-slate-400 font-medium">SHOWING {latestData.length} RECORDS</p>
                   </div>
                </div>
                <button
                  onClick={() =>
                    setShowTable(false)
                  }
                  className="w-10 h-10 hover:bg-red-500/20 text-red-500 rounded-full transition-all flex items-center justify-center border border-red-500/20"
                >
                  ✕
                </button>
              </div>

              <div className="flex-1 overflow-auto p-0">
                <table className="min-w-full border-collapse">
                  <thead className="sticky top-0 z-10">
                    <tr className="bg-slate-800">
                      {latestColumns.map(
                        (col, index) => (
                          <th
                            key={index}
                            className="p-4 bg-slate-800 text-slate-100 text-left text-xs font-bold uppercase tracking-wider border-b border-slate-700"
                          >
                            {col.replace('_', ' ')}
                          </th>
                        )
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {latestData.map(
                      (row, rowIndex) => (
                        <tr 
                          key={rowIndex}
                          className="hover:bg-blue-600/5 transition-colors"
                        >
                          {latestColumns.map(
                            (col, colIndex) => (
                              <td
                                key={colIndex}
                                className="p-4 text-sm text-slate-300 border-b border-slate-800"
                              >
                                {row[col]}
                              </td>
                            )
                          )}
                        </tr>
                      )
                    )}
                  </tbody>
                </table>
              </div>
              
              <div className="p-5 bg-slate-800/30 border-t border-slate-700/50 flex justify-end">
                  <button 
                    onClick={() => setShowTable(false)}
                    className="px-6 py-2 bg-slate-700 hover:bg-slate-600 rounded-xl transition-all font-bold text-sm"
                  >
                    CLOSE VIEW
                  </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
