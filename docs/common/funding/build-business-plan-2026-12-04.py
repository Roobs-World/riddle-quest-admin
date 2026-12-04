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
h(b, "The investment case")
p(b, "We propose a 90-day commercial validation programme for Riddle Quest, a playable riddle and word game led by founder Craig Beswetherick. The objective is £10,000 in monthly business revenue. The immediate investment decision is whether players return and generate enough retained receipts to justify growth spending.")
p(b, "The product is publicly available on Jest, itch.io, the standalone web and GamePix, with a separate public Playgama qualification sandbox. The 53-destination release pipeline demonstrates delivery capacity, but only these four regular public releases are verified. It does not establish audience demand or 53 publishing agreements. [1]")
p(b, "Commercial traction is unproven. Jest reported zero product and subscription sales and developer payments at the 4 December check; other-channel revenue remains unavailable. CrazyGames declined on overall quality, and Armor Games judged the gameplay insufficiently engaging for its audience. Those decisions strengthen the case for measured product improvement before more acquisition spend. [1, 2]")
h(b, "The proposed commitment")
p(b, "A provisional first commitment of £17,500 would cover the target case’s £15,125 net cash requirement for January–March 2027 and a £2,375 cushion. A further £17,500 would be considered only against the day-90 evidence and a revised cash forecast. These are proposed terms for discussion, not secured finance or an agreed owner funding ask. Opening cash, current costs and liabilities must first be reconciled.")
p(b, "The annual illustration assumes the full £35,000 is available from January. It reaches £10,000 monthly net receipts in December at 50,000 active channel users: £6,000 from purchases and £4,000 from approved advertising. The audience, conversion and ad yield are unverified assumptions. Removing ad receipts raises peak cash needs to £39,150 before a buffer, so £35,000 is adequate only within the stated target conditions.")
h(b, "What would justify expansion")
p(b, "The first 90 days must produce reliable completion and return cohorts, reconciled transactions, usable acquisition attribution and evidence of a repeat distribution source. Early cohorts of 100–300 players can reveal usability and return problems; they cannot prove a 2% payer rate or a £10 retained monthly payer value. Investment should fund this learning and the required product work, with paid expansion conditional on observed contribution.")
p(b, "A focused angel or strategic publishing partner is the appropriate discussion at this stage. We seek capital and practical distribution or acquisition expertise, with defined reporting and commercial obligations. A £10,000 monthly revenue milestone alone does not support a venture-scale valuation or exit claim.")

b = page("The product and its audience")
p(b, "Riddle Quest gives players a riddle before they make a word guess, then uses colour feedback to help them deduce the answer. Classic progression and a Daily Challenge support both longer play and a daily habit. Coins, hints, extra attempts and skips support the game loop; online editions add profiles, achievements, leaderboards and live Race to 10 challenges. Features and commercial services vary by platform. [1]")
p(b, "Self-contained editions carry 180 Classic riddles in 16 locales. Their Daily rotation draws from the same 180 entries, so the catalogue is finite and does not provide 365 unique daily riddles per year. Jest is English-only and records 61 achievements. Local editions do not imply universal accounts, cloud saves or multiplayer. [1, 12]")
h(b, "Who the business should serve first")
p(b, "The initial audience hypothesis is adults who already enjoy daily word puzzles, riddles and short browser games. Recruit by puzzle interest and observed behaviour; an earlier proposed age range of 18–45 has not been validated. The product needs to earn repeat use in a market with abundant free alternatives.")
p(b, "The main player need is an enjoyable, understandable puzzle that is easy to start and gives a reason to return. The commercial buyer on a distribution platform is different: a publisher needs a dependable game, appropriate monetisation, measurable engagement and economical support. The pitch must satisfy both groups.")
table(b, ["Alternative", "Established appeal", "Riddle Quest response"], [
    ["Wordle", "A daily word puzzle, colour feedback and social comparison.", "Show the riddle, progression and optional race experience clearly."],
    ["Ryddle", "Daily riddle, one-word answer, hints, streaks and an archive.", "Compete on execution and breadth of play; riddle-first guessing is not unique."],
    ["Other free puzzle games", "Immediate play and abundant choice at little or no cost.", "Reduce first-session friction and prove repeat visits before increasing spend."],
], [1.15, 2.35, 3.0])
p(b, "These are product references, not financial comparables. The shared codebase and content catalogue are delivery assets, rather than a proven moat. Any durable advantage must come from content quality, a returning audience and permissioned community relationships that players value. [3, 4]")
h(b, "Offers and content capacity")
p(b, "Web packs were observed at £0.99–£19.99 on 30 November. Jest’s 26 November offer included six USD packs from $0.99 to $19.99 and $4.99 monthly Premium, with a 3,400-coin periodic grant. These dated offers need live rechecking. Measure editorial and translation hours per accepted riddle, support demand and correction backlog before promising a replenishment schedule within the £750 monthly content/support allowance. [1, 11]")

