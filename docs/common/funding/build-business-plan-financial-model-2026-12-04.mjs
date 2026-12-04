import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Run with the Codex primary runtime's bundled Node. All workbook dependencies
// resolve from that runtime, never from the game's dependency tree.
const runtime = process.env.CODEX_SPREADSHEET_RUNTIME || path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime');
const workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'riddle-quest-financial-workbook-'));
await fs.symlink(path.join(runtime, 'dependencies/node/node_modules'), path.join(workspace, 'node_modules'), 'dir');
const require = createRequire(path.join(workspace, 'package.json'));
const { Workbook, SpreadsheetFile, FileBlob } = await import(pathToFileURL(require.resolve('@oai/artifact-tool')).href);
const outputDirectory = process.env.RIDDLE_QUEST_WORKBOOK_OUTPUT || path.dirname(fileURLToPath(import.meta.url));
const outputPath = path.join(outputDirectory, 'business-plan-financial-model-2026-12-04.xlsx');
await fs.mkdir(outputDirectory, { recursive: true });

const workbook = Workbook.create();
const summary = workbook.worksheets.add('Summary');
const assumptions = workbook.worksheets.add('Assumptions');
const forecast = workbook.worksheets.add('Forecast');
const sheets = [summary, assumptions, forecast];
const monthColumns = Array.from({ length: 12 }, (_, i) => String.fromCharCode(70 + i));
const dates = Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(2027, i, 1)));
const cases = ['Cautious', 'Target', 'Stronger'];
const color = { navy: '#20344C', blue: '#0000FF', green: '#008000', ink: '#202020', pale: '#EEF2F7', amber: '#FFF2CC', gray: '#667085', red: '#B42318' };
const number = '#,##0;(#,##0);"-"';
const money = '"£"#,##0;("£"#,##0);"-"';
const money2 = '"£"0.00;("£"0.00);"-"';
const preciseMoney = '"£"0.00000;("£"0.00000);"-"';
const percent = '0.0%;(0.0%);"-"';
const val = (sheet, address, value) => { sheet.getRange(address).values = [[value]]; };
const formula = (sheet, address, text, cross = false) => {
  sheet.getRange(address).formulas = [[text]];
  sheet.getRange(address).format.font.color = cross ? color.green : color.ink;
};
const input = (sheet, range, format = number) => {
  sheet.getRange(range).format.font.color = color.blue;
  sheet.getRange(range).format.fill = color.amber;
  sheet.getRange(range).setNumberFormat(format);
};
const title = (sheet, text) => {
  val(sheet, 'C2', text);
  sheet.getRange('C2:Q2').format.font = { name: 'Arial', size: 16, bold: true, color: color.navy };
  sheet.getRange('C2:Q2').format.rowHeight = 29;
  sheet.getRange('C3:Q3').format.borders = { bottom: { style: 'thin', color: color.navy } };
};
const band = (sheet, row, text) => {
  val(sheet, `C${row}`, text);
  sheet.getRange(`C${row}:D${row}`).format = { fill: color.navy, font: { name: 'Arial', size: 10, bold: true, color: '#FFFFFF' } };
  sheet.getRange(`F${row}:Q${row}`).format = { fill: color.navy, font: { name: 'Arial', size: 10, bold: true, color: '#FFFFFF' } };
};
const total = (sheet, row, format = money) => {
  sheet.getRange(`C${row}:D${row}`).format.font.bold = true;
  sheet.getRange(`F${row}:Q${row}`).format.font.bold = true;
  for (const range of [`C${row}:D${row}`, `F${row}:Q${row}`]) {
    sheet.getRange(range).format.borders = { top: { style: 'thin', color: '#A8B3C2' } };
  }
  sheet.getRange(`D${row}`).setNumberFormat(format);
  sheet.getRange(`F${row}:Q${row}`).setNumberFormat(format);
};
const note = (sheet, row, text) => {
  val(sheet, `C${row}`, text);
  sheet.getRange(`C${row}:Q${row}`).format.font = { name: 'Arial', size: 10, color: color.gray, italic: true };
  sheet.getRange(`C${row}:Q${row}`).format.wrapText = false;
};

