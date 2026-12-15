import os
import pathlib
from dotenv import load_dotenv
from pymongo import MongoClient

load_dotenv(pathlib.Path(__file__).parent / ".env")

uri = os.environ.get("MONGODB_URI")
print("URI found:", bool(uri))
if uri:
    # print with password masked, just to confirm it's the right cluster
    print("URI (masked):", uri.split("@")[-1] if "@" in uri else uri)

client = MongoClient(uri)

db = client["tekken"]
collection = db["matches"]

result = collection.insert_one({"test": True, "note": "connection test"})
print("Inserted test document with _id:", result.inserted_id)

print("Databases visible on this cluster:", client.list_database_names())
print("Collections in 'tekken' database:", db.list_collection_names())