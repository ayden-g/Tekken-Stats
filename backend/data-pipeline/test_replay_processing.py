"""Tests for the replay transform (raw WavuWavu replay -> MongoDB document).

Run from the data-pipeline folder:  python -m pytest -v
If your function names differ, change the import line below.
"""
import copy

import pytest

from replay_processing import process_match, process_player

# A real-shaped replay from the API. Keys are the API's exact names.
RAW = {
    "battle_at": 1789014336,
    "battle_id": "E1766CD8ABE54ED38F7C30B764684812",
    "battle_type": 2,
    "game_version": 30202,
    "stage_id": 1200,
    "winner": 1,
    "p1_user_id": 315364220616210416,  # bigger than JS can hold exactly
    "p1_polaris_id": "4gFYM94YY42y",
    "p1_name": "MindMyFeet",
    "p1_chara_id": 4,
    "p1_area_id": 3,
    "p1_region_id": 3,
    "p1_lang": "en",
    "p1_power": 244495,
    "p1_rank": 28,
    "p1_rating_before": 1737,
    "p1_rating_change": 13,
    "p1_rounds": 3,
    "p2_user_id": 337657231122031106,
    "p2_polaris_id": "3tH8rN69tHhy",
    "p2_name": "HDLV | Corme",
    "p2_chara_id": 9,
    "p2_area_id": 3,
    "p2_region_id": 3,
    "p2_lang": "es-US",
    "p2_power": 361806,
    "p2_rank": 30,
    "p2_rating_before": 1712,
    "p2_rating_change": -10,
    "p2_rounds": 1,
}

MATCH_KEYS = {"_id", "matchAt", "matchType", "gameVersion", "stageID", "winner", "p1", "p2"}
PLAYER_KEYS = {
    "playerID", "polarisID", "username", "charID", "areaID", "regionID",
    "language", "prowess", "rank", "ratingBef", "ratingDelta", "rounds",
}


@pytest.fixture
def raw():
    return copy.deepcopy(RAW)


def test_match_has_exactly_the_schema_fields(raw):
    assert set(process_match(raw)) == MATCH_KEYS


def test_player_has_exactly_the_schema_fields(raw):
    out = process_match(raw)
    assert set(out["p1"]) == PLAYER_KEYS
    assert set(out["p2"]) == PLAYER_KEYS


def test_id_is_battle_id_for_deduplication(raw):
    assert process_match(raw)["_id"] == "E1766CD8ABE54ED38F7C30B764684812"


def test_top_level_values_are_mapped(raw):
    out = process_match(raw)
    assert out["matchAt"] == 1789014336
    assert out["matchType"] == 2
    assert out["gameVersion"] == 30202
    assert out["stageID"] == 1200
    assert out["winner"] == 1


def test_player_sides_are_not_swapped(raw):
    out = process_match(raw)
    assert out["p1"]["username"] == "MindMyFeet"
    assert out["p1"]["charID"] == 4
    assert out["p2"]["username"] == "HDLV | Corme"
    assert out["p2"]["charID"] == 9


def test_player_id_is_a_string(raw):
    # Regression: numeric IDs above 2**53 get rounded by JavaScript, which
    # broke the player profile links. IDs must be stored as strings.
    out = process_match(raw)
    assert isinstance(out["p1"]["playerID"], str)
    assert isinstance(out["p2"]["playerID"], str)


def test_player_id_keeps_every_digit(raw):
    out = process_match(raw)
    assert out["p1"]["playerID"] == "315364220616210416"
    assert out["p2"]["playerID"] == "337657231122031106"


def test_rating_change_keeps_its_sign_for_winner_and_loser(raw):
    out = process_match(raw)
    assert out["p1"]["ratingDelta"] == 13
    assert out["p2"]["ratingDelta"] == -10
    assert out["p1"]["ratingBef"] == 1737


def test_winner_is_one_or_two(raw):
    assert process_match(raw)["winner"] in (1, 2)


def test_optional_fields_become_none_when_missing(raw):
    del raw["p1_lang"], raw["p1_power"]
    player = process_match(raw)["p1"]
    assert player["language"] is None
    assert player["prowess"] is None


def test_missing_required_field_raises_keyerror(raw):
    del raw["battle_id"]
    with pytest.raises(KeyError):
        process_match(raw)


def test_unrecognised_character_id_passes_through(raw):
    # The API sends IDs above 41 (e.g. 42 and 47). They must not crash or be dropped.
    raw["p1_chara_id"] = 47
    assert process_match(raw)["p1"]["charID"] == 47


def test_input_is_not_modified(raw):
    before = copy.deepcopy(raw)
    process_match(raw)
    assert raw == before


def test_process_player_uses_the_prefix(raw):
    assert process_player(raw, "p2_")["username"] == "HDLV | Corme"