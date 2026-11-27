"""Writes data.js for the KGMistral demo from the pipeline's own output files.

Usage: python3 extract.py <KGMistral checkout> <output data.js>

Every value in the demo comes from outputs/*.xlsx (stages 2-7) or the knowledge graph
data/raw/output.ttl (labels); nothing is written by hand.
"""

import ast
import json
import logging
import sys
import warnings
from pathlib import Path

import pandas as pd
import rdflib

warnings.filterwarnings("ignore")
logging.getLogger("rdflib").setLevel(logging.ERROR)  # the graph has some ill-typed literals

QUESTION = "What are the research projects associated to EMMO?"
SECOND = "What are the affilliations of Volker Hofmann?"
# Multi-hop case: the answer is only reachable over two edges (person -> expertise <- person).
MULTI_HOP = 'Who is working with Researcher "Ebrahim Norouzi" in the same group?'
NFDICORE = "http://nfdi.fiz-karlsruhe.de/ontology/"


def row(path: Path, column: str, value: str) -> dict:
    df = pd.read_excel(path)
    match = df[df[column] == value]
    if match.empty:
        raise SystemExit(f"{value!r} not found in {path.name}")
    return match.iloc[0].to_dict()


def as_list(value) -> list:
    return ast.literal_eval(value) if isinstance(value, str) else list(value)


def multi_hop(repo: Path, outputs: Path, graph: rdflib.Graph, label) -> dict:
    """Search space and two-hop path of the SPARQL stage for MULTI_HOP, recomputed with the
    pipeline's own query functions (src/kgmistral/sparql_query.py) on the same graph and
    checked against the stored stage output (outputs/sparql_output.xlsx)."""
    sys.path.insert(0, str(repo / "src"))
    from kgmistral import sparql_query as sq
    from kgmistral.namespaces import NAMESPACES

    sparql = row(outputs / "sparql_output.xlsx", "Text", MULTI_HOP)
    ranked = row(outputs / "SimilarEntities5+1.xlsx", "Text", MULTI_HOP)
    stage2 = row(outputs / "EntityandRelationfromQuestion.xlsx", "Text", MULTI_HOP)
    with_kg = row(outputs / "v1_training_result_with_score.xlsx", "Competency Question", MULTI_HOP)
    without_kg = row(outputs / "train_result_mistral_withoutkg.xlsx", "Competency Question", MULTI_HOP)

    queried = as_list(sparql["Entity URIs"])
    rank = as_list(ranked["Entity URIs"])  # entity-linking order; the stage's own list is unordered
    entities = [u for u in rank if u in queried] + [u for u in queried if u not in rank]
    relations = as_list(sparql["Relation_uris_with_Namespace"])

    found = set()
    cells = []
    for e in entities:
        line = []
        for r in relations:
            tail = sq.search_tail_entities(graph, e, r)
            head = sq.search_head_entities(graph, e, r)
            two = [] if r == "rdf:type" else sq.search_related_head_entities(graph, e, r)
            found.update(tuple(map(str, t)) for t in tail + two)
            found.update(head)
            line.append([len(tail), len(head), len(two)])
        cells.append(line)
    stored = {tuple(map(str, t)) if not isinstance(t, str) else t for t in as_list(sparql["Found Triples"])}
    if len(found) != len(stored):
        raise SystemExit(f"multi-hop: recomputed {len(found)} triples, stored {len(stored)}")

    one_hop = set()  # everything reachable without the second hop
    for e in entities:
        for r in relations:
            one_hop.update(str(x) for t in sq.search_tail_entities(graph, e, r) for x in t)
            one_hop.update(sq.search_head_entities(graph, e, r))

    main_uri = entities[0]
    relation = next(r for r, c in zip(relations, cells[0]) if c[2] > 0)  # the edge that has a second hop
    hop1 = [str(t[2]) for t in sq.search_tail_entities(graph, main_uri, relation)]
    hop2 = [(str(h), str(t)) for h, _, t in sq.search_related_head_entities(graph, main_uri, relation)]
    for head, _ in hop2:  # the demo says these people are only reachable over two hops
        if any(head in item for item in one_hop):
            raise SystemExit(f"multi-hop: {label(head)} is also reachable in one hop")
    prefix, local = relation.split(":", 1)
    return {
        "question": MULTI_HOP,
        "entity": str(stage2["Named Entities"]).strip(),
        "predicate": str(stage2["Predicate Verbs"]).strip(),
        "entities": [{"uri": u, "label": label(u)} for u in entities],
        "relations": relations,
        "cells": cells,  # per entity, per relation: [tail, head, two-hop] triple counts
        "storedTriples": len(stored),
        "head": {"uri": main_uri, "label": label(main_uri)},
        "relation": relation,
        "hop1": [{"uri": t, "label": label(t)} for t in hop1],
        "hop2": [{"uri": h, "label": label(h), "via": label(t)} for h, t in hop2],
        "query": (
            f"PREFIX {prefix}: <{NAMESPACES[prefix]}>\n\n"
            "SELECT ?otherHeadEntity ?tailEntity\n"
            "WHERE {\n"
            f"  {{ SELECT ?tailEntity WHERE {{ <{main_uri}> {relation} ?tailEntity . }} }}\n"
            f"  ?otherHeadEntity {relation} ?tailEntity .\n"
            f"  FILTER (?otherHeadEntity != <{main_uri}>)\n"
            "}"
        ),
        "groundTruth": [s.strip() for s in str(with_kg["Ground Truth"]).split(";") if s.strip()],
        "answerWithKg": " ".join(str(with_kg["answer_text"]).split()),
        "answerWithoutKg": " ".join(str(without_kg["answer_text"]).strip(" '\"").split()),
        "scores": {
            "withKg": {"rouge1": with_kg["ROUGE-1-f"], "sbert": with_kg["SBERT-Similarity"]},
            "withoutKg": {"rouge1": without_kg["ROUGE-1-f"], "sbert": without_kg["SBERT-Similarity"]},
        },
    }


