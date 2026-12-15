import os
from pathlib import Path
from dotenv import load_dotenv, find_dotenv
from pymongo import MongoClient

here = Path(__file__).parent
print("script folder:", here)
print("files here:", sorted(p.name for p in here.iterdir()))

# Try the file beside the script, then search upward from it
load_dotenv(here / ".env")
load_dotenv(find_dotenv(usecwd=False))

mongo_keys = [k for k in os.environ if "MONGO" in k.upper()]
print("mongo-related variable names found:", mongo_keys)

uri = os.getenv("MONGODB_URI")
if not uri:
    raise SystemExit("No MONGODB_URI found. Use one of the names listed above, or fix the .env.")
if "localhost" in uri or "127.0.0.1" in uri:
    raise SystemExit("MONGODB_URI points at localhost, not Atlas.")

client = MongoClient(uri)
matches = client["matchData"]["matches"]

result = matches.update_many({}, [
    {"$set": {
        "p1.playerID": {"$toString": "$p1.playerID"},
        "p2.playerID": {"$toString": "$p2.playerID"},
    }}
])
print("modified:", result.modified_count)