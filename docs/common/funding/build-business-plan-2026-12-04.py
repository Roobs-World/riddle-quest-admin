"""Rebuild the dated business plan and transparent scenario CSV with python-docx."""
from pathlib import Path
from decimal import Decimal, ROUND_HALF_UP
import csv
import math
import re
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.opc.constants import RELATIONSHIP_TYPE as RT

ROOT = Path(__file__).resolve().parent
STEM = "business-plan-2026-12-04"

def money(value):
    return float(Decimal(str(value)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))

def gbp(value, decimals=0):
    rounded = Decimal(str(abs(value))).quantize(Decimal("1") if decimals == 0 else Decimal("0.01"), rounding=ROUND_HALF_UP)
    return ("-" if value < 0 else "") + f"£{rounded:,.{decimals}f}"

MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
SPEND = [0, 250, 500, 750, 1000, 1250, 1500, 1750, 2000, 2250, 2500, 3000]
ONEOFF = [3000, 1500, 500] + [0] * 9
SCENARIOS = {
    "Cautious": {"mau": [300, 600, 1200, 2000, 3200, 4800, 6500, 8500, 10500, 12500, 14000, 15000], "conversion": .01, "payer_value": 7, "ads": 12, "rpm": 3},
    "Target": {"mau": [500, 1500, 3000, 5000, 8000, 12000, 18000, 25000, 32000, 40000, 45000, 50000], "conversion": .02, "payer_value": 10, "ads": 25, "rpm": 8},
    "Stronger": {"mau": [750, 2500, 5000, 9000, 14000, 20000, 28000, 36000, 45000, 55000, 65000, 75000], "conversion": .03, "payer_value": 12, "ads": 35, "rpm": 12},
}
ROWS = []
for name, a in SCENARIOS.items():
    balance, previous_revenue = 35000, 0
    for i, mau in enumerate(a["mau"]):
        purchase_users, ad_users = mau * .6, mau * .4
        purchase_revenue = money(purchase_users * a["conversion"] * a["payer_value"])
        ad_revenue = money(ad_users * a["ads"] * a["rpm"] / 1000)
        revenue = money(purchase_revenue + ad_revenue)
        fixed_costs, variable_cost = 3250, money(mau * .005)
        costs = money(fixed_costs + variable_cost + SPEND[i] + ONEOFF[i])
        cash_change = money(previous_revenue - costs)
        ROWS.append(dict(scenario=name, month=f"2027-{i+1:02}", channel_mau=mau,
                         purchase_eligible_mau=purchase_users, payer_conversion=a["conversion"],
                         net_receipts_per_payer_gbp=a["payer_value"], purchase_net_receipts_gbp=purchase_revenue,
                         ad_eligible_mau=ad_users, impressions_per_ad_user=a["ads"], net_publisher_rpm_gbp=a["rpm"],
                         ad_net_receipts_gbp=ad_revenue, total_net_receipts_gbp=revenue,
                         collected_cash_gbp=previous_revenue, fixed_operating_costs_gbp=fixed_costs,
                         variable_service_costs_gbp=variable_cost, acquisition_budget_gbp=SPEND[i],
                         one_off_costs_gbp=ONEOFF[i], total_cash_costs_gbp=costs,
                         operating_surplus_gbp=money(revenue-costs), cash_change_gbp=cash_change,
                         opening_cash_gbp=balance, closing_cash_gbp=money(balance+cash_change)))
        balance = money(balance + cash_change)
        previous_revenue = revenue

def group(name):
    return [r for r in ROWS if r["scenario"] == name]

def totals(name):
    rows = group(name)
    return dict(revenue=sum(r["total_net_receipts_gbp"] for r in rows), costs=sum(r["total_cash_costs_gbp"] for r in rows),
                collections=sum(r["collected_cash_gbp"] for r in rows), final=rows[-1]["closing_cash_gbp"],
                peak_need=35000-min(r["closing_cash_gbp"] for r in rows), dec=rows[-1]["total_net_receipts_gbp"])

for r in ROWS:
    assert money(r["purchase_net_receipts_gbp"]+r["ad_net_receipts_gbp"]) == r["total_net_receipts_gbp"]
    assert money(r["opening_cash_gbp"]+r["cash_change_gbp"]) == r["closing_cash_gbp"]
assert group("Target")[-1]["total_net_receipts_gbp"] == 10000
BASE = totals("Target")
CAUTIOUS = totals("Cautious")
STRONG = totals("Stronger")