for (const sheet of sheets) {
  sheet.showGridLines = false;
  const end = sheet === summary ? 34 : sheet === assumptions ? 88 : 87;
  sheet.getRange(`A1:Q${end}`).format = { font: { name: 'Arial', size: 10, color: color.ink }, rowHeight: 20, verticalAlignment: 'center' };
  sheet.getRange('A:B').format.columnWidth = 2;
  sheet.getRange('C:C').format.columnWidth = 43;
  sheet.getRange('D:D').format.columnWidth = 19;
  sheet.getRange('E:E').format.columnWidth = 3;
  sheet.getRange('F:Q').format.columnWidth = 12;
  sheet.getRange(`D4:Q${end}`).format.horizontalAlignment = 'right';
  sheet.getRange('C:C').format.horizontalAlignment = 'left';
}
summary.tabColor = color.navy;
assumptions.tabColor = '#6D83A2';
forecast.tabColor = '#A6B4C7';
title(summary, 'Riddle Quest financial plan');
title(assumptions, 'Planning assumptions');
title(forecast, 'Monthly revenue and cash forecast');

// One authoritative case selector. The forecast always reads active drivers.
val(assumptions, 'C4', 'Case selected'); val(assumptions, 'D4', 2);
val(assumptions, 'C5', 'Selected case'); formula(assumptions, 'D5', '=CHOOSE(D4,"Cautious","Target","Stronger")');
val(assumptions, 'F4', '1 Cautious   2 Target   3 Stronger');
val(assumptions, 'C6', 'Ads enabled (0 off, 1 on)'); val(assumptions, 'D6', 1);
val(assumptions, 'F6', 'Ads remain hypothetical until permitted and measured.');
val(assumptions, 'C7', 'Payout lag (whole months)'); val(assumptions, 'D7', 1);
val(assumptions, 'F7', 'All earned receipts collected after 1 or 2 months.');
val(assumptions, 'C8', 'Illustrative opening financing'); val(assumptions, 'D8', 35000);
val(assumptions, 'F8', 'Available on 1 Jan 2027 in this illustration. Actual cash and agreed funding are unknown.');
assumptions.getRange('F4:Q8').format.horizontalAlignment = 'left';
input(assumptions, 'D4'); input(assumptions, 'D6:D7'); input(assumptions, 'D8', money);
assumptions.getRange('D5').format.font.color = color.green;
assumptions.getRange('D4:D5').format.borders = { preset: 'outside', style: 'dashed', color: '#6D83A2' };
assumptions.getRange('D4:D5').format.horizontalAlignment = 'center';
assumptions.dataValidations.add({ range: 'D4', rule: { type: 'whole', operator: 'between', formula1: 1, formula2: 3 } });
assumptions.dataValidations.add({ range: 'D6', rule: { type: 'whole', operator: 'between', formula1: 0, formula2: 1 } });
assumptions.dataValidations.add({ range: 'D7', rule: { type: 'whole', operator: 'between', formula1: 1, formula2: 2 } });
note(assumptions, 10, 'Blue numbers on amber are editable assumptions. Active rows select one case. Green values link between sheets.');
val(assumptions, 'C11', 'Driver / case');
val(assumptions, 'D11', 'Units');
assumptions.getRange('F11:Q11').values = [dates];
assumptions.getRange('F11:Q11').setNumberFormat('mmm-yy');
for (const range of ['C11:D11', 'F11:Q11']) {
  assumptions.getRange(range).format = { fill: color.navy, font: { name: 'Arial', size: 10, bold: true, color: '#FFFFFF' }, horizontalAlignment: 'center' };
}
const driverGroups = [
  { row: 14, label: 'Channel MAU', unit: 'active users', fmt: number, values: [
    [300,600,1200,2000,3200,4800,6500,8500,10500,12500,14000,15000],
    [500,1500,3000,5000,8000,12000,18000,25000,32000,40000,45000,50000],
    [750,2500,5000,9000,14000,20000,28000,36000,45000,55000,65000,75000]] },
  { row: 20, label: 'Payer conversion', unit: '% eligible MAU', fmt: percent, values: [.01,.02,.03] },
  { row: 26, label: 'Net receipts per monthly payer', unit: 'GBP / payer', fmt: money2, values: [7,10,12] },
  { row: 32, label: 'Ad impressions per eligible user', unit: 'impressions', fmt: number, values: [12,25,35] },
  { row: 38, label: 'Publisher net RPM', unit: 'GBP / 1,000 ads', fmt: money2, values: [3,8,12] },
];
for (const driver of driverGroups) {
  val(assumptions, `C${driver.row-1}`, driver.label);
  assumptions.getRange(`C${driver.row-1}:Q${driver.row-1}`).format.font.bold = true;
  val(assumptions, `C${driver.row}`, 'Active selection'); val(assumptions, `D${driver.row}`, driver.unit);
  for (let k = 0; k < 3; k++) {
    val(assumptions, `C${driver.row+1+k}`, cases[k]);
    const values = Array.isArray(driver.values[k]) ? driver.values[k] : Array(12).fill(driver.values[k]);
    assumptions.getRange(`F${driver.row+1+k}:Q${driver.row+1+k}`).values = [values];
    input(assumptions, `F${driver.row+1+k}:Q${driver.row+1+k}`, driver.fmt);
    assumptions.getRange(`C${driver.row+1+k}`).setNumberFormat('  @');
  }
  for (const col of monthColumns) {
    const refs = [1,2,3].map(k => `${col}${driver.row+k}`);
    formula(assumptions, `${col}${driver.row}`, `=IF(CHOOSE($D$4,${refs.map(r=>`COUNT(${r})`).join(',')})=0,"Missing input",CHOOSE($D$4,${refs.join(',')}))`);
  }
  assumptions.getRange(`C${driver.row}:D${driver.row}`).format.fill = color.pale;
  assumptions.getRange(`F${driver.row}:Q${driver.row}`).format.fill = color.pale;
  assumptions.getRange(`F${driver.row}:Q${driver.row}`).format.font.bold = true;
  assumptions.getRange(`F${driver.row}:Q${driver.row}`).setNumberFormat(driver.fmt);
  if (driver.fmt === percent) assumptions.getRange(`C${driver.row}:Q${driver.row+3}`).format.font.italic = true;
}

