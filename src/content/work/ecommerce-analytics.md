---
title: "E-commerce analytics: the discounts that lost money"
project: ecommerce-analytics
description: "SQL and Python analysis of 10K+ orders that found loss-making 30% discounts and a lapsed segment holding 39% of revenue."
role: "Solo project · data cleaning, SQL analysis, recommendations"
pipeline:
  - step: "Raw orders"
    detail: "Simulated 2-year dataset, 10K+ orders, 6K customers"
  - step: "Cleaning"
    detail: "Python and Pandas"
  - step: "SQL analysis"
    detail: "9 queries with CTEs and window functions (LAG, NTILE, RANK)"
  - step: "Findings"
    detail: "Revenue trends, cohort retention, RFM segments"
  - step: "Recommendations"
    detail: "Discount cap and a win-back campaign"
results:
  - value: "30%"
    label: "discounts were loss-making, with no lift in units sold"
  - value: "39%"
    label: "of revenue held by a 25% segment that had stopped buying"
  - value: "9"
    label: "SQL queries using CTEs and window functions"
---

## The question

Where is this store's revenue really coming from, and which of its habits are costing it money?

## What I did

I cleaned a simulated two-year e-commerce dataset of more than 10,000 orders from 6,000 customers in Python with Pandas. Then I wrote nine SQL queries using CTEs and window functions (LAG, NTILE and RANK) to look at revenue trends, cohort retention and RFM segmentation.

## What I found

- **The deepest discounts lost money.** Orders with 30% discounts were loss-making, and they did not increase the number of units sold.
- **A valuable group had quietly left.** A segment of 25% of customers held 39% of revenue, and it had stopped buying.

## What I recommended

Cap discounts below the loss-making level, and run a win-back campaign aimed at the lapsed high-value segment.

## Note on the data

The dataset is simulated, so the findings show the method rather than a real company's results. The code for this project is not public yet.