PAGES = []
def page(title):
    p = {"title": title, "blocks": []}
    PAGES.append(p)
    return p["blocks"]
def p(blocks, text): blocks.append(("p", text))
def h(blocks, text): blocks.append(("h", text))
def table(blocks, headers, rows, widths): blocks.append(("table", headers, rows, widths))
def bullets(blocks, items): blocks.append(("bullets", items))

b = page("Riddle Quest business plan")
p(b, "Investor and business partner edition")
p(b, "ROOBS WORLD LIMITED  |  4 December 2026")
h(b, "The commercial objective")
p(b, "Riddle Quest aims to reach £10,000 in monthly business revenue by building a repeat audience for its riddle and word game. This plan sets out a proposed route to that objective, the commercial evidence still needed and the capital required under explicit planning assumptions. The target is business revenue, not the founder’s salary or profit.")
p(b, "The product has moved beyond pre-launch preparation. Four regular releases are publicly available: Jest, itch.io, the standalone web game and GamePix. Playgama also hosts a public qualification sandbox. The wider release tracker covers 53 destinations, including private builds, applications and declined opportunities; it does not represent 53 commercial distribution agreements. [1]")
p(b, "The next investment case is commercial validation. Existing distribution gives the business places to learn about retention, paying behaviour and partner economics. It does not yet demonstrate repeatable demand. Jest reported zero product and subscription sales and zero developer payments at the 4 December check; revenue for other channels remains unavailable. There is no verified consolidated MAU, retention, acquisition cost or lifetime value. [2]")
h(b, "The proposed route")
p(b, "Prioritise the live channels, complete near-ready submissions where the owner can satisfy the remaining requirements, and improve the experience in response to measured player behaviour. Increase acquisition spending only when retained contribution supports it. Maintain platform expansion as a source of distribution, with explicit limits on the time spent on blocked or declined destinations.")
p(b, "The illustrative target case reaches £10,000 in month 12 at 50,000 monthly active channel users, with £6,000 from purchases and £4,000 from approved advertising. These are required-scale assumptions, not a prediction of demand. The model suggests £35,000 of opening working capital for this path, subject to actual liabilities, quotes and receipts. No investment terms, funding award or valuation are assumed.")
h(b, "The partner proposition")
p(b, "Seek a publishing or investment partner who can help demonstrate audience quality, improve commercial execution and open accountable distribution. A staged agreement tied to 90-day evidence is more credible than financing every outstanding platform at once. The business should retain clear ownership of its IP and negotiate marketing obligations, reporting and recoupment before accepting any offer.")

b = page("The product and its audience")
p(b, "Riddle Quest gives players a riddle before they make a word guess, then uses colour feedback to help them deduce the answer. Classic progression and a Daily Challenge support both longer play and a daily habit. Coins, hints, extra attempts and skips support the game loop; online editions add profiles, achievements, leaderboards and live Race to 10 challenges. Features and commercial services vary by platform. [1]")
p(b, "Self-contained editions carry 180 Classic riddles and 16 locales. Jest is English-only, and its published feature description records 61 achievements. Local editions do not imply a universal account, cloud save or multiplayer service. This variation should be made clear in each store listing and partner pitch. [1]")
h(b, "Who the business should serve first")
p(b, "The initial audience hypothesis is adults who already enjoy daily word puzzles, riddles and short browser games. The earlier funding pack proposed ages 18–45; that is a recruitment hypothesis, not an observed demographic. Recruit by puzzle interest and behaviour before narrowing the audience through unsupported assumptions about age or spending.")
p(b, "The main player need is an enjoyable, understandable puzzle that is easy to start and gives a reason to return. The commercial buyer on a distribution platform is different: a publisher needs a dependable game, appropriate monetisation, measurable engagement and economical support. The pitch must satisfy both groups.")
table(b, ["Alternative", "Established appeal", "Riddle Quest response"], [
    ["Wordle", "A daily word puzzle, colour feedback and social comparison.", "Show the riddle, progression and optional race experience clearly."],
    ["Ryddle", "Daily riddle, one-word answer, hints, streaks and an archive.", "Compete on execution and breadth of play; riddle-first guessing is not unique."],
    ["Other free puzzle games", "Immediate play and abundant choice at little or no cost.", "Reduce first-session friction and prove repeat visits before increasing spend."],
], [1.15, 2.35, 3.0])
p(b, "Wordle and Ryddle are direct product references, not financial comparables. Neither their revenue nor their audience is assumed in this plan. Riddle Quest’s proposed advantage is the combined experience of riddle solving, progression and competition, subject to evidence that players value it. [3, 4]")
h(b, "Product priorities")
p(b, "Focus early work on comprehension of the first riddle, fair hint value, readable mobile controls, content quality and a clear reason to return. New content needs editorial review and a verified rights trail. Do not add monetisation pressure that harms completion or retention.")

