import axios from "axios";

const API_BASE_URL = "http://127.0.0.1:8000";

export const askAI = async (question: string) => {
  try {
    const response = await axios.post(
      `${API_BASE_URL}/ask`,
      { question }
    );

    return response.data;
  } catch (error: any) {
    if (error.response) {
      // Backend returned 400 or 500
      return error.response.data;
    }

    return {
      success: false,
      error: "Cannot connect to backend server",
    };
  }
};

export const exportExcel = async (queryId: string) => {
  const response = await fetch("http://localhost:8000/export/excel", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query_id: queryId }),
  });

  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "report.xlsx";
  a.click();
};

export const exportPDF = async (queryId: string) => {
  const response = await fetch("http://localhost:8000/export/pdf", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query_id: queryId }),
  });

  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "report.pdf";
  a.click();
};
