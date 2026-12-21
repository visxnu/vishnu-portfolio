---
title: "DocuMind: answers from your PDFs, with the page to prove it"
project: documind
description: "A RAG assistant with hybrid BM25 and vector retrieval that cites the exact page and refuses when the answer is not in the document."
role: "Solo project · retrieval, evaluation, API"
pipeline:
  - step: "PDF upload"
    detail: "Split into chunks that keep their page numbers"
  - step: "Hybrid retrieval"
    detail: "BM25 keyword search plus vector search over Gemini embeddings (NumPy)"
  - step: "Rank fusion"
    detail: "Reciprocal Rank Fusion merges both result lists"
  - step: "Grounded answer"
    detail: "Gemini answers from retrieved text only, with page citations"
results:
  - value: "Page"
    label: "level citations on every answer"
  - value: "4"
    label: "metrics tracked: hit@k, MRR, accuracy, refusal rate"
  - value: "2"
    label: "retrieval methods fused, keyword and semantic"
---

## The problem

Document chatbots are easy to build and hard to trust. They answer confidently from text that is not in the document, and they rarely show where an answer came from.

## What I built

DocuMind answers questions over PDF documents and cites the page each answer comes from. When the document does not contain the answer, it says so instead of guessing.

Retrieval is hybrid. BM25 finds exact terms such as names and codes; vector search over Gemini embeddings finds passages with the same meaning in different words. The vector store is a small one I wrote in NumPy: normalised vectors, so cosine similarity is a single dot product. Reciprocal Rank Fusion merges the two lists so each method covers the other's blind spots. The service is built with FastAPI and packaged with Docker.

## How I measure it

An evaluation harness measures retrieval and answers separately: hit@k and MRR for whether the right passage was found and how high it ranked, accuracy for the answer, and refusal rate for questions the document cannot answer.