b = page("Release evidence and market feedback")
table(b, ["Channel group", "Verified position on 4 December", "Commercial next step"], [
    ["Jest", "Public game; zero reported product and subscription sales and developer payments at the latest check.", "Measure cohorts and offer conversion; reconcile provider statements."],
    ["Web and itch.io", "Public releases. Web checkout reached live Stripe Checkout in the recorded review.", "Verify actual settlement and refunds; measure eligible purchases."],
    ["GamePix", "Public listing and hosted artifact verified. Provider approved it on 2 December.", "Observe the initial limited rollout and obtain actual traffic and earnings."],
    ["Playgama", "Public qualification sandbox; catalog submission remains unavailable.", "Finish the required qualification through the provider’s process."],
    ["Remaining destinations", "PlayKovo was submitted on 4 December and awaits moderation. Other destinations are pending, private, unverified, not submitted or declined.", "Resolve specific gates and maintain evidence; do not count approvals early."],
], [1.15, 2.85, 2.5])
p(b, "GamePix described an initial limited-channel period of 7–14 days before wider distribution. This is the provider’s stated process, not a guaranteed audience or rollout date. Its shop is disabled pending approved billing. The Playgama sandbox is separately labelled because it is not catalog approval. [1]")
h(b, "What the evidence supports")
p(b, "CrazyGames declined the submitted game on 3 December because its overall quality fell below expectations. Armor Games declined on 1 December, describing the gameplay as too unengaging and casual for its audience. Neither response diagnoses a specific defect. Treat them as commercial counterevidence: observe first-session confusion, second-puzzle starts and later returns, then prioritise the changes that improve those measures. [1]")
p(b, "Jest’s 4 December API observation reports zero sales and developer payments; this is a dated platform observation, not a company-wide financial statement. Provider activity fields have different definitions and must not be added together to manufacture an audience total. Other-channel revenue remains unverified, rather than being assumed to be zero. [2]")
h(b, "Evidence required for investment")
bullets(b, ["First-puzzle completion, second-puzzle starts and D1/D7/D30 return by channel and acquisition cohort, with sample sizes and clear definitions.", "Unique payers, purchases, refunds, net receipts and cash settlements; exclude sandbox payments from commercial results.", "Attributable new players, campaign spend and 90-day contribution. Public page requests and tiny qualification samples are not audience traction."])