def main(repo: Path, out: Path) -> None:
    outputs = repo / "outputs"
    graph = rdflib.Graph()
    graph.parse(repo / "data/raw/output.ttl", format="turtle")

    def label(uri: str) -> str:
        found = graph.value(rdflib.URIRef(uri), rdflib.RDFS.label)
        return str(found) if found is not None else uri

    stage2 = row(outputs / "EntityandRelationfromQuestion.xlsx", "Text", QUESTION)
    entities = row(outputs / "SimilarEntities5+1.xlsx", "Text", QUESTION)
    relations = row(outputs / "phrase_similarity.xlsx", "Text", QUESTION)
    sparql = row(outputs / "sparql_output.xlsx", "Text", QUESTION)
    with_kg = row(outputs / "v1_training_result_with_score.xlsx", "Competency Question", QUESTION)
    without_kg = row(outputs / "train_result_mistral_withoutkg.xlsx", "Competency Question", QUESTION)
    second_kg = row(outputs / "v1_training_result_with_score.xlsx", "Competency Question", SECOND)
    second_no = row(outputs / "train_result_mistral_withoutkg.xlsx", "Competency Question", SECOND)

    head_uri = as_list(entities["Entity URIs"])[0]
    triples = [tuple(t) for t in as_list(sparql["Found Triples"])]
    head_triples = [t for t in triples if t[0] == head_uri]
    projects = [{"uri": t[2], "label": label(t[2])} for t in head_triples if t[1] == "nfdicore:relatedProject"]

    all_kg = pd.read_excel(outputs / "v1_training_result_with_score.xlsx")
    all_kg = all_kg[all_kg["Competency Question"] != "Average"]  # the file ends with a summary row
    mean_rouge_kg = float(all_kg["ROUGE-1-f"].dropna().astype(float).mean())

    data = {
        "question": QUESTION,
        "entities": str(stage2["Named Entities"]).strip(),
        "predicate": str(stage2["Predicate Verbs"]).strip(),
        "candidateEntities": [
            {"label": name, "uri": uri}
            for name, uri in zip(as_list(entities["Similar Entities"]), as_list(entities["Entity URIs"]))
        ],
        "candidateRelations": [
            {"label": name.strip(), "uri": uri}
            for name, uri in zip(as_list(relations["Similar Relations"]), as_list(relations["Relation_uris_with_Namespace"]))
        ],
        "head": {"uri": head_uri, "label": label(head_uri)},
        "sparql": (
            f"PREFIX nfdicore: <{NFDICORE}>\n\n"
            "SELECT ?tailEntity\n"
            "WHERE {\n"
            f"  <{head_uri}> nfdicore:relatedProject ?tailEntity .\n"
            "}"
        ),
        "tripleCount": len(triples),
        "headTripleCount": len(head_triples),
        "projects": projects,
        "context": [s.strip() for s in str(with_kg["Context"]).split(";") if s.strip()],
        "groundTruth": [s.strip() for s in str(with_kg["Ground Truth"]).split(";") if s.strip()],
        "answerWithKg": " ".join(str(with_kg["answer_text"]).split()),
        "answerWithoutKg": " ".join(str(without_kg["answer_text"]).strip(" '").split()),
        "scores": {
            "withKg": {"rouge1": with_kg["ROUGE-1-f"], "sbert": with_kg["SBERT-Similarity"]},
            "withoutKg": {"rouge1": without_kg["ROUGE-1-f"], "sbert": without_kg["SBERT-Similarity"]},
        },
        "second": {
            "question": SECOND,
            "groundTruth": str(second_kg["Ground Truth"]).split("<")[0].strip(),
            "answerWithKg": " ".join(str(second_kg["answer_text"]).split()),
            "answerWithoutKg": " ".join(str(second_no["answer_text"]).strip(" '").split()),
            "rouge1WithKg": second_kg["ROUGE-1-f"],
            "rouge1WithoutKg": second_no["ROUGE-1-f"],
        },
        "multiHop": multi_hop(repo, outputs, graph, label),
        "meanRouge1WithKg": mean_rouge_kg,
        "questionCount": int(all_kg["Competency Question"].notna().sum()),
    }
    out.write_text(
        "// Generated by demos-src/kgmistral/extract.py from KGMistral/outputs and the knowledge graph. Do not edit.\n"
        f"export const DATA = {json.dumps(data, ensure_ascii=False, indent=2, default=float)};\n",
        encoding="utf-8",
    )
    print(f"{len(projects)} projects, {len(triples)} triples -> {out}")


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