band(assumptions, 43, 'Shared monthly inputs');
const common = [
  [44, 'Purchase-eligible allocation', .6, percent],
  [45, 'Ad-eligible allocation', .4, percent],
  [46, 'Founder cash remuneration budget', 2000, money],
  [47, 'Content and player support', 750, money],
  [48, 'Administration and professional fees', 200, money],
  [49, 'Fixed hosting and services', 300, money],
  [50, 'Variable service cost per channel MAU', .005, '"£"0.000'],
  [51, 'Acquisition budget', [0,250,500,750,1000,1250,1500,1750,2000,2250,2500,3000], money],
  [52, 'One-off setup costs', [3000,1500,500,0,0,0,0,0,0,0,0,0], money],
  [53, 'Monthly net revenue goal', 10000, money],
];
for (const [row, label, values, fmt] of common) {
  val(assumptions, `C${row}`, label);
  assumptions.getRange(`F${row}:Q${row}`).values = [Array.isArray(values) ? values : Array(12).fill(values)];
  input(assumptions, `F${row}:Q${row}`, fmt);
}
note(assumptions, 55, 'Founder budget includes employer costs. It is a planning cash allowance, not an actual salary or take-home pay.');
band(assumptions, 57, 'Illustrative acquired-cohort inputs');
for (const [row, label, value, fmt] of [
  [58, 'Month 1 activity probability', 1, percent], [59, 'Month 2 activity probability', .30, percent],
  [60, 'Month 3 activity probability', .15, percent], [61, 'Required contribution cover above CPA', .30, percent],
  [62, 'Illustrative acquisition cost per user', 1, money2],
]) { val(assumptions, `C${row}`, label); val(assumptions, `D${row}`, value); input(assumptions, `D${row}`, fmt); }
val(assumptions, 'F58', 'Unverified probabilities of activity in each monthly window. These are not D1, D7 or D30 retention.');
val(assumptions, 'F59', 'Assumes the acquired cohort has the same revenue mix and December yield as the active case.');
val(assumptions, 'F60', 'Calculator deducts variable cloud costs only. Other incremental content/support costs would reduce the ceiling.');
val(assumptions, 'F61', '30% cover means contribution / CPA must be at least 1.30.');
assumptions.getRange('F58:Q61').format.horizontalAlignment = 'left';
band(assumptions, 65, 'Sources and financial basis');
const notes = [
  'Plan dated 4 December 2026. Jan–Dec 2027 is an illustrative forecast, not recorded trading history.',
  'Source: Riddle Quest business plan, 4 December 2026. MAU, conversion, net payer receipts, RPM and all costs are planning assumptions.',
  'Net company revenue is after platform share, payment costs, indirect tax, refunds and chargebacks, before operating costs.',
  'Purchase and ad cohorts are allocated separately. Channel MAU is not deduplicated people across platforms.',
  'No verified consolidated MAU, retention, LTV or acquisition economics calibrate these cases. Release count does not establish demand.',
  'Payout lag applies to all receipts, with no opening receivables. Costs are paid in the month shown. Financing is available at the start.',
  'No debt service, corporation tax, VAT timing, grants, tax credits or additional financing are modelled. A timing shock can increase cash need.',
  'Opening financing is illustrative and uncommitted. Actual opening cash, current costs and founder remuneration require owner confirmation.',
  'Jest dashboard at 4 Dec 2026 10:30 UTC: sales, developer payments and active subscriptions were zero. No earnings statements were present.',
  'Source: release evidence jest-metrics-2026-12-04.json, captured from the authenticated Jest API. Other-channel revenue is unavailable.',
  'Jest net revenue share is 70% or 90% depending on attribution. The payer input is already net: do not deduct a share a second time.',
  'Source: https://about.jest.com/economics/ (checked 4 Dec 2026). Third-party ads are prohibited on Jest.',
  'GamePix public terms describe 50% net revenue share. Account contracts control. No actual publisher net RPM has been established.',
  'Source: https://partners.gamepix.com/developers (checked 4 Dec 2026). The ad case assumes permission, fill and measurable paid impressions.',
  'The £10,000 goal is monthly business revenue. It is not founder pay, operating profit, cash collected or gross checkout value.',
  'Staged funding is a separate negotiation. This baseline assumes the full opening amount is available on 1 January 2027.',
  'Net receipts per monthly payer is assumed aggregate company revenue across that payer\'s purchases. Basket size and subscription substitution are unverified.',
  'The £750 monthly content/support allowance is a cost estimate. Delivery capacity, hours and supplier quotes have not been demonstrated.',
];
notes.forEach((text, i) => note(assumptions, 66+i, text));
assumptions.freezePanes.freezeRows(11); assumptions.freezePanes.freezeColumns(5);

