from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse
from pydantic import BaseModel
import pandas as pd
import uuid
import time
from io import BytesIO
from datetime import datetime

from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib.units import inch

from query_planner import generate_sql_query
from sql_validator import validate_sql
from database import execute_query_safe
from insight_engine import generate_insight


# ===============================
# App Setup
# ===============================

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Restrict in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# query_id -> { "data": df, "created_at": timestamp }
query_store = {}

CACHE_EXPIRY_SECONDS = 300  # 5 minutes

class QueryRequest(BaseModel):
    question: str


# ===============================
# ASK ENDPOINT
# ===============================


def cleanup_expired_queries():
    current_time = time.time()
    expired_keys = []

    for query_id, value in query_store.items():
        if current_time - value["created_at"] > CACHE_EXPIRY_SECONDS:
            expired_keys.append(query_id)

    for key in expired_keys:
        del query_store[key]



@app.post("/ask")
def ask_question(request: QueryRequest):

    # 1️⃣ Generate SQL
    plan = generate_sql_query(request.question)
    sql_query = plan.get("sql")

    if not sql_query:
        raise HTTPException(status_code=400, detail="Failed to generate SQL query.")

    if not validate_sql(sql_query):
        raise HTTPException(status_code=400, detail="Invalid SQL query generated.")

    # 2️⃣ Execute Query Safely
    df, error = execute_query_safe(sql_query)

    if error:
        raise HTTPException(status_code=400, detail=error)

    if df is None or df.empty:
        raise HTTPException(status_code=404, detail="No data found.")

    # 3️⃣ Store Result
    query_id = str(uuid.uuid4())
    query_store[query_id] = {
        "data": df,
        "created_at": time.time()
    }

    
    # 4️⃣ Generate Insight
    insight = generate_insight(df)

    preview_df = df.head(50)

    return {
        "success": True,
        "message": insight,
        "data": preview_df.to_dict(orient="records"),
        "columns": preview_df.columns.tolist(),
        "row_count": len(df),   # keep total rows
        "query_id": query_id,
        "allow_download": len(df) > 0
    }




# ===============================
# EXPORT EXCEL
# ===============================

@app.post("/export/excel")
async def export_excel(query: dict):
    query_id = query.get("query_id")

    if not query_id or query_id not in query_store:
        raise HTTPException(status_code=404, detail="Query not found")

    df_data = query_store[query_id]["data"]

    output = BytesIO()
    df_data.to_excel(output, index=False)
    output.seek(0)

    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=report.xlsx"}
    )


# ===============================
# EXPORT PDF
# ===============================

@app.post("/export/pdf")
async def export_pdf(query: dict):
    query_id = query.get("query_id")

    if not query_id or query_id not in query_store:
        raise HTTPException(status_code=404, detail="Query not found")

    df_data = query_store[query_id]["data"]

    output = BytesIO()
    doc = SimpleDocTemplate(output)
    elements = []
    styles = getSampleStyleSheet()

    # Logo (optional)
    try:
        logo = Image("logo.png", width=2 * inch, height=1 * inch)
        elements.append(logo)
        elements.append(Spacer(1, 0.3 * inch))
    except:
        pass

    elements.append(Paragraph("<b>Enterprise AI Analytics Report</b>", styles["Title"]))
    elements.append(Spacer(1, 0.3 * inch))

    now = datetime.now().strftime("%d %B %Y, %H:%M")
    elements.append(Paragraph(f"Generated on: {now}", styles["Normal"]))
    elements.append(Spacer(1, 0.3 * inch))

    elements.append(Paragraph("<b>Report Summary</b>", styles["Heading2"]))
    elements.append(Spacer(1, 0.2 * inch))
    elements.append(Paragraph(f"Total Records: {len(df_data)}", styles["Normal"]))
    elements.append(Paragraph(f"Total Columns: {len(df_data.columns)}", styles["Normal"]))
    elements.append(Spacer(1, 0.4 * inch))

    table_data = [df_data.columns.tolist()] + df_data.values.tolist()
    table = Table(table_data, repeatRows=1)

    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#1f2937")),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
    ]))

    elements.append(table)

    doc.build(elements)
    output.seek(0)

    return StreamingResponse(
        output,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=Enterprise_Report.pdf"}
    )


# ===============================
# ERROR HANDLERS
# ===============================

@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    return JSONResponse(
        status_code=exc.status_code,
        content={"success": False, "error": exc.detail}
    )


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={"success": False, "error": "Internal server error"}
    )
