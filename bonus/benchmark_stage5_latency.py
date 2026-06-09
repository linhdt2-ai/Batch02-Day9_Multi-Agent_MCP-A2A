"""Measure Stage 5 latency for the bonus exercise.

Usage:
    uv run python bonus/benchmark_stage5_latency.py --runs 1

For the optimized run, restart the Law Agent with:
    LOW_LATENCY_MODE=1 python -m law_agent

Then run this script again and compare the average latency.
"""

from __future__ import annotations

import argparse
import asyncio
import statistics
import time
from uuid import uuid4

import httpx
from a2a.client import A2AClient
from a2a.types import (
    AgentCard,
    Message,
    MessageSendParams,
    Part,
    Role,
    SendMessageRequest,
    TextPart,
)


DEFAULT_QUESTION = (
    "If a company breaks a contract, avoids taxes, and stores customer data "
    "without consent, what are the legal and regulatory consequences?"
)


def extract_text(response: object) -> str:
    if hasattr(response, "root"):
        response = response.root

    result = getattr(response, "result", None)
    if result is None:
        return ""

    parts = []
    artifacts = getattr(result, "artifacts", None)
    if artifacts:
        for artifact in artifacts:
            parts.extend(getattr(artifact, "parts", []) or [])
    else:
        parts.extend(getattr(result, "parts", []) or [])

    chunks = []
    for part in parts:
        inner = getattr(part, "root", part)
        chunks.append(getattr(inner, "text", "") or "")
    return "".join(chunks)


async def send_question(url: str, question: str) -> tuple[float, int]:
    async with httpx.AsyncClient(timeout=900.0) as http_client:
        card_response = await http_client.get(f"{url}/.well-known/agent.json")
        card_response.raise_for_status()
        agent_card = AgentCard.model_validate(card_response.json())
        client = A2AClient(httpx_client=http_client, agent_card=agent_card)

        message = Message(
            role=Role.user,
            parts=[Part(root=TextPart(text=question))],
            message_id=str(uuid4()),
        )
        request = SendMessageRequest(
            id=str(uuid4()),
            params=MessageSendParams(message=message),
        )

        started = time.perf_counter()
        response = await client.send_message(request, http_kwargs={"timeout": 900.0})
        elapsed = time.perf_counter() - started
        return elapsed, len(extract_text(response))


async def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", default="http://localhost:10100")
    parser.add_argument("--question", default=DEFAULT_QUESTION)
    parser.add_argument("--runs", type=int, default=1)
    args = parser.parse_args()

    timings = []
    for index in range(1, args.runs + 1):
        elapsed, chars = await send_question(args.url, args.question)
        timings.append(elapsed)
        print(f"run={index} latency={elapsed:.2f}s chars={chars}")

    print("-" * 40)
    print(f"average={statistics.mean(timings):.2f}s")
    if len(timings) > 1:
        print(f"min={min(timings):.2f}s max={max(timings):.2f}s")


if __name__ == "__main__":
    asyncio.run(main())