// One monthly operating build, with annual flows and year-end balances at left.
val(forecast, 'C4', 'Case selected'); formula(forecast, 'D4', "='Assumptions'!D5", true);
forecast.getRange('D4').format.borders = { preset: 'outside', style: 'dashed', color: '#6D83A2' };
forecast.getRange('D4').format.horizontalAlignment = 'center';
val(forecast, 'F4', 'GBP. Forecast only. Annual column sums flows and shows closing balances.');
forecast.getRange('F4:Q4').format.horizontalAlignment = 'left';
val(forecast, 'C6', 'Metric'); val(forecast, 'D6', '2027 / year end');
forecast.getRange('F6:Q6').values = [dates]; forecast.getRange('F6:Q6').setNumberFormat('mmm-yy');
for (const range of ['C6:D6', 'F6:Q6']) forecast.getRange(range).format = { fill: color.navy, font: { name: 'Arial', size: 10, bold: true, color: '#FFFFFF' }, horizontalAlignment: 'center' };
band(forecast, 8, 'Revenue'); band(forecast, 27, 'Operating costs'); band(forecast, 39, 'Cash and working capital');
const labels = {
  9:'Channel monthly active users', 10:'Purchase-eligible allocation', 11:'Purchase-eligible MAU', 12:'Payer conversion',
  13:'Monthly paying users', 14:'Net receipts per monthly payer', 15:'Purchase net revenue', 16:'Ad-eligible allocation',
  17:'Ad-eligible MAU', 18:'Impressions per eligible user', 19:'Ad impressions', 20:'Publisher net RPM', 21:'Ads enabled',
  22:'Ad net revenue', 23:'Total net revenue earned', 24:'Monthly revenue goal', 25:'Revenue above / (below) goal',
  28:'Founder cash remuneration', 29:'Content and player support', 30:'Administration and professional fees', 31:'Fixed hosting and services',
  32:'Variable service cost per channel MAU', 33:'Variable service costs', 34:'Acquisition budget', 35:'One-off setup costs',
  36:'Total cash operating costs', 37:'Operating surplus / (deficit)', 40:'Payout lag (months)', 41:'Cash collected', 42:'Cash costs paid',
  43:'Net cash change', 44:'Opening cash', 45:'Closing cash', 46:'Closing uncollected revenue', 47:'Cumulative cash before financing', 48:'Peak financing needed to date',
  51:'Cash roll-forward difference', 52:'Receivables roll-forward difference', 53:'Allocation difference from 100%',
};
for (const [row,label] of Object.entries(labels)) val(forecast, `C${row}`, label);
const references = { 9:14, 10:44, 12:20, 14:26, 16:45, 18:32, 20:38, 24:53, 28:46, 29:47, 30:48, 31:49, 32:50, 34:51, 35:52 };
for (let i = 0; i < 12; i++) {
  const c = monthColumns[i]; const p = monthColumns[i-1];
  for (const [row, source] of Object.entries(references)) formula(forecast, `${c}${row}`, `='Assumptions'!${c}${source}`, true);
  const calculations = {
    11:`${c}9*${c}10`, 13:`${c}11*${c}12`, 15:`ROUND(${c}13*${c}14,2)`, 17:`${c}9*${c}16`,
    19:`${c}17*${c}18`, 22:`ROUND(${c}19*${c}20/1000*${c}21,2)`, 23:`SUM(${c}15,${c}22)`,
    25:`${c}23-${c}24`, 33:`ROUND(${c}9*${c}32,2)`, 36:`SUM(${c}28:${c}31,${c}33:${c}35)`, 37:`${c}23-${c}36`,
    41:`IF(MONTH(${c}$6)<=${c}40,0,INDEX($F$23:$Q$23,1,MONTH(${c}$6)-${c}40))`, 42:`${c}36`, 43:`${c}41-${c}42`,
    45:`SUM(${c}44,${c}43)`, 46: i === 0 ? `${c}23-${c}41` : `${p}46+${c}23-${c}41`,
    47: i === 0 ? `${c}43` : `${p}47+${c}43`, 48:`MAX(0,-MIN($F47:${c}47))`,
    51:`${c}45-${c}44-${c}41+${c}42`, 52:i === 0 ? `${c}46-${c}23+${c}41` : `${c}46-${p}46-${c}23+${c}41`,
    53:`SUM(${c}10,${c}16)-1`,
  };
  for (const [row, expr] of Object.entries(calculations)) formula(forecast, `${c}${row}`, `=${expr}`);
  formula(forecast, `${c}21`, "='Assumptions'!$D$6", true);
  formula(forecast, `${c}40`, "='Assumptions'!$D$7", true);
  formula(forecast, `${c}44`, i === 0 ? "='Assumptions'!$D$8" : `=${p}45`, i === 0);
}
const additive = [15,22,23,28,29,30,31,33,34,35,36,37,41,42,43];
for (const row of additive) formula(forecast, `D${row}`, `=SUM(F${row}:Q${row})`);
for (const row of [45,46,47,48]) formula(forecast, `D${row}`, `=Q${row}`);
formula(forecast, 'D44', '=F44');
forecast.getRange('F9:Q48').setNumberFormat(number);
forecast.getRange('D9:D48').setNumberFormat(money);
for (const row of [10,12,16]) { forecast.getRange(`F${row}:Q${row}`).setNumberFormat(percent); forecast.getRange(`C${row}:Q${row}`).format.font.italic = true; }
for (const row of [14,20]) forecast.getRange(`F${row}:Q${row}`).setNumberFormat(money2);
forecast.getRange('F32:Q32').setNumberFormat('"£"0.000');
for (const row of [15,22,23,24,36,37,41,43,44,45,46,47,48]) forecast.getRange(`F${row}:Q${row}`).setNumberFormat(money);
for (const row of [23,36,37,43,45,48]) total(forecast, row);
for (const row of [11,13,15,17,19,22,28,29,30,31,33,34,35]) forecast.getRange(`C${row}`).setNumberFormat('  @');
forecast.getRange('F45:Q45').conditionalFormats.add('cellIs', { operator: 'lessThan', formula: 0, format: { fill: '#FEE4E2', font: { bold: true, color: color.red } } });
band(forecast, 50, 'Reconciliation checks');
forecast.getRange('F51:Q53').setNumberFormat('0.00;(0.00);0.00');
forecast.getRange('F51:Q53').conditionalFormats.addCustom('ABS(F51)>0.01', { fill:'#FEE4E2',font:{color:color.red,bold:true} });