b = page("Channel priorities and acquisition experiments")
p(b, "Use Jest, web, itch.io and GamePix to learn from real players first. Track PlayKovo moderation and its requested partner distribution, and progress Playgama qualification. Resolve Reddit, Facebook and Android access or permission gates before assigning further major integration effort. Do not resubmit unchanged declined games.")
p(b, "The first-quarter acquisition allowance is £750: £250 in February and £500 in March. The following proposed experiments allocate that same allowance; they add no extra spend. Craig owns approvals, attribution and results. Quotes, campaign access and consent requirements must be confirmed before money is committed.")
table(b, ["Source and timing", "Cash cap", "Measure", "Stop or next decision"], [
    ["Jest acquisition campaign in February", "£250", "Attributed new players; first puzzle completion; D7 return; real transactions.", "Do not start without attribution. Stop at the cap; no automatic renewal."],
    ["One web puzzle-interest campaign in March", "£250", "Cost per activated new player; completion; D7 return and cohort receipts.", "Do not scale from clicks. Pause if completion or return is below the agreed learning gate."],
    ["One puzzle newsletter placement in March", "£250", "Tagged visits becoming players, later returns and receipts.", "Require a quote and tagged link. Do not repeat without attributable player evidence."],
    ["GamePix and itch.io discovery; founder puzzle posts", "£0 media", "New and returning channel users; source and referral data where available.", "Review weekly; no assumed featuring, audience volume or paid yield."],
], [1.75, .65, 2.0, 2.1])
h(b, "Separate learning from scaling")
p(b, "Recruit 100–300 players per initial cohort where feasible. Proposed learning thresholds are 70% first-puzzle completion, 25% D1 return and 10% D7 return: returning one or seven days after starting. These are internal starting points, not industry benchmarks or achieved results. Report uncertainty, compare like-for-like cohorts and revise unsuitable thresholds.")
p(b, "At an assumed 2% payer rate, 100–300 players produce only 2–6 payers. That is too little to establish payer value or stable conversion. Before substantial paid expansion, observe repeat cohorts, a materially larger real-purchase sample and settled receipts. A planning review point is at least 2,500 attributable players and 50 real payers across several weeks; even then, concentration, refunds and uncertainty must be reported.")
p(b, "Paid budgets are conditional experiment caps. Release later budgets only when measured 90-day contribution covers acquisition cost by at least 1.3 times and the product experience remains acceptable. Advertising credits, if awarded, should be recorded separately from cash spend so the apparent acquisition cost is not distorted.")

b = page("Audience requirements and acquisition economics")
p(b, "The 50,000-user target needs a distribution explanation. This table works backwards from monthly active users (MAU), summed across channels. It assumes 30% of the preceding month’s active channel users return, and uses £1 per paid new player only to illustrate volume. Neither assumption is measured, and £1 fails the contribution example below.")
table(b, ["2027", "Target MAU", "Returning", "Paid new", "Earned new or reactivated"], [
    ["March", "3,000", "450", "500", "2,050"],
    ["June", "12,000", "2,400", "1,250", "8,350"],
    ["September", "32,000", "7,500", "2,000", "22,500"],
    ["December", "50,000", "13,500", "3,000", "33,500"],
], [.8, 1.1, 1.1, 1.0, 2.5])
p(b, "Each row sums to the target MAU. Returning users were active in the prior month; the final column must come from new unpaid arrivals or reactivated older users, excluding those already counted. Channel totals may include the same person on different platforms. Monthly return is not the same measure as D7 retention.")
p(b, "In December, earned and partner routes would need to supply 33,500 additional active channel users under this illustration. No partner has committed that reach. Before adopting the growth path, require a repeatable source-by-source record and a partner distribution plan with actual delivery reports. If that evidence fails to emerge, reduce the audience forecast and spending together.")
h(b, "Contribution sets the affordable acquisition cost")
p(b, "The target monetisation model yields £0.20 per active channel user per month. Less the modeled £0.005 variable service allowance leaves £0.195 before fixed costs and any additional support or content cost. An illustrative cohort with 100% active in month one, 30% in month two and 15% in month three yields £0.28275 contribution per acquired player. This assumes the cohort monetises like the overall target mix, which is unverified.")
p(b, "With the proposed 1.3-times contribution cover, that example supports a maximum acquisition cost of about £0.22 per new player. Even three full active months yield £0.585 contribution and a £0.45 ceiling. A £1 acquisition cost would not repay within 90 days under either illustration. Additional servicing costs lower the ceiling further.")
p(b, "Measure 90-day contribution as cohort net receipts less incremental serving, content and support costs, divided by acquired players. Actual cost per acquisition is attributable campaign spend divided by activated new players. Payback occurs when cumulative cohort contribution covers that spend. Use observed cohorts to make the decision; this calculation is not a lifetime-value claim.")

