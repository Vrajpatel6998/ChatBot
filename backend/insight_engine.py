import pandas as pd

def generate_insight(df: pd.DataFrame):

    if df.empty:
        return "No records found for your query."

    total_records = len(df)

    summary = f"📊 I found {total_records} records in your database.\n\n"

    numeric_columns = df.select_dtypes(include=['int64', 'float64']).columns

    if len(numeric_columns) > 0:
        summary += "Here are some key insights:\n\n"

        for col in numeric_columns:
            summary += f"• {col} Average: {round(df[col].mean(),2)}\n"
            summary += f"• {col} Max: {df[col].max()}\n"
            summary += f"• {col} Min: {df[col].min()}\n\n"



    return summary