band(forecast, 55, 'Illustrative 90-day acquisition economics');
const economicsLabels = {
  56:'December net revenue per channel MAU', 57:'Variable service cost per active user', 58:'Contribution per active user-month',
  59:'Month 1 activity probability', 60:'Month 2 activity probability', 61:'Month 3 activity probability', 62:'Expected active user-months',
  63:'90-day contribution per acquired user', 64:'Required contribution cover above CPA', 65:'Maximum CPA at required cover',
  66:'Illustrative acquisition cost per user', 67:'Contribution / acquisition cost', 68:'CPA ceiling with 3 full active months',
};
for (const [row,label] of Object.entries(economicsLabels)) val(forecast, `C${row}`, label);
const economics = {56:'=IF(Q9=0,"n.a.",Q23/Q9)',57:'=Q32',58:'=D56-D57',59:"='Assumptions'!D58",60:"='Assumptions'!D59",61:"='Assumptions'!D60",62:'=SUM(D59:D61)',63:'=D58*D62',64:"='Assumptions'!D61",65:'=D63/(1+D64)',66:"='Assumptions'!D62",67:'=IF(D66=0,"n.a.",D63/D66)',68:'=D58*3/(1+D64)'};
for (const [row, expr] of Object.entries(economics)) formula(forecast, `D${row}`, expr, expr.includes('Assumptions'));
forecast.getRange('D56:D68').setNumberFormat(preciseMoney);
for (const row of [59,60,61,64]) { forecast.getRange(`D${row}`).setNumberFormat(percent); forecast.getRange(`C${row}:D${row}`).format.font.italic = true; }
forecast.getRange('D62').setNumberFormat('0.00'); forecast.getRange('D67').setNumberFormat('0.00"x"');
val(forecast, 'F56', 'Revenue mix and yield are taken from December of the selected case. This is not a measured cohort.');
val(forecast, 'F57', 'Only variable cloud costs are deducted. Other incremental costs would reduce the maximum CPA.');
val(forecast, 'F59', 'Activity probabilities apply to monthly windows. They are not D1, D7 or D30 retention.');
val(forecast, 'F63', 'Compare contribution with acquisition cost. Do not scale paid growth on these unverified inputs.');
val(forecast, 'F65', 'Maximum CPA = contribution / (1 + required cover).');
forecast.getRange('F56:Q68').format.horizontalAlignment = 'left';
total(forecast, 63, preciseMoney); total(forecast, 65, preciseMoney);
forecast.freezePanes.freezeRows(6); forecast.freezePanes.freezeColumns(5);

