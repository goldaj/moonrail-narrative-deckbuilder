import contextlib
import io
import os
import subprocess
import unittest

from tools import balance_toolkit as adapter


class LocalContract(unittest.TestCase):
    def test_cost_and_deck_inputs(self):
        data = adapter.inputs()
        self.assertTrue(data["cards"])
        self.assertTrue(data["pools"])
        ids = {card["id"] for card in data["cards"]}
        self.assertEqual(len(ids), len(data["cards"]))
        for pool in data["pools"].values():
            self.assertTrue(pool)
            self.assertFalse(set(pool) - ids)

    def test_no_implicit_access(self):
        with self.assertRaises((OSError, subprocess.CalledProcessError)):
            adapter.load_audit(__file__)


@unittest.skipUnless(os.getenv("AGENT_TOOLKIT_DIR"), "local toolkit needed")
class Parity(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.audit = adapter.load_audit(os.environ["AGENT_TOOLKIT_DIR"])

    def test_native_report(self):
        native = adapter.native
        data = adapter.inputs()
        report = self.audit.audit_decks(**data)
        self.assertEqual(report["card_count"], len(data["cards"]))
        for card in data["cards"]:
            self.assertEqual(self.audit.card_value(card, data["profile"]), native.card_value(card))
        output = io.StringIO()
        with contextlib.redirect_stdout(output):
            self.assertEqual(native.main(), 0)
        lines = output.getvalue().splitlines()
        expected = []
        for deck in report["decks"]:
            curve = "/".join(f"{cost}:{count}" for cost, count in deck["cost_curve"].items())
            expected.append(f"- {deck['name']:11} efficacité {deck['mean_efficiency']:4.2f} · "
                            f"valeur {deck['mean_value']:4.2f} · coût {deck['mean_cost']:3.2f} · courbe {curve}")
        self.assertEqual(expected, [line for line in lines if " · courbe " in line])
        self.assertIn(f"Écart d'efficacité entre decks : {report['efficiency_spread']:.2f} "
                      f"(cible <= {report['spread_limit']:.2f})", lines)
        outliers = [f"- {row['name']} · ✦{row['cost']} · écart {row['deviation']:+.2f}"
                    for row in report["outliers"]]
        self.assertEqual(outliers, [line for line in lines if " · ✦" in line])
        self.assertEqual(report["within_spread_limit"], "GARDE-FOU : OK" in output.getvalue())

    def test_invalid_inputs(self):
        data = adapter.inputs()
        data["pools"]["missing"] = ["__absent__"]
        with self.assertRaises(ValueError):
            self.audit.audit_decks(**data)
        del data["pools"]["missing"]
        data["cards"].append(data["cards"][0])
        with self.assertRaises(ValueError):
            self.audit.audit_decks(**data)
