"""Contract regression tests with synthetic inventory; never mutate repository demo data.

Run from frontend: python -m unittest discover -s tests -v
The ML model is stubbed for these tests only. Production uses its committed artifact.
"""
import base64
import gzip
import io
import json
from pathlib import Path
import unittest
from unittest.mock import patch

import numpy as np
import pandas as pd
from fastapi.testclient import TestClient

from backend import api
from src.preprocessing import preprocess_data
from src.risk_engine import calculate_risk
from src.recommendations import generate_recommendations
from src.universal_upload import detect_columns, prepare_universal_datasets

SAMPLES = Path(__file__).resolve().parents[1] / "public" / "samples"


class WorkspaceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        sales = pd.read_csv(SAMPLES / "electronics_sales.csv", dtype=str)
        inventory = pd.read_csv(SAMPLES / "electronics_inventory.csv", dtype=str)
        cls.sales_mapping, _ = detect_columns(sales, "sales")
        cls.inventory_mapping, _ = detect_columns(inventory, "inventory")
        prepared = prepare_universal_datasets(
            sales, inventory, cls.sales_mapping, cls.inventory_mapping, allow_open_ended=True
        )
        cls.validation = prepared["validation"]
        cls.frame = generate_recommendations(calculate_risk(preprocess_data(
            sales=prepared["sales"], inventory=prepared["inventory"], save_output=False
        )))
        # Deterministic test predictions; no real model quality claims.
        cls.frame["ml_inactivity_probability"] = np.linspace(10, 95, len(cls.frame))
        cls.frame["ml_prediction"] = (cls.frame.ml_inactivity_probability >= 79).astype(int)

    def setUp(self):
        self.demo = patch.object(api, "demo", return_value=self.frame)
        self.demo.start()
        self.backtest = patch.object(api, "backtest", return_value=[])
        self.backtest.start()
        self.addCleanup(self.demo.stop)
        self.addCleanup(self.backtest.stop)
        self.client = TestClient(api.app)

    def query(self, module, **params):
        response = self.client.post("/v1/module", json={"module": module, **params})
        self.assertEqual(response.status_code, 200, response.text[:300])
        return response.json()

    def test_all_analysis_modules(self):
        for module in ("overview", "risk", "ai", "forecast", "segments", "warnings", "transfers",
                       "actions", "recovery", "scenarios", "markdown", "reports", "data",
                       "options", "search", "copilot"):
            with self.subTest(module=module):
                result = self.query(module, question="What is the capital at risk?")
                self.assertIsInstance(result, dict)

    def test_scope_pagination_and_action_chart(self):
        result = self.query("data", page=999, size=5, stores=["Branch-A"])
        self.assertEqual(result["page"], 0)
        self.assertEqual(result["total"], 5)
        self.assertTrue(all(row["store_id"] == "Branch-A" for row in result["rows"]))
        empty = self.query("data", stores=["nonexistent"])
        self.assertEqual(empty["total"], 0)
        options = self.query("actions")["groups"]
        filtered = self.query("actions", group=options[0])
        self.assertTrue(all(row["recommended_action"] == options[0] for row in filtered["rows"]))
        self.assertTrue(all(row["recommended_action"] == options[0] for row in filtered["chart"]))

    def test_financial_reconciliation(self):
        summary = self.query("overview")["summary"]
        self.assertAlmostEqual(summary["total_inventory_value"], 10255)
        self.assertLessEqual(summary["capital_at_risk"], summary["total_inventory_value"])
        simulation = self.query("scenarios", scope="all", discount=20, sell=60, expense=3)
        values = simulation["summary"]
        self.assertAlmostEqual(values["remaining_capital"] + values["cost_released"], simulation["starting_capital"])
        self.assertAlmostEqual(values["contribution"], values["revenue"] - values["cost_released"] - 3 * values["units_sold"])

    def test_exports(self):
        for extension, module, signature in (("csv", "data", b"\xef\xbb\xbf"),
                                             ("pdf", "reports", b"%PDF"),
                                             ("xlsx", "reports", b"PK")):
            with self.subTest(extension=extension):
                result = self.client.post("/v1/module", json={"module": module, "download": extension})
                self.assertEqual(result.status_code, 200)
                self.assertTrue(result.content.startswith(signature))
                self.assertIn("." + extension, result.headers["Content-Disposition"])

    def test_upload_mapping_and_token_round_trip(self):
        for kind in ("sales", "inventory"):
            sample = SAMPLES / f"electronics_{kind}.csv"
            result = self.client.post("/v1/inspect", data={"kind": kind},
                                      files={"file": (sample.name, sample.read_bytes())})
            self.assertEqual(result.status_code, 200)
            self.assertEqual(result.json()["mapping"]["Product No"], "SKU")
        self.assertEqual(self.validation["sales_history_days"], 120)
        config = {"sales_mapping": self.sales_mapping, "inventory_mapping": self.inventory_mapping,
                  "allow_open_ended": True}
        files = {kind: (f"{kind}.csv", (SAMPLES / f"electronics_{kind}.csv").read_bytes())
                 for kind in ("sales", "inventory")}
        # Stub the model/pipeline boundary, while the validation and transport run normally.
        with patch.object(api, "run_pipeline", return_value=self.frame):
            result = self.client.post("/v1/upload", files=files, data={"options": json.dumps(config)})
        self.assertEqual(result.status_code, 200, result.text[:300])
        token = result.json()["dataset"]
        self.assertEqual(self.query("data", dataset=token)["total"], 10)
        invalid = self.client.post("/v1/upload", files=files, data={"options": "[]"})
        self.assertEqual(invalid.status_code, 422)

    def test_csv_identifiers_keep_leading_zeroes_and_literal_na(self):
        class Upload:
            filename = "sample.csv"
            file = io.BytesIO(b"SKU,Store,Qty\n000123,NA,2\n")
        frame, _ = api.read_table(Upload(), "")
        self.assertEqual(frame.loc[0, "SKU"], "000123")
        self.assertEqual(frame.loc[0, "Store"], "NA")

    def test_report_actions_respect_store_scope(self):
        selected = self.frame[self.frame.store_id == "Branch-A"].iloc[0]
        unrelated = self.frame[self.frame.store_id == "Branch-B"].iloc[0]
        tracked = [
            {"product_id": selected.product_id, "store_id": selected.store_id, "title": "Included"},
            {"product_id": unrelated.product_id, "store_id": unrelated.store_id, "title": "Excluded"},
            {"title": "Unscoped"},
        ]
        with patch.object(api, "generate_pdf_report", return_value=b"%PDF") as generate:
            result = self.client.post("/v1/module", json={"module": "reports", "download": "pdf",
                                                          "stores": ["Branch-A"], "tracked_actions": tracked})
        self.assertEqual(result.status_code, 200)
        self.assertEqual(generate.call_args.kwargs["tracked_actions"].title.tolist(), ["Included"])

    def test_alert_financial_exposure_not_duplicated(self):
        result = self.query("warnings")
        summary = result["summary"]
        self.assertLessEqual(summary["affected_records"], len(self.frame))
        self.assertLessEqual(summary["capital_at_risk"], self.frame.capital_at_risk.sum())

    def test_bad_dataset_is_rejected(self):
        result = self.client.post("/v1/module", json={"module": "data", "dataset": "invalid token"})
        self.assertEqual(result.status_code, 422)
        invalid = base64.b64encode(gzip.compress(b"x,y\n1,2\n")).decode()
        result = self.client.post("/v1/module", json={"module": "data", "dataset": invalid})
        self.assertEqual(result.status_code, 422)


if __name__ == "__main__":
    unittest.main()