// A small vertical reshape keeps chart labels readable and series native/editable.
val(forecast, 'C72', 'Chart source values');
forecast.getRange('F73:I73').values = [['Month','Net revenue earned','Monthly revenue goal','Closing cash']];
for (let i=0;i<12;i++) {
  const row=74+i, c=monthColumns[i];
  forecast.getRange(`F${row}:I${row}`).formulas = [[`=TEXT(${c}6,"mmm")`,`=${c}23`,`=${c}24`,`=${c}45`]];
}
forecast.getRange('G74:I85').setNumberFormat(money);

// Summary: results link to the owning build; no duplicated operating calculations.
val(summary, 'C4', 'Case selected'); formula(summary, 'D4', "='Assumptions'!D5", true);
summary.getRange('D4').format.borders = { preset:'outside',style:'dashed',color:'#6D83A2' };
summary.getRange('D4').format.horizontalAlignment = 'center';
val(summary, 'F4', 'Jan–Dec 2027 forecast. GBP. Change the blue cells on Assumptions.');
summary.getRange('F4:Q4').format.horizontalAlignment = 'left';
val(summary, 'C6', 'Selected-case results'); val(summary, 'D6', 'GBP unless stated');
summary.getRange('C6:D6').format = { fill:color.navy,font:{name:'Arial',size:10,bold:true,color:'#FFFFFF'},horizontalAlignment:'center' };
const outputs = [
  [7,'December net revenue',"='Forecast'!Q23"], [8,'Monthly revenue goal',"='Forecast'!Q24"],
  [9,'2027 net revenue earned',"='Forecast'!D23"], [10,'2027 cash collected',"='Forecast'!D41"],
  [11,'2027 cash operating costs',"='Forecast'!D36"], [12,'2027 operating surplus / (deficit)',"='Forecast'!D37"],
  [13,'Peak financing required',"='Forecast'!D48"], [14,'Illustrative opening financing',"='Forecast'!F44"],
  [15,'Minimum closing cash',"=MIN('Forecast'!F45:Q45)"], [16,'Year-end closing cash',"='Forecast'!Q45"],
  [17,'December channel MAU',"='Forecast'!Q9"],
  [18,'MAU needed for monthly goal',"=IF(OR('Forecast'!Q9<=0,'Forecast'!Q23<=0),\"n.a.\",ROUNDUP('Forecast'!Q24/('Forecast'!Q23/'Forecast'!Q9),0))"],
  [19,'Additional finance above opening cash','=MAX(0,D13-D14)'],
  [20,'Month with lowest closing cash',"=INDEX('Forecast'!F6:Q6,1,MATCH(D15,'Forecast'!F45:Q45,0))"],
  [21,'Year-end uncollected revenue',"='Forecast'!Q46"],
];
for (const [row,label,expr] of outputs) { val(summary,`C${row}`,label);formula(summary,`D${row}`,expr); }
summary.getRange('D7:D21').setNumberFormat(money);
summary.getRange('D17:D18').setNumberFormat(number); summary.getRange('D20').setNumberFormat('mmm-yy');
for (const row of [7,13,16]) { summary.getRange(`C${row}:D${row}`).format.font.bold=true;summary.getRange(`C${row}:D${row}`).format.fill=color.pale; }
summary.getRange('D15:D16').conditionalFormats.add('cellIs',{operator:'lessThan',formula:0,format:{fill:'#FEE4E2',font:{color:color.red,bold:true}}});
summary.getRange('D19').conditionalFormats.add('cellIs',{operator:'greaterThan',formula:0,format:{fill:'#FEE4E2',font:{color:color.red,bold:true}}});
note(summary,23,'Net revenue is after platform share, payment costs, indirect tax, refunds and chargebacks, before operating costs. Cash collection is separate.');
note(summary,24,'All forecast drivers and financing are unverified planning assumptions. The opening amount is not current cash or a committed investment.');
note(summary,25,'Channel MAU is not deduplicated across platforms. Required MAU uses the selected December monetisation mix and revenue yield.');
note(summary,27,'Use Assumptions to switch Cautious / Target / Stronger, turn ads off, or change payout lag. Forecast shows the live monthly calculations.');
note(summary,28,'Cash costs are paid in month. No opening receivables, tax timing, debt service or grants are assumed. Negative cash means further financing is required.');
note(summary,29,'The acquisition calculator below the Forecast is illustrative. Actual cohort retention, conversion, net RPM and acquisition costs remain unmeasured.');
note(summary,31,'Business-plan date: 4 December 2026. Actual Jest sales and payments were zero at the recorded check. Other-channel revenue is unavailable.');
note(summary,33,'The Target case assumes £10 aggregate net receipts per monthly payer. Actual basket size, repeat purchases and subscription substitution are unverified.');
note(summary,34,'Content and support at £750 per month is an estimate without demonstrated delivery capacity. All costs can be edited on Assumptions.');

