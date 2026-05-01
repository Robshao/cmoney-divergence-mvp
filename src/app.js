import { backtestRows, notes, rawStocks } from "./data.js";
import { scoreStocks, summarizeBacktest } from "./scoring.js";

const scoredStocks = scoreStocks(rawStocks);
const summary = summarizeBacktest(backtestRows.filter((row) => row.label !== "低背離對照組"));

const state = {
  filter: "all",
  search: "",
  selectedTicker: scoredStocks[0].ticker,
  note: "prd",
};

const stockList = document.querySelector("#stockList");
const detailPanel = document.querySelector("#detailPanel");
const alertCount = document.querySelector("#alertCount");
const backtestReturn = document.querySelector("#backtestReturn");
const searchInput = document.querySelector("#searchInput");
const noteContent = document.querySelector("#noteContent");

function formatScore(value) {
  return `${value > 0 ? "+" : ""}${value.toFixed(2)}`;
}

function formatPercent(value) {
  return `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
}

function makeSparkline(values) {
  const width = 160;
  const height = 42;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const points = values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * width;
      const y = height - ((value - min) / span) * height;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return `
    <svg class="sparkline" viewBox="0 0 ${width} ${height}" role="img" aria-label="7 day sentiment trend">
      <polyline points="${points}" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"></polyline>
    </svg>
  `;
}

function getFilteredStocks() {
  return scoredStocks.filter((stock) => {
    const matchesFilter = state.filter === "all" || stock.alertType === state.filter;
    const query = state.search.trim().toLowerCase();
    const matchesSearch =
      !query ||
      stock.ticker.toLowerCase().includes(query) ||
      stock.name.toLowerCase().includes(query) ||
      stock.sector.toLowerCase().includes(query);

    return matchesFilter && matchesSearch;
  });
}

function renderSummary() {
  alertCount.textContent = scoredStocks.filter((stock) => stock.isAlert).length;
  backtestReturn.textContent = formatPercent(summary.weightedFiveDay);
}

function renderStockList() {
  const stocks = getFilteredStocks();

  if (!stocks.length) {
    stockList.innerHTML = `<div class="empty-state">No matching alerts.</div>`;
    return;
  }

  stockList.innerHTML = stocks
    .map((stock) => {
      const directionLabel =
        stock.alertType === "retailBull"
          ? "散戶看多 / 法人賣超"
          : stock.alertType === "retailBear"
            ? "散戶看空 / 法人買超"
            : "Watch";
      return `
        <button class="stock-row ${stock.ticker === state.selectedTicker ? "selected" : ""}" data-ticker="${stock.ticker}">
          <div>
            <strong>${stock.ticker} ${stock.name}</strong>
            <span>${stock.sector} · ${directionLabel}</span>
          </div>
          <div class="row-score ${stock.divergenceScore < 0 ? "negative" : "positive"} ${Math.abs(stock.divergenceScore) > 1.5 ? "hot" : ""}">
            ${formatScore(stock.divergenceScore)}
          </div>
        </button>
      `;
    })
    .join("");
}

function renderDetail() {
  const stock = scoredStocks.find((item) => item.ticker === state.selectedTicker) || scoredStocks[0];
  const badge =
    stock.alertType === "retailBull"
      ? "Retail crowded, institutions selling"
      : stock.alertType === "retailBear"
        ? "Retail cautious, institutions buying"
        : "Watch mode";

  detailPanel.innerHTML = `
    <div class="detail-head">
      <div>
        <p class="eyebrow">${badge}</p>
        <h2>${stock.ticker} ${stock.name}</h2>
      </div>
      <div class="detail-actions">
        <button class="trade-button">追蹤</button>
        <div class="big-score ${stock.divergenceScore < 0 ? "negative" : "positive"}">${formatScore(stock.divergenceScore)}</div>
      </div>
    </div>

    <div class="signal-grid">
      <div>
        <span>法人 z-score</span>
        <strong>${formatScore(stock.flowZ)}</strong>
      </div>
      <div>
        <span>散戶情緒 z-score</span>
        <strong>${formatScore(stock.sentimentZ)}</strong>
      </div>
      <div>
        <span>5D alpha</span>
        <strong>${formatPercent(stock.fiveDayAlpha)}</strong>
      </div>
      <div>
        <span>量能倍率</span>
        <strong>${stock.volumeRatio.toFixed(2)}x</strong>
      </div>
    </div>

    <div class="explanation">
      <h3>LLM-style Explanation</h3>
      <p>
        ${stock.name} is flagged because retail tone is materially above its peer baseline while institutional
        flow moved the opposite way. Historically, this setup has been worth attention over the next 5-10
        trading days, especially when volume is elevated. [1][2][3]
      </p>
    </div>

    <div class="detail-split">
      <div>
        <h3>7-day sentiment trend</h3>
        ${makeSparkline(stock.spark)}
      </div>
      <div>
        <h3>Citations</h3>
        <ol class="citations">
          ${stock.citations.map((citation) => `<li>${citation}</li>`).join("")}
        </ol>
      </div>
    </div>
  `;
}

function renderBacktest() {
  const chart = document.querySelector("#backtestChart");
  const table = document.querySelector("#backtestTable");

  chart.innerHTML = backtestRows
    .map((row) => {
      const width = Math.min(100, Math.abs(row.fiveDayAlpha) * 28 + 8);
      const className = row.fiveDayAlpha < 0 ? "negative" : "positive";
      return `
        <div class="bar-row">
          <span>${row.label}</span>
          <div class="bar-track"><div class="bar ${className}" style="width:${width}%"></div></div>
          <strong>${formatPercent(row.fiveDayAlpha)}</strong>
        </div>
      `;
    })
    .join("");

  table.innerHTML = backtestRows
    .map(
      (row) => `
        <tr>
          <td>${row.label}</td>
          <td>${row.signals}</td>
          <td>${formatPercent(row.fiveDayAlpha)}</td>
          <td>${formatPercent(row.tenDayAlpha)}</td>
        </tr>
      `,
    )
    .join("");
}

function renderNotes() {
  noteContent.innerHTML = notes[state.note]
    .map(
      ([title, body]) => `
        <div class="note-row">
          <strong>${title}</strong>
          <p>${body}</p>
        </div>
      `,
    )
    .join("");
}

function render() {
  renderSummary();
  renderStockList();
  renderDetail();
  renderBacktest();
  renderNotes();
}

document.addEventListener("click", (event) => {
  const stockRow = event.target.closest(".stock-row");
  if (stockRow) {
    state.selectedTicker = stockRow.dataset.ticker;
    render();
  }

  const segment = event.target.closest(".segment");
  if (segment) {
    state.filter = segment.dataset.filter;
    document.querySelectorAll(".segment").forEach((button) => button.classList.remove("active"));
    segment.classList.add("active");
    render();
  }

  const tab = event.target.closest(".tab");
  if (tab) {
    state.note = tab.dataset.note;
    document.querySelectorAll(".tab").forEach((button) => button.classList.remove("active"));
    tab.classList.add("active");
    renderNotes();
  }

  if (event.target.closest("#resetButton")) {
    state.filter = "all";
    state.search = "";
    searchInput.value = "";
    document.querySelectorAll(".segment").forEach((button) => button.classList.remove("active"));
    document.querySelector('[data-filter="all"]').classList.add("active");
    render();
  }
});

searchInput.addEventListener("input", (event) => {
  state.search = event.target.value;
  renderStockList();
});

render();
