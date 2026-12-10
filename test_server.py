import unittest
from http import HTTPStatus

from server import TREATMENT_IDS, validate_jev_response


def decision_payload(probabilities):
    return {
        "answers": [
            {
                "name": "treatment",
                "type": "choice",
                "choice": "nostalgic",
                "confidence": 0.72,
                "probabilities": probabilities,
            }
        ]
    }


class ValidateJevResponseTests(unittest.TestCase):
    def test_returns_a_complete_probability_distribution(self):
        probability = 1 / len(TREATMENT_IDS)
        entries = [
            {"value": treatment_id, "probability": probability}
            for treatment_id in sorted(TREATMENT_IDS)
        ]

        result = validate_jev_response(decision_payload(entries))

        self.assertEqual(result["status"], HTTPStatus.OK)
        self.assertEqual(set(result["probabilities"]), TREATMENT_IDS)
        self.assertAlmostEqual(result["selectedProbability"], probability, places=4)

    def test_rejects_incomplete_probability_distribution(self):
        entries = [
            {"value": "nostalgic", "probability": 0.6},
            {"value": "dreamy", "probability": 0.4},
        ]

        result = validate_jev_response(decision_payload(entries))

        self.assertEqual(result["status"], HTTPStatus.UNPROCESSABLE_ENTITY)
        self.assertIn("all treatments", result["message"])


if __name__ == "__main__":
    unittest.main()