function addChart(titleText, ranges, from, to, lines) {
  const chart=summary.charts.add('line',ranges);
  chart.setPosition(from,to);chart.title=titleText;
  chart.titleTextStyle.typeface='Arial';chart.titleTextStyle.fontSize=12;
  chart.legend={position:'top',textStyle:{typeface:'Arial',fontSize:10}};
  chart.xAxis={axisType:'textAxis',textStyle:{typeface:'Arial',fontSize:10}};
  chart.yAxis={numberFormatCode:'"£"#,##0',numberFormatSourceLinked:false,textStyle:{typeface:'Arial',fontSize:10}};
  chart.series.items.forEach((series,i)=>{series.line={fill:lines[i],style:i===1?'dashed':'solid',width:2};series.fill=lines[i];});
  return chart;
}
addChart('Net monthly revenue and goal (GBP)',[forecast.getRange('F73:F85'),forecast.getRange('G73:G85'),forecast.getRange('H73:H85')],'F6','K21',[color.navy,'#A17B2A']);
addChart('Month-end cash (GBP)',[forecast.getRange('F73:F85'),forecast.getRange('I73:I85')],'L6','Q21',['#476F8E']);

workbook.recalculate();

// Recalculate the same model under case/control changes, then restore every input.
const read=(sheet,cell)=>sheet.getRange(cell).values[0][0];
const close=(actual,expected,label)=>{if(typeof actual!=='number'||Math.abs(actual-expected)>.011)throw new Error(`${label}: ${actual}, expected ${expected}`);};
const results=[];
const expected=[
  {case:1,earned:4461.24,costs:61145.50,closing:-22530.26,peak:57530.26,dec:846},
  {case:2,earned:48000,costs:61950,closing:11050,peak:29175,dec:10000},
  {case:3,earned:136416,costs:62526.25,closing:80089.75,peak:17282.25,dec:28800},
];
for (const item of expected) {
  val(assumptions,'D4',item.case);workbook.recalculate();
  for(const [cell,key]of [['D9','earned'],['D11','costs'],['D16','closing'],['D13','peak'],['D7','dec']])close(read(summary,cell),item[key],`${cases[item.case-1]} ${key}`);
  results.push({case:cases[item.case-1],earned:read(summary,'D9'),costs:read(summary,'D11'),closing:read(summary,'D16'),peak:read(summary,'D13')});
}
val(assumptions,'D4',2);val(assumptions,'D6',0);workbook.recalculate();
close(read(summary,'D13'),39150,'No ads peak finance');close(read(summary,'D16'),-4150,'No ads closing cash');
results.push({stress:'No ads',peak:read(summary,'D13'),closing:read(summary,'D16')});
val(assumptions,'D6',1);val(assumptions,'D7',2);workbook.recalculate();
close(read(summary,'D13'),34875,'Two-month payout peak finance');close(read(summary,'D16'),2050,'Two-month payout closing');
results.push({stress:'Two-month payout',peak:read(summary,'D13'),closing:read(summary,'D16')});
val(assumptions,'D7',1);
val(assumptions,'Q16',60000);workbook.recalculate();close(read(summary,'D7'),12000,'Later-period MAU updates receipts');
val(assumptions,'Q16',50000);
val(assumptions,'Q15',null);workbook.recalculate();close(read(summary,'D7'),10000,'Unselected missing driver is isolated');
val(assumptions,'D4',1);workbook.recalculate();
if(read(assumptions,'Q14')!=='Missing input')throw new Error('Missing selected driver did not remain visible');
val(assumptions,'Q15',0);workbook.recalculate();close(read(forecast,'Q9'),0,'Zero input is preserved');
val(assumptions,'Q15',15000);val(assumptions,'D4',2);
val(assumptions,'D8',17500);workbook.recalculate();close(read(forecast,'H45'),2375,'First-tranche March cash');
val(assumptions,'D8',35000);
workbook.recalculate();
close(read(forecast,'D63'),.28275,'90-day contribution');close(read(forecast,'D65'),.2175,'CPA ceiling');close(read(forecast,'D68'),.45,'Full activity CPA ceiling');
for(const row of [51,52,53])for(const c of monthColumns)close(read(forecast,`${c}${row}`),0,`${c}${row} reconciliation`);

