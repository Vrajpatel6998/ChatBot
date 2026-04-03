import os
from mysql.connector import pooling
import pandas as pd
from dotenv import load_dotenv

load_dotenv()

# ---------------- DATABASE CONNECTION ---------------- #
try:
    connection_pool = pooling.MySQLConnectionPool(
        pool_name="asset_pool",
        pool_size=20,
        pool_reset_session=True,      # important
        host=os.getenv("DB_HOST"),
        user=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD"),
        database=os.getenv("DB_NAME"),
    )
except Exception as e:
    connection_pool = None
    print(f"Database connection failed: {e}")


def get_connection():
    try:
        return connection_pool.get_connection()
    except Exception as e:
        raise Exception("Database connection pool exhausted. Try again.") from e




# ---------------- QUERY LIMIT ---------------- #
def enforce_limit(query: str, limit: int = 200) -> str:
    if "limit" not in query.lower():
        query = query.rstrip(";") + f" LIMIT {limit}"
    return query

# ---------------- SELECT HELPER ---------------- #
def execute_select(query, params=None):
    conn = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(query, params)
        result = cursor.fetchall()
        cursor.close()
        return result
    finally:
        if conn:
            conn.close()


# ---------------- INSERT/UPDATE HELPER ---------------- #
def execute_insert(query, params=None):
    conn = None
    try:
        conn = get_connection()
        cursor = conn.cursor()
        cursor.execute(query, params)
        conn.commit()
        cursor.close()
    finally:
        if conn:
            conn.close()



# Save a chat message
def save_chat(user_id, message, response, sql_query=None):
    """
    Save a chat message and response in the database.
    """
    query = """
        INSERT INTO chat_history (user_id, message, response, sql_query)
        VALUES (%s, %s, %s, %s)
    """
    execute_insert(query, (user_id, message, response, sql_query))


def load_chat_history(user_id, limit=50):
    """
    Load the latest chat history for a user, newest last.
    """
    query = """
        SELECT message, response, sql_query, created_at
        FROM chat_history
        WHERE user_id = %s
        ORDER BY created_at ASC
        LIMIT %s
    """
    return execute_select(query, (user_id, limit))


def clear_chat_history(user_id):
    """
    Delete all chat history for a given user from the MySQL database.
    """
    query = "DELETE FROM chat_history WHERE user_id = %s"
    
    conn = get_connection()  # use your existing MySQL connection function
    try:
        cursor = conn.cursor()
        cursor.execute(query, (user_id,))
        conn.commit()
    finally:
        cursor.close()
        conn.close()


def execute_query_safe(query: str, limit: int = 200):

    conn = None
    try:
        conn = get_connection()
        safe_query = enforce_limit(query, limit)

        cursor = conn.cursor(dictionary=True)
        cursor.execute(safe_query)
        rows = cursor.fetchall()
        cursor.close()

        df = pd.DataFrame(rows)

        if df.empty:
            return None, "⚠ No results found."

        return df, None

    except Exception as e:
        return None, f"⚠ Query failed: {str(e)}"

    finally:
        if conn:
            conn.close()
