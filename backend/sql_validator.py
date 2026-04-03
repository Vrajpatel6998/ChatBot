import re

def validate_sql(query: str):

    forbidden_keywords = [
        "insert", "update", "delete", "merge", "replace", "upsert",
        "create", "drop", "alter", "truncate", "rename",
        "comment", "grant", "revoke", "call", "exec", "execute",
        "select into", "with", "lock", "for update"
    ]

    query_lower = query.lower().strip()

    # Must start with select
    if not query_lower.startswith("select"):
        return False

    # Block SELECT *
    if "select *" in query_lower:
        return False

    # Block multiple statements
    if ";" in query_lower[:-1]:
        return False

    for word in forbidden_keywords:
        if re.search(r'\b' + re.escape(word) + r'\b', query_lower):
            return False

    return True