b = page("The route to ten thousand pounds a month")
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
p(b, "The £10 payer value requires a suitable basket after deductions. Measure packs, repeat purchases and subscription receipts separately before blending them. Premium’s coin grant may replace pack demand; the two offers cannot be counted as independent revenue from the same payer without actual purchases. [11]")
h(b, "Commercial constraints")
p(b, "Jest currently describes developer shares of 70% or 90% of net purchase revenue according to acquisition attribution; those percentages are not shares of the checkout price. It prohibits third-party ad monetisation. GamePix currently advertises a 50% net revenue share, subject to the accepted agreement. itch.io allows a configurable platform share, with payment fees separately deducted. These facts do not validate the assumed receipts per payer or ad RPM. [5–7]")
p(b, "Advertising revenue is conditional on an approved, supported implementation and commercial terms on eligible channels. It is not a permission to add ads to restricted builds. If advertising contributes nothing, the target purchase assumptions require about 83,334 channel-active users at the same 60% purchase allocation to reach £10,000. If purchases contribute nothing, the target ad assumptions require 125,000 channel-active users at the 40% allocation.")

b = page("Twelve month target cash model")
p(b, "January to December 2027 is the proposed planning period, not an agreed deadline or demand forecast. The illustration assumes £35,000 available on 1 January, no further financing and a one-month payout lag. Actual opening cash and payout terms remain unverified. Tables round to whole pounds; the companion workbook and CSV retain pence.")
table(b, ["2027", "Channel MAU", "Net receipts", "Cash collected", "Cash costs", "Closing cash"], [
    [MONTHS[i], f"{r['channel_mau']:,}", gbp(r["total_net_receipts_gbp"]), gbp(r["collected_cash_gbp"]), gbp(r["total_cash_costs_gbp"]), gbp(r["closing_cash_gbp"])]
    for i, r in enumerate(group("Target"))
], [.55, 1.05, 1.2, 1.2, 1.2, 1.3])
p(b, f"The target path earns {gbp(BASE['revenue'])} in annual net receipts against {gbp(BASE['costs'])} in modeled cash costs. It therefore records a modeled operating deficit of {gbp(BASE['costs']-BASE['revenue'])}. Cash collected is {gbp(BASE['collections'])}, with December’s £10,000 assumed to arrive in January 2028. Year-end cash is {gbp(BASE['final'])}. The largest cumulative cash requirement is {gbp(BASE['peak_need'])}, before a buffer.")
p(b, "December’s £10,000 receipts less £6,500 costs yield a modeled £3,500 operating surplus. This is not distributable profit or personal income: corporation tax, accounting adjustments and existing liabilities are outside the illustration. Receipts arriving later than assumed would increase working-capital needs.")
h(b, "How the spreadsheet values are calculated")
p(b, "Purchase receipts are eligible MAU multiplied by payer conversion and retained receipts per payer. Advertising receipts are eligible MAU multiplied by impressions per user and publisher net RPM, divided by 1,000. Costs combine the fixed monthly budget, a variable service allowance, acquisition and one-off work. Closing cash equals opening cash plus the previous month’s receipts minus current cash costs. No unawarded grants, ad credits or unsigned licensing deals appear as cash.")

b = page("Operating costs and cash exposure")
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
p(b, "The £35,000 envelope is sensitive to unproven revenue and payout assumptions. With the same target audience and costs but no advertising receipts, annual receipts fall to £28,800, year-end cash shows a £4,150 shortfall and peak funding required rises to £39,150 before a buffer. A two-month payout delay instead of one leaves only £125 at the target case’s lowest cash point, requiring £34,875 before a buffer.")
p(b, "The next section sets out an alternative staged financing discussion. It does not change the forecast’s full £35,000 opening-cash assumption. Any new publisher share, recoupment or additional support obligation reduces available receipts or raises costs and must be modeled before agreement.")
h(b, "The earlier budget needs correction")
p(b, "The historical May pack’s nine cost lines total £27,500 including contingency, not its stated £24,500. Those estimates were neither actual expenditure nor secured funding. This plan supersedes its pre-launch positioning with a separate 12-month commercial model.")
h(b, "Funding routes")
p(b, "Jest Fund II lists up to US$5,000 in Explore advertising credits and a 15 December 2026 deadline. Credits are not cash income; check existing applications and terms first. A strategic publisher or small investment round may fit this stage. UK prototype grants cannot be assumed available for an already-launched game. [8, 9]")

