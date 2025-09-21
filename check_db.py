import sqlite3

# 连接到数据库
conn = sqlite3.connect('chinese_medicine_assistant.db')
cursor = conn.cursor()

# 查看所有表
cursor.execute("SELECT name FROM sqlite_master WHERE type='table';")
print("=== 数据库中的表 ===")
print(cursor.fetchall())

# 查看 chat_sessions 表
print("\n=== 对话会话 ===")
cursor.execute("SELECT * FROM chat_sessions LIMIT 5")
for row in cursor.fetchall():
    print(row)

# 查看 chat_history 表
print("\n=== 最近5条聊天记录 ===")
cursor.execute("SELECT chat_session_id, role, substr(content, 1, 50) FROM chat_history LIMIT 5")
for row in cursor.fetchall():
    print(f"[会话ID: {row[0]}] {row[1]}: {row[2]}...")

conn.close()