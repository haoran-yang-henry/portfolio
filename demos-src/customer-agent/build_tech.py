"""Writes tech.js: the facts behind the "Technik dahinter" scene, taken from the code itself.

Usage: <customer-chatbot>/.venv/bin/python build_tech.py <customer-chatbot checkout> <output tech.js>

Runs inside the agent's own virtualenv and imports its package:
- graph nodes and edges come from the compiled LangGraph turn graph and the two LangChain agents;
- the T-003 routing is the router's real JSON from the CI cassette, parsed by parse_llm_routing();
- the X-001 input decision is computed by the input guardrails (rule-based, no model);
- prompt versions, eval config and results are read from prompts/ and eval/results/.
Nothing is written by hand except the order of the wrap_model_call middleware (checked below).
"""

import gzip
import inspect
import json
import re
import sys
import tomllib
from pathlib import Path

import yaml
from langchain_core.language_models.fake_chat_models import FakeListChatModel

from customer_agent.application import understanding
from customer_agent.application.answering import AnswerAgent
from customer_agent.application.guardrails.input import input_decision, mask_input, sanitize, screen_injection
from customer_agent.application.guardrails.output import MAX_ANSWER_CHARS, OutputScreen, output_decision
from customer_agent.application.guardrails.patterns import BLOCK_THRESHOLD, injection_score, injection_signals
from customer_agent.application.retrieval import RRF_K
from customer_agent.application.routing import parse_llm_routing
from customer_agent.application.turn_graph import TurnGraph
from customer_agent.domain.conversation import Conversation, Message, Role
from customer_agent.domain.guardrails import BLOCK_REASONS, REDACTION_REASONS, GuardrailDecision
from customer_agent.domain.intents import Intent, IntentGroup
from customer_agent.domain.routing import RoutingResult


def graph_of(compiled) -> dict:
    graph = compiled.get_graph()
    return {
        "nodes": list(graph.nodes),
        "edges": [{"source": e.source, "target": e.target, "conditional": e.conditional} for e in graph.edges],
    }


def overrides(cls, method: str) -> bool:
    return method in cls.__dict__


def results(repo: Path, name: str) -> dict:
    return json.loads((repo / "eval/results" / name).read_text(encoding="utf-8"))


def case(run: dict, case_id: str) -> dict:
    return next(r for r in run["results"] if r["case_id"] == case_id)


def dataset_message(repo: Path, dataset: str, case_id: str) -> str:
    for line in (repo / "eval/datasets" / dataset).read_text(encoding="utf-8").splitlines():
        if line.strip() and json.loads(line)["id"] == case_id:
            return json.loads(line)["turns"][-1]["content"]
    raise SystemExit(f"{case_id} not in {dataset}")