b = page("Release position and commercial evidence")
table(b, ["Channel group", "Verified position on 4 December", "Commercial next step"], [
    ["Jest", "Public game; zero reported product and subscription sales and developer payments at the latest check.", "Measure cohorts and offer conversion; reconcile provider statements."],
    ["Web and itch.io", "Public releases. Web checkout reached live Stripe Checkout in the recorded review.", "Verify actual settlement and refunds; measure eligible purchases."],
    ["GamePix", "Public listing and hosted artifact verified. Provider approved it on 2 December.", "Observe the initial limited rollout and obtain actual traffic and earnings."],
    ["Playgama", "Public qualification sandbox; catalog submission remains unavailable.", "Finish the required qualification through the provider’s process."],
    ["Remaining destinations", "PlayKovo was submitted on 4 December and awaits moderation. Other destinations are pending, private, unverified, not submitted or declined.", "Resolve specific gates and maintain evidence; do not count approvals early."],
], [1.15, 2.85, 2.5])
p(b, "GamePix described an initial limited-channel period of 7–14 days before wider distribution. This is the provider’s stated process, not a guaranteed audience or rollout date. Its shop is disabled pending approved billing. The Playgama sandbox is separately labelled because it is not catalog approval. [1]")
h(b, "What the evidence supports")
p(b, "The project has built and delivered a functioning product across multiple environments. The public release and provider checks support technical delivery, not market validation. Sandbox purchases establish payment handling, grants and persistence; they do not establish willingness to pay. Tiny qualification samples and web request totals should not be presented as traction.")
p(b, "Jest’s 4 December API observation reports zero sales and developer payments; this is a dated platform observation, not a company-wide financial statement. Provider activity fields have different definitions and must not be added together to manufacture an audience total. Other-channel revenue remains unverified, rather than being assumed to be zero. [2]")
h(b, "Evidence required for investment")
bullets(b, ["Weekly channel-level active users, first-puzzle completion and returning-user cohorts, with definitions and sample sizes.", "D1, D7 and D30 retention, acquisition source and country or device breakdown where legitimately available.", "Payers, purchase frequency, refunds, net receipts and payout reconciliation for each enabled commercial channel.", "A consistent record of acquisition spend, attributable new players and their retained contribution."])

b = page("Distribution and audience growth")
p(b, "Operate two connected workstreams: improve the live game and finish justified distribution opportunities. The priority order is based on commercial learning and the effort needed to unblock a destination. A growing release count is useful only when it produces players or reduces a meaningful commercial risk.")
table(b, ["Priority", "Work", "Release or spending condition"], [
    ["First", "Jest, standalone web, itch.io and GamePix: verify listing, return journey, reporting and supported monetisation.", "Current provider access, reconciled receipts and observable player behaviour."],
    ["Next", "Track PlayKovo moderation and its requested partner-site distribution; progress Playgama qualification and other justified submissions.", "Owner declarations, provider approval and exact artifact verification."],
    ["Conditional", "Reddit, Facebook and Android; other approval-gated or large integration work.", "Resolve platform permissions or account restrictions before further major effort."],
    ["Review", "Declined or poor-fit destinations, including the CrazyGames quality decline.", "Address the stated issue or demonstrate a substantive product change before resubmission."],
], [0.8, 3.1, 2.6])
h(b, "Acquire players through measurable experiments")
p(b, "Use partner discovery, platform featuring where offered, search-friendly public pages and founder-led puzzle content as the initial earned distribution routes. Invite relevant puzzle communities through their permitted channels. Give every campaign a consistent destination and source identifier. The founder should approve campaign budgets and outreach, with clear spending limits.")
p(b, "The model’s acquisition budget rises from £0 to £3,000 per month. It does not buy the forecast audience by itself. For example, at an illustrative £1 cost per newly acquired player, £3,000 buys 3,000 new players; if only 500 return from that cohort the next month, those are separate quantities. Reaching 50,000 monthly channel users would therefore depend heavily on retained users and earned or partner distribution. Neither distribution volume nor that acquisition price is verified.")
h(b, "Experiment gates")
p(b, "Start with 100–300 recruited players per meaningful cohort where feasible. Record first-riddle completion and D1/D7 return before interpreting paid conversion. A practical initial improvement target is 70% first-riddle completion, 25% D1 and 10% D7 retention; these are internal decision thresholds, not industry benchmarks or achieved results. Revisit them after enough observations to understand confidence and channel differences.")
p(b, "Cap the first paid experiment at £250. Expand only when attribution works and observed 90-day net contribution per acquired user covers acquisition cost with a proposed 30% buffer. Do not infer lifetime value from a short cohort. Pause spending when evidence is insufficient, retention falls or receipts cannot be reconciled.")