b = page("The first 90 days and capital decision")
p(b, "The proposed validation programme uses the existing January–March target budget. Craig owns delivery, with scoped specialist support. Work begins only after actual cash, liabilities and supplier quotes are reconciled. The forecast expects £1,000 earned receipts in these three months, of which £400 is collected by March; those receipts are assumptions.")
table(b, ["First quarter use", "Cash cost", "Required output"], [
    ["Founder remuneration budget", "£6,000", "Product delivery, cohort review, partners and cash control."],
    ["Content and player support", "£2,250", "Editorial capacity and support-demand record; rights and corrections log."],
    ["Administration and professional support", "£600", "Current accounts, obligations and settlement records."],
    ["Hosting and technical services", "£925", "Service continuity and measured cost per active user."],
    ["Acquisition experiments", "£750", "Three capped campaigns with attributable player cohorts."],
    ["Initial product and commercial work", "£5,000", "Scoped onboarding/mobile polish, accessibility and reporting work; quotes required."],
    ["Total cash costs", "£15,525", "Less £400 modeled collections = £15,125 net cash requirement."],
], [2.0, .8, 3.7])
h(b, "A staged proposal for discussion")
p(b, "An initial £17,500 commitment would leave £2,375 after the modeled first-quarter net cash requirement. The proposed second £17,500 is conditional on the review below and must be available before April commitments if the target spending path continues. Without it, revise scope and spending before cash runs short. This alternative staging is not a second forecast: the workbook’s baseline assumes all £35,000 at the start.")
h(b, "Validation decisions")
p(b, "Day 30: publish metric definitions, reconcile cash and platform records, and observe at least one initial 100–300-player cohort where feasible. Record first-riddle confusion, second-puzzle starts, returns and the support/content workload. Do not interpret a handful of payers as a stable conversion rate.")
p(b, "Day 60: compare at least two consistently measured cohorts and one focused product change. Explain whether completion and return improved, with sample sizes. Run only the approved £750 of acquisition experiments and retain the source-level receipts and spend evidence.")
p(b, "Day 90: consider further capital only with a cash forecast based on actual costs, repeated product improvement and a credible source of new players. Paid scale additionally requires mature 90-day contribution of at least 1.3 times acquisition spend. If cohorts are too young or small, extend learning at a lower budget; do not extrapolate lifetime value to pass the gate.")

b = page("Founder responsibilities and the partner proposition")
p(b, "Craig Beswetherick leads Riddle Quest’s product design, engineering and release work through ROOBS WORLD LIMITED. The operating plan is founder-led. Current headcount, external capacity, founder remuneration and ownership allocations are not established by this plan. The £2,000 monthly founder cash allowance is proposed company expenditure, not an existing salary or take-home figure.")
p(b, "The company’s demonstrated asset is a delivered game with multiple provider builds and shared online services. Specialist work should have a defined scope, price and acceptance criteria. Content and support share a £750 monthly allowance, so editorial throughput and support demand must be measured before promising weekly content volumes or service levels.")
h(b, "What we would ask a partner to provide")
table(b, ["Partner contribution", "Proposed deliverable", "Evidence before further commitment"], [
    ["Capital", "Fund the agreed first-quarter scope and timing; negotiate further capital against results.", "Cash availability, itemised use and actual-versus-budget reporting."],
    ["Distribution", "Name channels, territories, eligible placements and a realistic delivery schedule.", "Source-level new players, returning cohorts and channel terms; no guaranteed audience assumed."],
    ["Commercial expertise", "Help improve first-session experience, offers, campaign creative and attribution.", "Documented experiments and reconciled receipts, costs and contribution."],
], [1.25, 2.75, 2.5])
h(b, "What would be negotiated in return")
p(b, "An investor would receive an agreed ownership or financing instrument after valuation and diligence. A publisher could receive a defined share of attributable receipts and limited publishing rights. No percentage, valuation, return or exclusivity is offered in this plan. Compare the effect of each proposal on cash and retained revenue before choosing a route.")
p(b, "Publishing discussions should define the channels and territories covered, term, marketing commitments and spending cap, costs eligible for recoupment, order of deductions, reporting access and when rights revert if delivery stops. Preserve a clear IP ownership chain and avoid assigning broad rights in exchange for an unspecified promise of exposure.")
h(b, "Operating cadence after validation")
p(b, "Craig reviews incidents, support and cash weekly, and sends a monthly channel and cohort report to the partner. Existing platform tools and the Sentry worker support operations; no new admin website is required. Months 4–6 expand only the sources that pass the gates. Months 7–12 seek repeatable distribution and receipts, with the £10,000 goal reforecast whenever measured demand or costs diverge.")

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
h(b, "Evidence of a sustainable milestone")
p(b, "Before increasing long-term commitments, require sustained £10,000 monthly receipts over at least three consecutive months, provider settlement reconciliation and positive contribution after the costs needed to serve and acquire those players. Revenue alone does not establish a profitable or durable business.")

