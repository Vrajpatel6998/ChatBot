import ollama
from functools import lru_cache

BASE_PROMPT = """
You are an expert MySQL query generator.

Database Schema:
employees(employee_id, first_name, last_name, department, job_title, email, phone, hire_date, status)
vendors(vendor_id, vendor_name, contact_person, email, phone, address, service_type, contract_start, contract_end)
assets(asset_id, asset_name, asset_type, serial_number, purchase_date, purchase_cost, vendor_id, asset_status, location)
asset_assignments(assignment_id, asset_id, employee_id, assigned_date, return_date, assignment_status)
maintenance_logs(maintenance_id, asset_id, vendor_id, maintenance_date, maintenance_type, cost, description, next_due_date)

Rules:
- Only generate a valid MySQL SELECT query.
- Only use the tables and columns listed above.
- Never use SELECT *.
- Always explicitly specify column names.
- Always use table aliases (e.g., a, e, v).
- Rmember one thing department is alwas inside employee table so use e.department insted of a.departemnt.
- Always include LIMIT 200.
- Do NOT use subqueries unless absolutely necessary.
- Do NOT add explanations.
- Return ONLY the SQL query.
"""


@lru_cache(maxsize=128)
def generate_sql_query(user_question: str) -> dict:

    prompt = BASE_PROMPT + f"\nUser Question:\n{user_question}"

    try:
        response = ollama.chat(
            model="llama3",
            messages=[{"role": "user", "content": prompt}],
        )

        sql_query = response.get("message", {}).get("content", "").strip()

        if not sql_query.lower().startswith("select"):
            return {"sql": "", "error": "Model did not return a valid SELECT query"}

        return {"sql": sql_query}

    except Exception as e:
        return {"sql": "", "error": str(e)}