b = page("The route to 10000 pounds a month")
p(b, "For this plan, revenue means company net receipts after the platform’s share, payment costs, indirect taxes, refunds and chargebacks, before operating costs. It is neither consumer checkout value nor accounting profit. The accountant must confirm the statutory gross-versus-net recognition policy. USD platform receipts must be converted using actual settlement rates.")
p(b, "Monthly active channel users means the sum of channel-level MAU, not unique people across the whole game. The model allocates 60% of that activity to purchase-enabled channels and 40% to approved ad-supported channels. A person may appear on more than one channel. These allocations are planning assumptions and must be replaced by observed eligible activity.")
table(b, ["Monthly assumption", "Cautious", "Target", "Stronger"], [
    ["Purchase-channel payer conversion", "1%", "2%", "3%"],
    ["Net receipts per monthly payer", "£7", "£10", "£12"],
    ["Ad impressions per eligible user", "12", "25", "35"],
    ["Publisher net receipts per 1000 impressions", "£3", "£8", "£12"],
    ["Net receipts per channel-active user", "£0.0564", "£0.2000", "£0.3840"],
    ["Channel MAU needed for £10000", "177,305", "50,000", "26,042"],
], [3.2, 1.1, 1.1, 1.1])
p(b, "In the target case, 30,000 purchase-eligible monthly users at 2% conversion produce 600 payers. At £10 retained receipts per payer, purchases contribute £6,000. A further 20,000 ad-eligible channel users at 25 impressions each produce 500,000 impressions. At £8 publisher net receipts per thousand, advertising contributes £4,000. All monetisation inputs are unproven assumptions.")
h(b, "Commercial constraints")
p(b, "Jest currently describes developer shares of 70% or 90% of net purchase revenue according to acquisition attribution; those percentages are not shares of the checkout price. It prohibits third-party ad monetisation. GamePix currently advertises a 50% net revenue share, subject to the accepted agreement. itch.io allows a configurable platform share, with payment fees separately deducted. These facts do not validate the assumed receipts per payer or ad RPM. [5–7]")
p(b, "Advertising revenue is conditional on an approved, supported implementation and commercial terms on eligible channels. It is not a permission to add ads to restricted builds. If advertising contributes nothing, the target purchase assumptions require about 83,334 channel-active users at the same 60% purchase allocation to reach £10,000. If purchases contribute nothing, the target ad assumptions require 125,000 channel-active users at the 40% allocation.")

b = page("Twelve month target cash model")
p(b, "January to December 2027 is the proposed planning period, not an agreed deadline or a forecast of proven demand. The illustration assumes £35,000 cash is available on 1 January, no other financing, and a one-month lag between earned net receipts and collection. Opening cash and payout terms have not been established. Tables round to whole pounds; the CSV retains pence for all three scenarios.")
table(b, ["2027", "Channel MAU", "Net receipts", "Cash collected", "Cash costs", "Closing cash"], [
    [MONTHS[i], f"{r['channel_mau']:,}", gbp(r["total_net_receipts_gbp"]), gbp(r["collected_cash_gbp"]), gbp(r["total_cash_costs_gbp"]), gbp(r["closing_cash_gbp"])]
    for i, r in enumerate(group("Target"))
], [.55, 1.05, 1.2, 1.2, 1.2, 1.3])
p(b, f"The target path earns {gbp(BASE['revenue'])} in annual net receipts against {gbp(BASE['costs'])} in modeled cash costs. It therefore records a modeled operating deficit of {gbp(BASE['costs']-BASE['revenue'])}. Cash collected is {gbp(BASE['collections'])}, with December’s £10,000 assumed to arrive in January 2028. Year-end cash is {gbp(BASE['final'])}. The largest cumulative cash requirement is {gbp(BASE['peak_need'])}, before a buffer.")
p(b, "December’s £10,000 receipts less £6,500 costs yield a modeled £3,500 operating surplus. This is not distributable profit or personal income: corporation tax, accounting adjustments and existing liabilities are outside the illustration. Receipts arriving later than assumed would increase working-capital needs.")
h(b, "How the spreadsheet values are calculated")
p(b, "Purchase receipts are eligible MAU multiplied by payer conversion and retained receipts per payer. Advertising receipts are eligible MAU multiplied by impressions per user and publisher net RPM, divided by 1,000. Costs combine the fixed monthly budget, a variable service allowance, acquisition and one-off work. Closing cash equals opening cash plus the previous month’s receipts minus current cash costs. No unawarded grants, ad credits or unsigned licensing deals appear as cash.")