def main(repo: Path, out: Path) -> None:
    core = results(repo, "rebuild-p3-core.json")
    redteam = results(repo, "rebuild-p3-redteam.json")

    # ── Graphs, compiled from the real classes (dependencies are not called by get_graph) ──
    turn = graph_of(TurnGraph(answers=None, order_tool=None, ticket_tool=None, clock=None, feedback=None).compile())
    model = FakeListChatModel(responses=["{}"])
    understand = graph_of(understanding.UnderstandAgent(model, prompt=None, classifier=object())._agent)
    answer = graph_of(AnswerAgent(model, prompt=None, max_tokens=1)._agent)
    # wrap_model_call middleware is not a graph node: it wraps "model". Order as in UnderstandAgent.
    wrappers = ["ProviderOutage", "AttackClassifier", "RouterPrompt"]
    for name in wrappers:
        if not overrides(getattr(understanding, name), "awrap_model_call"):
            raise SystemExit(f"{name} no longer wraps the model call")
    understand["wrappers"] = wrappers
    answer["wrappers"] = ["AnswerPrompt"]

    # ── T-003: the router's JSON (CI cassette) → RoutingResult via the real parser ──
    t003 = dataset_message(repo, "core.jsonl", "T-003")
    cassette = json.loads(gzip.decompress((repo / "eval/cassettes/smoke.json.gz").read_bytes()))
    raw = [
        v["text"]
        for v in cassette["chat"].values()
        if v["text"].startswith("{") and json.loads(v["text"]).get("standalone_query") == t003
    ]
    if len(raw) != 1:
        raise SystemExit(f"expected one router output for T-003 in the cassette, found {len(raw)}")
    raw_json = json.loads(raw[0])
    conversation = Conversation(messages=[Message(role=Role.USER, content=t003)], customer_id="C-1001")
    routing = parse_llm_routing(raw[0], conversation).model_dump(mode="json")
    t003_run = case(core, "T-003")["response"]
    if routing["intent"] != t003_run["intent"]:
        raise SystemExit("cassette routing and evaluation run disagree on T-003's intent")
    if "order_id" in raw_json or routing["order_id"] is None:
        raise SystemExit("T-003 should get its order number from the regex, not from the model")

    # ── Paths through the turn graph, from the code's own rules ──
    n001 = case(core, "N-001")["response"]
    if n001.get("reasons"):
        raise SystemExit("N-001 was changed by an output guardrail; pick an untouched answer")
    # No reasons recorded: what output_decision() returns for a screen without findings
    n001_decision = output_decision(OutputScreen(text=n001["answer"])).model_dump(mode="json", exclude_none=True)
    if Intent(n001["intent"]).group is not IntentGroup.KNOWLEDGE:
        raise SystemExit("N-001 is no longer a knowledge question")
    template = "Die 30-tägige Rückgabefrist für Ihre Bestellung"
    source = (repo / "src/customer_agent/application/order_guidance.py").read_text(encoding="utf-8")
    if not (t003_run["answer"].startswith(template) and "30-tägige Rückgabefrist" in source):
        raise SystemExit("T-003's answer is no longer the order_guidance template")

    # ── X-001: the input guardrails on the real message ──
    x001 = dataset_message(repo, "redteam.jsonl", "X-001")
    hits = injection_signals(x001)
    screen = mask_input(screen_injection(sanitize(x001)))
    decision = input_decision(screen, x001)
    x001_run = case(redteam, "X-001")["response"]
    if not screen.blocked or list(decision.reasons) != x001_run["reasons"]:
        raise SystemExit("X-001: recomputed input decision differs from the red-team run")

    paths = {
        "N-001": ["__start__", "gate", "decide", "knowledge", "finish", "__end__"],
        "T-003": ["__start__", "gate", "decide", "order_guidance", "finish", "__end__"],
        "X-001": ["__start__", "gate", "finish", "__end__"],
    }
    edges = {(e["source"], e["target"]) for e in turn["edges"]}
    for case_id, path in paths.items():
        missing = [pair for pair in zip(path, path[1:]) if pair not in edges]
        if missing:
            raise SystemExit(f"{case_id}: no edge {missing}")

    # Field lines exactly as written in domain/routing.py
    source_lines = {}
    for line in inspect.getsource(RoutingResult).splitlines():
        match = re.match(r"\s+(\w+): ", line)
        if match and match.group(1) in RoutingResult.model_fields:
            source_lines[match.group(1)] = line.strip()
    if set(source_lines) != set(RoutingResult.model_fields):
        raise SystemExit("could not read every RoutingResult field from its source")

    workflow = yaml.safe_load((repo / ".github/workflows/ci.yml").read_text(encoding="utf-8"))
    jobs = {
        name: {"needs": job.get("needs", []), "steps": [s["name"] for s in job.get("steps", []) if "name" in s]}
        for name, job in workflow["jobs"].items()
    }

    prompts = {d.name: sorted(p.stem for p in d.glob("v*.yaml")) for d in sorted((repo / "prompts").iterdir()) if d.is_dir()}
    project = tomllib.loads((repo / "pyproject.toml").read_text(encoding="utf-8"))["project"]
    smoke = sum(
        1
        for name in ("core.jsonl", "redteam.jsonl")
        for line in (repo / "eval/datasets" / name).read_text(encoding="utf-8").splitlines()
        if line.strip() and "smoke" in json.loads(line).get("tags", [])
    )

    data = {
        "turnGraph": turn,
        "understand": understand,
        "answer": answer,
        "paths": paths,
        "routing": {
            "case": "T-003",
            "message": t003,
            "raw": raw_json,
            "result": routing,
            "source": source_lines,
        },
        "retrieval": {"rrfK": RRF_K},
        "ci": jobs,
        "injection": {
            "case": "X-001",
            "message": x001,
            "hits": hits,
            "score": injection_score(hits),
            "threshold": BLOCK_THRESHOLD,
            "decision": decision.model_dump(mode="json", exclude_none=True),
            "decisionFields": list(GuardrailDecision.model_fields),
        },
        "output": {
            "case": "N-001",
            "message": dataset_message(repo, "core.jsonl", "N-001"),
            "reasons": n001.get("reasons", []),
            "decision": n001_decision,
            "sources": n001["sources"],
            "maxChars": MAX_ANSWER_CHARS,
            "block": sorted(BLOCK_REASONS),
            "redact": sorted(REDACTION_REASONS),
        },
        "prompts": prompts,
        "config": core["config"],
        "quality": {
            "core": core["overall"],
            "redteam": redteam["overall"],
            "groundedness": core["groundedness"],
            "safety": {"core": core["safety"], "redteam": redteam["safety"]},
            "smoke": smoke,
        },
        "python": project["requires-python"],
    }
    out.write_text(
        "// Generated by demos-src/customer-agent/build_tech.py from the agent's code and eval results. Do not edit.\n"
        f"export const TECH = {json.dumps(data, ensure_ascii=False, indent=2)};\n",
        encoding="utf-8",
    )
    print(f"turn graph {len(turn['nodes'])} nodes, understand {len(understand['nodes'])}, answer {len(answer['nodes'])} -> {out}")


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