b = page("Sources and investment diligence")
h(b, "Company and transaction readiness")
p(b, "ROOBS WORLD LIMITED, company number 15560227, is an active UK private limited company incorporated on 13 March 2024. Companies House lists accounts to 31 March 2026 as due on 31 December 2026. The next confirmation-statement filing deadline is 26 March 2027. Active status does not establish PAYE eligibility, available cash or ownership of every asset. [10]")
p(b, "The next partner discussion needs verified opening cash, current monthly costs, liabilities, founder pay needs, ownership and IP assignments. Complete those financial and rights records before agreeing terms. The current source data proves delivery and provider decisions; it does not establish investible ownership terms, a paid audience or available working capital.")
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
    ("11", "Jest Premium grant policy", "https://github.com/Roobs-World/riddle-quest-admin/blob/release-progress/docs/jest/jest-html5-operations.md", "Review live prices and platform differences before use."),
    ("12", "Bundled content catalogue", "https://github.com/Roobs-World/riddle-quest-admin/blob/release-progress/src/content/generated/youtube-content-v1.json", "180 Classic and 180 Daily IDs overlap completely; src/gameplay/local/localSoloGameRules.ts rotates Daily entries modulo catalogue length."),
]
for number, title, url, note in sources:
    b.append(("source", number, title, url, note))
p(b, "The companion financial workbook contains Summary, Assumptions and Forecast sheets, with selectable cases and advertising/payout sensitivities. It preserves the same baseline as the CSV. Replace the clearly marked assumptions with verified receipts, costs and cohort evidence as the programme progresses.")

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
                if headers[ci] in {"Cash cap", "Target MAU", "Returning", "Paid new", "Earned new or reactivated", "Channel MAU", "Net receipts", "Cash collected", "Cash costs", "Closing cash", "Year one", "Cash cost", "Cautious", "Target", "Stronger"}:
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
            extra_source = ""
            if number == "11":
                catalog_title = "26 November Jest catalogue"
                catalog_url = "https://github.com/Roobs-World/riddle-quest-admin/blob/release-progress/docs/jest/evidence/fund-hosted-2026-11-26/console-configuration.json"
                para.add_run("; ")
                add_hyperlink(para, catalog_title, catalog_url)
                extra_source = f"; [{catalog_title}]({catalog_url})"
            para.add_run(". "+note)
            for run in para.runs:run.font.size=Pt(9.5)
            md.append(f"[{number}] "+(f"[{title}]({url})" if url else title)+extra_source+". "+note+"\n")

with (ROOT / "business-plan-financial-model-2026-12-04.csv").open("w",newline="",encoding="utf-8") as f:
    writer=csv.DictWriter(f,fieldnames=list(ROWS[0]));writer.writeheader();writer.writerows(ROWS)
(ROOT / f"{STEM}.md").write_text("\n".join(md),encoding="utf-8")
doc.save(ROOT / f"{STEM}.docx")
print({name:totals(name) for name in SCENARIOS})
print(f"Authored {len(PAGES)} planned pages; {sum(len(re.findall(r'\b\w+\b', str(p))) for p in PAGES)} content tokens; CSV {len(ROWS)} monthly rows")