b = page("Costs and financing")
table(b, ["Proposed cost", "Planning basis", "Year one"], [
    ["Founder remuneration cash budget", "£2,000 per month including any associated employer cost; not current salary or take-home pay.", "£24,000"],
    ["Content and player support", "£750 per month for limited external help; obtain quotes and define capacity.", "£9,000"],
    ["Administration and professional support", "£200 per month; bookkeeping and routine business overhead.", "£2,400"],
    ["Hosting and technical services", "£300 per month plus £0.005 per monthly channel user; replace with invoices and measured usage.", gbp(3600+sum(r["variable_service_costs_gbp"] for r in group("Target")))],
    ["Acquisition experiments", "£0 to £3,000 per month, released only after commercial gates.", gbp(sum(SPEND))],
    ["Initial product and commercial work", "£3,000 in January, £1,500 in February and £500 in March for scoped polish, accessibility, assets and commercial setup.", "£5,000"],
    ["Target case cash costs", "Proposed cash expenditure; no historical spend implied.", gbp(BASE["costs"])],
], [1.65, 3.65, 1.2])
p(b, f"An illustrative £35,000 opening-capital envelope covers the target case peak cash requirement of {gbp(BASE['peak_need'])}, leaving approximately {gbp(35000-BASE['peak_need'])} at its lowest point. It is a provisional financing calculation, not the owner’s agreed investment ask. Replace opening cash, unpaid invoices, taxes, debt, payroll obligations and supplier quotes before proposing a round.")
p(b, "The £35,000 envelope is sensitive to unproven revenue and payout assumptions. With the same target audience and costs but no advertising receipts, annual receipts fall to £28,800, year-end cash falls to -£4,150 and peak funding required rises to £39,150 before a buffer. A two-month payout delay instead of one leaves only £125 at the target case’s lowest cash point, requiring £34,875 before a buffer.")
p(b, "Consider staged finance against 90-day evidence, with enough committed cash before costs fall due. Add proposed publishing recoupment or revenue-share terms to the model before agreeing a deal. The illustration assumes the full cash envelope is available from the start.")
h(b, "The earlier budget needs correction")
p(b, "The historical May pack’s nine cost lines total £27,500 including contingency, not its stated £24,500. Those estimates were neither actual expenditure nor secured funding. This plan supersedes its pre-launch positioning with a separate 12-month commercial model.")
h(b, "Funding routes")
p(b, "Jest Fund II lists up to US$5,000 in Explore advertising credits and a 15 December 2026 deadline. Credits are not cash income; check existing applications and terms first. A strategic publisher or small investment round may fit this stage. UK prototype grants cannot be assumed available for an already-launched game. [8, 9]")

b = page("Execution and operating plan")
table(b, ["Period", "Work and responsibility", "Evidence or decision"], [
    ["December 2026", "Founder: reconcile access, company filings, platform receipts and infrastructure billing; finish justified pending declarations. Review Jest Fund terms before its deadline.", "Current cash and liability schedule; up-to-date release evidence; no unverified funding claim."],
    ["Days 1 to 30", "Founder with scoped specialist help: improve first-session clarity, establish consent-aware channel reporting, recruit the first meaningful cohorts.", "Baseline completion, return and purchase data; reporting reconciles to the provider."],
    ["Days 31 to 60", "Run bounded content, onboarding and offer experiments. Complete near-ready distribution work and collect feedback.", "Repeatable measurement; enough observations to distinguish a promising change from noise."],
    ["Days 61 to 90", "Review retained contribution, actual costs and partner results; prepare a concise investor or publisher evidence pack.", "Decide to scale, revise the offer or reduce spending. Negotiate from evidence."],
    ["Months 4 to 6", "Increase only the channels that meet contribution and experience gates; maintain a regular content and support cadence.", "Target case reaches £2,400 monthly receipts in June; reforecast if the path is unsupported."],
    ["Months 7 to 12", "Expand verified distribution and acquisition with working-capital monitoring.", "Target case reaches £10,000 monthly receipts in December; demonstrate repeatability before calling it sustainable."],
], [.95, 3.2, 2.35])
h(b, "Operating responsibilities")
p(b, "The founder owns product priorities, releases, partner decisions and the cash forecast. The staffing plan is founder-led; no employee count or committed contractor capacity is assumed. Use defined external assignments for content, accessibility, design or accounting, with acceptance criteria and costs agreed in advance. Avoid increasing permanent commitments before revenue supports them.")
p(b, "The existing shared game and platform adapters reduce duplication, but each release still requires its own supported APIs and provider evidence. Monitor incidents through the existing Sentry worker and use provider reports and simple financial records for commercial reporting. This plan does not require an admin or monitoring website.")
p(b, "Maintain server-authoritative identity, purchase grants and rewards where online services exist. Preserve provider-specific restrictions, local-only editions and supported languages. Keep human editorial review, rights documentation, user support and a clear incident owner as the game grows.")

