"""Optional static deck audit. No game code is executed."""
import argparse
import json
import os
import subprocess
import sys
from types import ModuleType

if __package__:
    from . import balance_ritual as native
else:
    import balance_ritual as native

REVISION = "523e0e49f1f8b31658f267d4bbf9733318e4a02c"
ENTRY = "tools/game-development/balancing/card_audit.py"


def load_audit(toolkit):
    """Read only the reviewed Git objects, even when another branch is checked out."""
    def blob(path):
        return subprocess.check_output(
            ["git", "--no-replace-objects", "-C", str(toolkit), "cat-file", "blob", REVISION + ":" + path],
            env={**os.environ, "GIT_ALLOW_PROTOCOL": "", "GIT_NO_LAZY_FETCH": "1"},
            stderr=subprocess.PIPE,
        )

    catalog = json.loads(blob("catalog/capabilities.json"))
    if not any(item["id"] == "game-balance-tooling" and item["status"] == "available"
               and ENTRY in item["entrypoints"] for item in catalog["capabilities"]):
        raise ValueError("Pinned capability unavailable")
    common = ModuleType("common")
    audit = ModuleType("toolkit_audit")
    exec(compile(blob(ENTRY.rsplit("/", 1)[0] + "/common.py"), "common.py", "exec"), common.__dict__)
    previous = sys.modules.get("common")
    try:
        sys.modules["common"] = common
        exec(compile(blob(ENTRY), ENTRY, "exec"), audit.__dict__)
    finally:
        if previous is None:
            del sys.modules["common"]
        else:
            sys.modules["common"] = previous
    return audit


def inputs():
    cards = json.loads(native.CARD_PATH.read_text(encoding="utf-8"))
    return {
        "cards": [dict(card, cost=native.lumen_cost(card)) for card in cards],
        "pools": native.starter_pools(native.ENGINE_PATH.read_text(encoding="utf-8")),
        "profile": {
            "stat_weights": {"attack": 1.55, "health": 0.72},
            "modifier_field": "sigils", "modifier_weights": dict(native.SIGIL_VALUE),
            "unknown_modifier_weight": 0, "excluded_roles": ["wound"],
            "spread_limit": 0.75, "outlier_threshold": 1.8, "min_bucket_size": 3,
        },
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--toolkit", required=True)
    args = parser.parse_args()
    try:
        result = load_audit(args.toolkit).audit_decks(**inputs())
        print(json.dumps(result, indent=2, ensure_ascii=False, allow_nan=False))
    except (OSError, subprocess.CalledProcessError, ValueError, KeyError, TypeError, RuntimeError) as exc:
        parser.error(str(exc))


if __name__ == "__main__":
    main()
