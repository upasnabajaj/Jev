import io
import json
import unittest
from http import HTTPStatus
from unittest.mock import patch

from server import (
    GATEWAY_URL,
    TREATMENT_IDS,
    call_gateway,
    handle_interpret_request,
    validate_jev_response,
)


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


class InterpretationRequestTests(unittest.TestCase):
    @patch("server.call_gateway")
    def test_invalid_feeling_does_not_call_gateway(self, call_gateway_mock):
        body = json.dumps({"description": "  "}).encode("utf-8")

        status, response = handle_interpret_request(
            "application/json",
            len(body),
            body,
        )

        self.assertEqual(status, HTTPStatus.BAD_REQUEST)
        self.assertEqual(response["error"], "INVALID_FEELING")
        call_gateway_mock.assert_not_called()

    @patch("server.urllib.request.urlopen")
    @patch("server.gateway_token", return_value=("unit-test-token", "api-key"))
    def test_gateway_request_and_probability_response(self, gateway_token_mock, urlopen_mock):
        probabilities = [
            {"value": treatment_id, "probability": 1 / len(TREATMENT_IDS)}
            for treatment_id in sorted(TREATMENT_IDS)
        ]
        upstream = {
            "answers": [
                {
                    "name": "treatment",
                    "type": "choice",
                    "choice": "nostalgic",
                    "confidence": 0.82,
                    "probabilities": probabilities,
                }
            ]
        }
        urlopen_mock.return_value.__enter__.return_value = io.BytesIO(
            json.dumps(upstream).encode("utf-8")
        )

        result = call_gateway("a quiet blue dawn")

        request = urlopen_mock.call_args.args[0]
        payload = json.loads(request.data)
        self.assertEqual(request.full_url, GATEWAY_URL)
        self.assertEqual(payload["model"], "typesafe-ai/jev")
        self.assertEqual(len(payload["questions"][0]["choices"]), len(TREATMENT_IDS))
        self.assertEqual(result["status"], HTTPStatus.OK)
        self.assertEqual(result["treatment"], "nostalgic")
        self.assertAlmostEqual(result["confidence"], 0.82)
        self.assertEqual(set(result["probabilities"]), TREATMENT_IDS)
        gateway_token_mock.assert_called_once()


if __name__ == "__main__":
    unittest.main()