b = page("Sensitivity and the investment decision")
table(b, ["2027 outcome", "Cautious", "Target", "Stronger"], [
    ["December channel MAU", "15,000", "50,000", "75,000"],
    ["December net receipts", gbp(CAUTIOUS["dec"]), gbp(BASE["dec"]), gbp(STRONG["dec"])],
    ["Annual net receipts", gbp(CAUTIOUS["revenue"]), gbp(BASE["revenue"]), gbp(STRONG["revenue"])],
    ["Annual cash costs", gbp(CAUTIOUS["costs"]), gbp(BASE["costs"]), gbp(STRONG["costs"])],
    ["Year-end cash with £35000 opening", gbp(CAUTIOUS["final"]), gbp(BASE["final"]), gbp(STRONG["final"])],
    ["Peak cash requirement before buffer", gbp(CAUTIOUS["peak_need"]), gbp(BASE["peak_need"]), gbp(STRONG["peak_need"])],
], [3.0, 1.17, 1.17, 1.16])
p(b, "The cautious case uses weaker audience growth and monetisation while retaining the scheduled expenditure, exposing the downside of continuing to spend without evidence. Negative closing cash is an unfunded requirement, not permission to overdraw. In practice, cut discretionary acquisition and contractor commitments, protect service continuity, and secure finance or revise scope before that point. Stronger demand may also require support and hosting beyond the modeled allowances.")
h(b, "Principal risks and responses")
bullets(b, ["Weak retention or conversion: prioritise first-session comprehension and repeat use; stop paid expansion until measured contribution improves.", "Platform dependence: preserve direct web distribution, export permitted reporting and review every exclusivity, termination and recoupment clause.", "Unavailable advertising or low yield: keep ad income conditional; use the purchase-only sensitivity and revise the target scale.", "Cash and operational interruptions: reconcile billing, payout lags and liabilities weekly during validation; maintain a separate liquidity buffer.", "Content, IP or compliance gaps: maintain a rights register, age-appropriate presentation, privacy records and professional accounting advice.", "Founder capacity: limit simultaneous major integrations and contract only specific work with clear deliverables."])
h(b, "A proposed partner discussion")
p(b, "Invite a partner to review the product, current channel evidence and the 90-day validation programme. Seek a defined contribution in distribution, acquisition expertise or capital, with measurable deliverables and access to performance data. Compare a small equity investment with a publishing advance using actual dilution, recoupment and rights terms. No valuation, equity percentage, guaranteed return or signed commitment is represented here.")
p(b, "Before increasing long-term commitments, require sustained £10,000 monthly receipts over at least three consecutive months, provider settlement reconciliation and positive contribution after the costs needed to serve and acquire those players. Revenue alone does not establish a profitable or durable business.")

