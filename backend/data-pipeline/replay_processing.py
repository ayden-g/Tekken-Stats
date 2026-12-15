def process_player(raw: dict, prefix: str) -> dict:
    return {
        "playerID": raw[f"{prefix}user_id"],
        "polarisID": raw[f"{prefix}polaris_id"],
        "username": raw[f"{prefix}name"],
        "charID": raw[f"{prefix}chara_id"],
        "areaID": raw[f"{prefix}area_id"],
        "regionID": raw[f"{prefix}region_id"],
        "language": raw.get(f"{prefix}lang"),
        "prowess": raw.get(f"{prefix}power"),
        "rank": raw[f"{prefix}rank"],
        "ratingBef": raw[f"{prefix}rating_before"],
        "ratingDelta": raw[f"{prefix}rating_change"],
        "rounds": raw[f"{prefix}rounds"]
    }


def process_match(raw: dict) -> dict:
    return {
        "_id": raw["battle_id"],
        "matchAt": raw["battle_at"],
        "matchType": raw["battle_type"],
        "gameVersion": raw["game_version"],
        "stageID": raw["stage_id"],
        "winner": raw["winner"],
        "p1": process_player(raw, "p1_"),
        "p2": process_player(raw, "p2_")
    }
