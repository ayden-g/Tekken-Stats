import os
import time
import requests
from dotenv import load_dotenv
from pymongo import MongoClient
from pymongo.errors import BulkWriteError
from replay_processing import process_match
import pathlib

load_dotenv(pathlib.Path(__file__).parent / ".env")

WAVU_URL = "https://wank.wavu.wiki/api/replays"
REQ_INTERVAL = 1.0
REQ_WINDOW = 700

DB = "matchData"
COLLECTION = "matches"

def get_collections():
    uri = os.environ.get("MONGODB_URI")
    if not uri:
        raise RuntimeError("URI not found")
    client = MongoClient(uri)
    return client[DB][COLLECTION]

def fetch_replay(before: int) -> list[dict]:
    resp = requests.get(
        WAVU_URL,
        params={"before": before, "_format": "json"},
        headers={"Accept-Encoding": "gzip"},
        timeout=30,
    )
    
    resp.raise_for_status()
    return resp.json()

def match_insertion(collection, raws: list[dict]) -> tuple[int, int]:
    if not raws:
        return 0,0
    
    documents = [process_match(raw) for raw in raws]
    
    try:
        result = collection.insert_many(documents, ordered=False)
        return len(result.inserted_ids), 0    
    except BulkWriteError as e:
        num_errors = len(e.details.get("writeErrors",[]))
        num_inserted = len(documents) - num_errors
        return num_inserted, num_errors
    
def run(start_before: int, num_windows: int) -> None:
    collection = get_collections()
    before = start_before
    
    for i in range(num_windows):
        try:
            raws = fetch_replay(before)
        except requests.RequestException as e:
            print(f"[{i}] request failed={before}: {e}")
            before -= REQ_WINDOW
            time.sleep(REQ_INTERVAL)
            continue

        try:
            inserted, duplicates = match_insertion(collection, raws)
            print(
                f"[{i}] before={before}: fetched {len(raws)}, "
                f"inserted {inserted}, duplicates/skipped {duplicates}"
            )
        except Exception as e:
            print(f"[{i}] insert failed for before={before}: {e}")

        before -= REQ_WINDOW
        time.sleep(REQ_INTERVAL)
 
 
if __name__ == "__main__":
    LATEST_KNOWN_BEFORE = 1789014336
    run(start_before=LATEST_KNOWN_BEFORE, num_windows=5)