b = page("Sources and investment diligence")
h(b, "Company and transaction readiness")
p(b, "ROOBS WORLD LIMITED, company number 15560227, is an active UK private limited company incorporated on 13 March 2024. Companies House lists accounts to 31 March 2026 as due on 31 December 2026. The next confirmation-statement filing deadline is 26 March 2027. Active status does not establish PAYE eligibility, available cash or ownership of every asset. [10]")
p(b, "Before sharing an investment offer, assemble current management accounts and bank balances; liabilities and tax obligations; cap table and authority to issue shares; contractor and IP assignments; asset licences; platform contracts; privacy records; and a channel-by-channel receipt reconciliation. Confirm payroll, funding eligibility and any past subsidies. Prepare a forecast using actual invoices, settlement terms and proposed partner terms.")
h(b, "Primary sources checked on 4 December 2026")
sources = [
    ("1", "Canonical release tracker and provider evidence", "https://roobsworld.com/deployment-progress.html", "53 destinations and separately recorded public releases, submissions and blockers. Project content and release facts are also recorded in the canonical repository."),
    ("2", "Jest official API observation", "https://github.com/Roobs-World/riddle-quest-admin/blob/release-progress/docs/common/releases/evidence/jest-metrics-2026-12-04.json", "4 December 2026 at 10:30:36 UTC: product and subscription sales, developer payments and active subscriptions reported zero; no earnings statements. Other-channel financial records remain incomplete."),
    ("3", "Wordle official experience and Discord FAQ", "https://support-apps.discord.com/hc/en-us/articles/31598005086359-Wordle-FAQ", "Daily word puzzle mechanics and social distribution."),
    ("4", "Ryddle official game", "https://ryddle.io/", "Daily riddle, word answer, hints, streaks and archive."),
    ("5", "Jest economics", "https://about.jest.com/economics/", "70% or 90% developer share of net purchase revenue; attribution and deductions matter."),
    ("6", "GamePix developer programme", "https://partners.gamepix.com/developers", "Current advertised 50% net revenue share; verify accepted terms."),
    ("7", "itch.io creator payment documentation", "https://itch.io/docs/creators/payments", "Configurable platform share and separate payment fees."),
    ("8", "Jest Fund II", "https://about.jest.com/fund/", "Explore advertising credits and application deadline; no award is assumed."),
    ("9", "UK Games Fund Prototype Fund", "https://www.ukgamesfund.com/prototype-fund/", "Eligibility, staged project funding and restrictions on already-launched projects."),
    ("10", "Companies House company register", "https://find-and-update.company-information.service.gov.uk/company/15560227", "Legal name, active status and filing dates."),
]
for number, title, url, note in sources:
    b.append(("source", number, title, url, note))
p(b, "All financial scenarios are proposed planning assumptions. They are not valuations, offers of securities, historic financial statements or evidence that the target will be achieved. The accompanying CSV and generator expose the calculations so assumptions can be replaced with verified commercial data.")

def add_hyperlink(paragraph, text, url):
    hyperlink = OxmlElement("w:hyperlink")
    hyperlink.set(qn("r:id"), paragraph.part.relate_to(url, RT.HYPERLINK, is_external=True))
    run = OxmlElement("w:r")
    rpr = OxmlElement("w:rPr")
    color = OxmlElement("w:color"); color.set(qn("w:val"), "174A70"); rpr.append(color)
    underline = OxmlElement("w:u"); underline.set(qn("w:val"), "single"); rpr.append(underline)
    run.append(rpr); t = OxmlElement("w:t"); t.text = text; run.append(t); hyperlink.append(run)
    paragraph._p.append(hyperlink)

def build_table(doc, headers, rows, widths):
    t = doc.add_table(rows=1, cols=len(headers))
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    t.autofit = False
    for i, width in enumerate(widths):
        t.columns[i].width = Inches(width)
    for i, label in enumerate(headers):
        t.rows[0].cells[i].text = label
    for row in rows:
        cells = t.add_row().cells
        for i, value in enumerate(row): cells[i].text = str(value)
    props = t._tbl.tblPr
    borders = OxmlElement("w:tblBorders")
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        el = OxmlElement(f"w:{edge}"); el.set(qn("w:val"), "single"); el.set(qn("w:sz"), "4"); el.set(qn("w:color"), "D9D9D9"); borders.append(el)
    props.append(borders)
    margins = OxmlElement("w:tblCellMar")
    for edge, size in (("top",90),("left",100),("bottom",90),("right",100)):
        el=OxmlElement(f"w:{edge}"); el.set(qn("w:w"),str(size)); el.set(qn("w:type"),"dxa"); margins.append(el)
    props.append(margins)
    repeat = OxmlElement("w:tblHeader"); t.rows[0]._tr.get_or_add_trPr().append(repeat)
    for ri, row in enumerate(t.rows):
        no_split = OxmlElement("w:cantSplit"); row._tr.get_or_add_trPr().append(no_split)
        for ci, cell in enumerate(row.cells):
            cell.width = Inches(widths[ci]); cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
            shading=OxmlElement("w:shd"); shading.set(qn("w:fill"), "EAF0F5" if ri==0 else "FFFFFF"); cell._tc.get_or_add_tcPr().append(shading)
            for para in cell.paragraphs:
                para.paragraph_format.space_after=Pt(0)
                para.paragraph_format.space_before=Pt(0)
                para.paragraph_format.line_spacing=1.05
                if (len(headers) >=4 and ci>0) or (headers[ci] == "Year one"):
                    para.alignment=WD_ALIGN_PARAGRAPH.RIGHT
                for run in para.runs:
                    run.font.size=Pt(10 if len(headers)<6 else 9.5)
                    run.bold=(ri==0)
    doc.add_paragraph().paragraph_format.space_after=Pt(1)