const inspection=await workbook.inspect({kind:'table',range:'Summary!C6:D21',include:'values,formulas',tableMaxRows:17,tableMaxCols:2,maxChars:10000});
const errorScan=await workbook.inspect({kind:'match',searchTerm:'#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A|#NUM!|#NULL!|#SPILL!|#CALC!',options:{useRegex:true,maxResults:100},summary:'Final formula error scan',maxChars:3000});
const chartBindings=summary.charts.items.map(c=>({title:c.title.text,series:c.series.items.map(s=>({formula:s.formula,categoryFormula:s.categoryFormula}))}));
await fs.writeFile(path.join(workspace,'qa.json'),JSON.stringify({results,inspection:inspection.ndjson,errorScan:errorScan.ndjson,chartBindings},null,2));
console.log(JSON.stringify({results,errorScan:errorScan.ndjson,chartBindings,workspace}));

for(const [sheetName,range,name]of (process.env.RIDDLE_QUEST_WORKBOOK_RENDER === '0' ? [] : [
  ['Summary','C2:Q34','summary'],['Assumptions','C2:Q23','assumptions-controls'],
  ['Assumptions','C25:Q62','assumptions-drivers'],['Assumptions','C65:Q83','sources'],
  ['Forecast','C2:Q25','forecast-revenue'],['Forecast','C27:Q53','forecast-cash'],['Forecast','C55:Q68','cohort-economics'],
])) {
  const preview=await workbook.render({sheetName,range,scale:1.5,format:'png'});
  await fs.writeFile(path.join(workspace,`${name}.png`),new Uint8Array(await preview.arrayBuffer()));
}
const output=await SpreadsheetFile.exportXlsx(workbook);await output.save(outputPath);
// Reopen the delivered file and verify the important cached results survived export.
const reopened=await SpreadsheetFile.importXlsx(await FileBlob.load(outputPath));
reopened.recalculate();
const reopenedSummary=reopened.worksheets.getItem('Summary');
for(const [cell,expectedValue]of [['D7',10000],['D9',48000],['D11',61950],['D13',29175],['D16',11050]])close(read(reopenedSummary,cell),expectedValue,`Exported ${cell}`);
const reopenedAssumptions=reopened.worksheets.getItem('Assumptions');
for(const item of expected){val(reopenedAssumptions,'D4',item.case);reopened.recalculate();close(read(reopenedSummary,'D7'),item.dec,'Reopened case recalculation');}
val(reopenedAssumptions,'D4',2);val(reopenedAssumptions,'D6',0);reopened.recalculate();close(read(reopenedSummary,'D13'),39150,'Reopened no-ads stress');
val(reopenedAssumptions,'D6',1);val(reopenedAssumptions,'D7',2);reopened.recalculate();close(read(reopenedSummary,'D13'),34875,'Reopened payout stress');
val(reopenedAssumptions,'D7',1);reopened.recalculate();
try{await fs.copyFile(`${outputPath}.inspect.ndjson`,path.join(workspace,'export-inspect.ndjson'));await fs.unlink(`${outputPath}.inspect.ndjson`);}catch(error){if(error.code!=='ENOENT')throw error;}
console.log(JSON.stringify({outputPath,workspace,exportReopened:true,baselineRestored:true}));
