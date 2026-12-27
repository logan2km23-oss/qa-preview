// 뉴모피즘 캘린더 위젯 (Scriptable용)
// 홈 화면 큰 위젯(Large)에 추가해서 사용. 일요일 시작, 오늘 주황 강조,
// 아이폰 캘린더 일정이 있는 날에 캘린더 색 점 표시, 하단에 다음 일정.

const dark = Device.isUsingDarkAppearance();
const C = {
  bg: new Color(dark ? "#20242f" : "#e9edf3"),
  panel: new Color(dark ? "#1d212c" : "#e6eaf1"),
  text: new Color(dark ? "#e8ebf4" : "#39415a"),
  muted: new Color(dark ? "#8b94ab" : "#9aa4ba"),
  dim: new Color(dark ? "#565f76" : "#c3cad9"),
  accent: new Color("#ff5a2a"),
  pill: new Color(dark ? "#333a4c" : "#ffffff"),
};

const now = new Date();
const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
const first = new Date(today.getFullYear(), today.getMonth(), 1);
const last = new Date(today.getFullYear(), today.getMonth() + 1, 0);
const gridStart = new Date(first); gridStart.setDate(first.getDate() - first.getDay());
const rows = Math.ceil((first.getDay() + last.getDate()) / 7);
const gridEnd = new Date(gridStart); gridEnd.setDate(gridStart.getDate() + rows * 7);

// 일정 가져오기 (달력 범위 + 다음 일정 탐색용 45일)
let events = [];
try {
  const fetchEnd = new Date(gridEnd); fetchEnd.setDate(fetchEnd.getDate() + 45);
  events = await CalendarEvent.between(gridStart, fetchEnd);
} catch (e) { events = []; }

function dayKey(d) { return d.getFullYear() + "-" + d.getMonth() + "-" + d.getDate(); }
const byDay = {};
for (const ev of events) {
  // 여러 날에 걸친 일정은 걸친 날짜마다 점 표시
  const s = new Date(ev.startDate.getFullYear(), ev.startDate.getMonth(), ev.startDate.getDate());
  const e = new Date(ev.endDate.getFullYear(), ev.endDate.getMonth(), ev.endDate.getDate());
  for (let d = new Date(s); d <= e && d < gridEnd; d.setDate(d.getDate() + 1)) {
    if (d < gridStart) continue;
    const k = dayKey(d);
    if (!byDay[k]) byDay[k] = [];
    let col = C.accent;
    try { if (ev.calendar && ev.calendar.color) col = ev.calendar.color; } catch (err) {}
    if (byDay[k].length < 3) byDay[k].push(col);
  }
}

// 다음 일정
const upcoming = events
  .filter(ev => ev.endDate > now)
  .sort((a, b) => a.startDate - b.startDate)[0];

const w = new ListWidget();
w.backgroundColor = C.bg;
w.setPadding(16, 16, 14, 16);
// 자정 지나면 새로고침
const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);
w.refreshAfterDate = tomorrow;

// 헤더: 2026년 12월        ●
const head = w.addStack();
head.layoutHorizontally();
head.centerAlignContent();
const title = head.addText(today.getFullYear() + "년 " + (today.getMonth() + 1) + "월");
title.font = Font.boldSystemFont(17);
title.textColor = C.text;
head.addSpacer();
const dot = head.addText("●");
dot.font = Font.systemFont(11);
dot.textColor = C.accent;

w.addSpacer(10);

// 달력 패널
const panel = w.addStack();
panel.layoutVertically();
panel.backgroundColor = C.panel;
panel.cornerRadius = 20;
panel.setPadding(10, 6, 8, 6);

const DOW = ["S", "M", "T", "W", "T", "F", "S"];
const dowRow = panel.addStack();
dowRow.layoutHorizontally();
for (let i = 0; i < 7; i++) {
  const cell = dowRow.addStack();
  cell.size = new Size(42, 18);
  cell.centerAlignContent();
  const t = cell.addText(DOW[i]);
  t.font = Font.boldSystemFont(12);
  t.textColor = (i === 0 || i === 6) ? C.accent : C.muted;
  t.centerAlignText();
  if (i < 6) dowRow.addSpacer();
}
panel.addSpacer(2);

for (let r = 0; r < rows; r++) {
  const row = panel.addStack();
  row.layoutHorizontally();
  for (let i = 0; i < 7; i++) {
    const d = new Date(gridStart);
    d.setDate(gridStart.getDate() + r * 7 + i);
    const isToday = dayKey(d) === dayKey(today);
    const inMonth = d.getMonth() === today.getMonth();

    const cell = row.addStack();
    cell.layoutVertically();
    cell.size = new Size(42, 40);
    cell.centerAlignContent();

    const numWrap = cell.addStack();
    numWrap.size = new Size(34, 30);
    numWrap.centerAlignContent();
    if (isToday) {
      numWrap.backgroundColor = C.pill;
      numWrap.cornerRadius = 15;
    }
    numWrap.addSpacer();
    const num = numWrap.addText(String(d.getDate()));
    num.font = isToday ? Font.boldSystemFont(16) : Font.systemFont(16);
    num.textColor = isToday ? C.accent : (inMonth ? C.text : C.dim);
    num.centerAlignText();
    numWrap.addSpacer();

    const dots = byDay[dayKey(d)] || [];
    const dotRow = cell.addStack();
    dotRow.layoutHorizontally();
    dotRow.size = new Size(42, 8);
    dotRow.addSpacer();
    for (const col of dots) {
      const dt = dotRow.addText("●");
      dt.font = Font.systemFont(5);
      dt.textColor = col;
    }
    dotRow.addSpacer();

    if (i < 6) row.addSpacer();
  }
}

w.addSpacer(12);

// 하단 다음 일정 바
const bar = w.addStack();
bar.layoutHorizontally();
bar.centerAlignContent();
bar.backgroundColor = C.panel;
bar.cornerRadius = 16;
bar.setPadding(11, 14, 11, 14);

const accentBar = bar.addStack();
accentBar.size = new Size(4, 22);
accentBar.backgroundColor = C.accent;
accentBar.cornerRadius = 2;
bar.addSpacer(10);

if (upcoming) {
  const s = upcoming.startDate;
  const sameDay = dayKey(s) === dayKey(today);
  const dateLabel = sameDay ? "오늘" : (s.getMonth() + 1) + "월 " + s.getDate() + "일";
  const timeLabel = upcoming.isAllDay
    ? "종일"
    : String(s.getHours()).padStart(2, "0") + ":" + String(s.getMinutes()).padStart(2, "0");
  const when = bar.addText(dateLabel + " " + timeLabel + "  ");
  when.font = Font.boldSystemFont(14);
  when.textColor = C.accent;
  const what = bar.addText(upcoming.title || "일정");
  what.font = Font.systemFont(14);
  what.textColor = C.text;
  what.lineLimit = 1;
} else {
  const none = bar.addText("다가오는 일정 없음");
  none.font = Font.systemFont(14);
  none.textColor = C.muted;
}
bar.addSpacer();

if (config.runsInWidget) {
  Script.setWidget(w);
} else {
  await w.presentLarge();
}
Script.complete();