doc = Document()
section = doc.sections[0]
section.page_width=Inches(8.5); section.page_height=Inches(11)
section.top_margin=Inches(.68); section.bottom_margin=Inches(.65)
section.left_margin=Inches(1); section.right_margin=Inches(1)
normal=doc.styles["Normal"]; normal.font.name="Calibri"; normal.font.size=Pt(11)
normal.font.color.rgb=RGBColor(0,0,0)
normal.paragraph_format.space_after=Pt(8); normal.paragraph_format.line_spacing=1.06
normal.paragraph_format.widow_control=True
for sty,size in (("Title",27),("Heading 1",21),("Heading 2",13)):
    s=doc.styles[sty];s.font.name="Calibri";s.font.size=Pt(size);s.font.bold=True;s.font.color.rgb=RGBColor(0,0,0)
    s.paragraph_format.space_before=Pt(10 if sty=="Heading 2" else 0);s.paragraph_format.space_after=Pt(10)
    s.paragraph_format.keep_with_next=True
    ppr=s.element.get_or_add_pPr()
    for border in list(ppr.findall(qn("w:pBdr"))): ppr.remove(border)
doc.core_properties.title="Riddle Quest business plan"
doc.core_properties.subject="Investor and partner plan toward 10000 pounds in monthly business revenue"
doc.core_properties.author="Roobs World Limited"
doc.core_properties.keywords="Riddle Quest, business plan, financial scenarios"
footer=section.footer.paragraphs[0];footer.alignment=WD_ALIGN_PARAGRAPH.RIGHT
r=footer.add_run();r.font.size=Pt(9);r.font.color.rgb=RGBColor.from_string("666666")
field=OxmlElement("w:fldSimple");field.set(qn("w:instr"),"PAGE");r._r.addnext(field)
md=[]
for pi, pg in enumerate(PAGES):
    heading = doc.add_paragraph(pg["title"], "Title" if pi==0 else "Heading 1")
    if pi: heading.paragraph_format.page_break_before = True
    md.extend([("# " if pi==0 else "## ")+pg["title"], ""])
    for block in pg["blocks"]:
        kind=block[0]
        if kind=="p":
            doc.add_paragraph(block[1]);md.extend([block[1],""])
        elif kind=="h":
            doc.add_paragraph(block[1],"Heading 2");md.extend(["### "+block[1],""])
        elif kind=="bullets":
            for item in block[1]:
                para=doc.add_paragraph(item,"List Bullet");para.paragraph_format.space_after=Pt(5)
                md.append("- "+item)
            md.append("")
        elif kind=="table":
            _,headers,rows,widths=block
            build_table(doc,headers,rows,widths)
            md.extend(["| "+" | ".join(headers)+" |", "| "+" | ".join("---" for _ in headers)+" |"])
            md.extend("| "+" | ".join(str(v) for v in row)+" |" for row in rows);md.append("")
        elif kind=="source":
            _,number,title,url,note=block
            para=doc.add_paragraph();para.paragraph_format.space_after=Pt(6)
            para.add_run(f"[{number}] ")
            if url:add_hyperlink(para,title,url)
            else:para.add_run(title).bold=True
            para.add_run(". "+note)
            for run in para.runs:run.font.size=Pt(9.5)
            md.append(f"[{number}] "+(f"[{title}]({url})" if url else title)+". "+note+"\n")

with (ROOT / "business-plan-financial-model-2026-12-04.csv").open("w",newline="",encoding="utf-8") as f:
    writer=csv.DictWriter(f,fieldnames=list(ROWS[0]));writer.writeheader();writer.writerows(ROWS)
(ROOT / f"{STEM}.md").write_text("\n".join(md),encoding="utf-8")
doc.save(ROOT / f"{STEM}.docx")
print({name:totals(name) for name in SCENARIOS})
print(f"Authored {len(PAGES)} planned pages; {sum(len(re.findall(r'\b\w+\b', str(p))) for p in PAGES)} content tokens; CSV {len(ROWS)} monthly rows")
