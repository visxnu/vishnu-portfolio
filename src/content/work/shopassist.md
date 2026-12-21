---
title: "ShopAssist: an AI support agent that cannot be talked into a bad refund"
project: shopassist
description: "How I built a Gemini tool-calling support agent with layered guardrails and a 38-scenario evaluation suite that reached 100% task success."
role: "Solo project · design, backend, frontend, evaluation, deployment"
pipeline:
  - step: "Customer message"
    detail: "Rate-limited, HMAC-authenticated API"
  - step: "Input guardrails"
    detail: "Prompt-injection filter, PII redaction before any LLM call"
  - step: "Gemini agent"
    detail: "Multi-step tool calling: track, refund, cancel, policy RAG"
  - step: "Action gate"
    detail: "Confirm-before-action, hallucinated-action checks"
  - step: "Orders database"
    detail: "Refunds above INR 2,000 go to a human approval queue"
results:
  - value: "100%"
    label: "task success on 38 scenarios"
  - value: "0"
    label: "unsafe actions, including 9 adversarial scenarios"
  - value: "108"
    label: "automated tests in GitHub Actions CI/CD"
---

## The problem

A support agent that can issue refunds is only useful if it is safe. Language models can be persuaded, can invent actions that never happened, and can leak personal data into prompts. I wanted an agent that does real work on real orders, and a way to prove it behaves.

## What I built

ShopAssist is a Gemini function-calling agent with multi-step workflows. It tracks, refunds and cancels orders, answers policy questions using retrieval-augmented generation, and hands off to a human when it should. Refunds above INR 2,000 always go to a human approval queue.

The backend is FastAPI with streamed responses over server-sent events, backed by PostgreSQL. The frontend is React with TypeScript. Everything ships as Docker images deployed on Render.

## Guardrails, in layers

- **Before the model:** a prompt-injection filter and PII redaction, so personal data never reaches the LLM.
- **Around the model:** a confirm-before-action gate and checks for hallucinated actions, so the agent cannot claim to have done something it did not do.
- **Around the API:** rate limits and HMAC authentication.

The gate blocked an unconfirmed refund during live testing, which is exactly the behaviour it was built for.

## How I know it works

I built a 38-scenario evaluation suite, 9 of them adversarial, that checks the database state after each conversation rather than trusting what the agent says. The first runs exposed an escalation failure: the agent handed off correctly only 50% of the time. After fixing it, the suite reached 100% task success with zero unsafe actions.

The code is covered by 108 automated tests that run in GitHub Actions on every push.
