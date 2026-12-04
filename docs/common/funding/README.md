# Riddle Quest business and funding plans

The current investor and partner plan targets **£10,000 in monthly business revenue**. It reflects the commercial release position checked on 4 December 2026 and separates verified evidence from proposed audience, monetisation and spending assumptions.

## Current plan

- [Editable business plan](business-plan-2026-12-04.docx)
- [Business plan source](business-plan-2026-12-04.md)
- [Editable financial workbook](business-plan-financial-model-2026-12-04.xlsx)
- [Twelve month financial scenarios](business-plan-financial-model-2026-12-04.csv)
- [Document and model generator](build-business-plan-2026-12-04.py)
- [Editable workbook generator](build-business-plan-financial-model-2026-12-04.mjs)

The model uses company net receipts after platform/payment deductions, indirect taxes and refunds, before operating costs. It is not a prediction of demand or an accounting revenue policy. The target case reaches £10,000 in month 12 with 50,000 monthly active channel users; these are summed channel counts, not deduplicated people. Purchases and advertising remain subject to the relevant platform contracts and supported integrations.

The illustrative £35,000 opening cash balance is a provisional working-capital assumption, not an agreed investment ask or verified available cash. The model assumes a one-month payout delay and no unawarded funding. The proposed £17,500 first-quarter validation commitment and conditional further £17,500 are an alternative financing discussion; they do not silently change the model's full opening-cash assumption. Actual liabilities, invoices, staffing costs and company cash must be reconciled before fundraising.

The plan includes channel experiment caps, first-quarter use of funds, contribution-based acquisition decisions and the earned distribution needed to reach the target. It records the commercial declines and the finite content catalogue alongside verified releases. Early cohorts support learning; they do not prove payer conversion or a repeatable acquisition engine.

The workbook has **Summary**, **Assumptions** and **Forecast** sheets. It recalculates the selected case and advertising/payout sensitivities. The baseline agrees with the CSV; inputs are planning assumptions until replaced with verified actuals. Changing a CSV cell alone does not recalculate other values.

To regenerate the DOCX, Markdown and CSV, run the generator with `python-docx` from the Codex workspace runtime. The source is deliberately dated; do not overwrite later business-plan editions. After changes, render the DOCX with the documents skill and inspect every page. Update shared assumptions consistently in the document generator and workbook source when revising the plan.

To regenerate the editable XLSX, run `build-business-plan-financial-model-2026-12-04.mjs` with the Codex primary runtime’s bundled Node. It resolves the spreadsheet dependencies from that runtime and writes the workbook beside the generator; `CODEX_SPREADSHEET_RUNTIME` and `RIDDLE_QUEST_WORKBOOK_OUTPUT` can override those locations. Review the generated calculation and preview evidence before distributing an updated workbook.

## Historical May 2026 funding pack

These materials preserve the earlier pre-launch proposal. They are superseded by the current commercial plan and must not be sent as current evidence without revision.

**Budget correction:** the nine cost lines in `budget-and-runway.csv` total **£27,500**, including £3,000 contingency. Its stated £24,500 total and ask omit that contingency. The figures were planning estimates, not actual spend, committed finance or verified runway. The historic pack also mixed a 90-day sprint with a six-month spend schedule.

- [One-page summary](one-page-summary.md)
- [Pitch deck outline](pitch-deck-outline.md)
- [Historical budget](budget-and-runway.csv)
- [Grant application checklist](grant-application-checklist.md)
- [Publisher outreach materials](publisher-outreach.md)
- [Beta validation plan](beta-validation-plan.md)
- [Pitch video script](two-minute-pitch-video-script.md)
- [Outreach tracker](outreach-tracker.csv)
- [Ninety day execution plan](90-day-execution-plan.md)

No completed planning checkbox, draft application or outreach row establishes a submitted application, funding award, signed agreement or player traction. Recheck current programme terms and the actual company eligibility before using any historic funding route.
