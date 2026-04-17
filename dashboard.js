// Party-wise sample data. Each row = one party (aggregated), NOT an invoice.
// Replace this array later with real party-wise data.
const PARTY_DATA = [
  { party: "Acme Traders Pvt Ltd",    gstin: "27AACCA1234F1Z5", type: "customer", state: "Maharashtra",   taxable: 1850000, cgst: 166500, sgst: 166500, igst:      0 },
  { party: "Bharat Steel Industries", gstin: "07AABCB5678G2H1", type: "supplier", state: "Delhi",         taxable: 3200000, cgst:      0, sgst:      0, igst: 576000 },
  { party: "Chola Enterprises",       gstin: "33AAACC9012J3K9", type: "customer", state: "Tamil Nadu",    taxable:  980000, cgst:      0, sgst:      0, igst: 176400 },
  { party: "Deccan Logistics",        gstin: "29AADCD3456L4M2", type: "supplier", state: "Karnataka",     taxable: 1420000, cgst:      0, sgst:      0, igst: 255600 },
  { party: "Everest Textiles",        gstin: "27AAECE7890N5P8", type: "customer", state: "Maharashtra",   taxable: 2650000, cgst: 238500, sgst: 238500, igst:      0 },
  { party: "Fortune Foods",           gstin: "24AAFCF2345Q6R3", type: "customer", state: "Gujarat",       taxable:  740000, cgst:      0, sgst:      0, igst: 133200 },
  { party: "Ganges Pharma",           gstin: "19AAGCG6789S7T4", type: "supplier", state: "West Bengal",   taxable: 1980000, cgst:      0, sgst:      0, igst: 356400 },
  { party: "Himalaya Retail",         gstin: "06AAHCH0123U8V5", type: "customer", state: "Haryana",       taxable:  560000, cgst:      0, sgst:      0, igst: 100800 },
  { party: "Indus Motors",            gstin: "27AAICI4567W9X6", type: "supplier", state: "Maharashtra",   taxable: 4100000, cgst: 369000, sgst: 369000, igst:      0 },
  { party: "Jaipur Jewels",           gstin: "08AAJCJ8901Y0Z7", type: "customer", state: "Rajasthan",     taxable: 1275000, cgst:      0, sgst:      0, igst: 229500 },
  { party: "Konkan Chemicals",        gstin: "27AAKCK2345A1B4", type: "supplier", state: "Maharashtra",   taxable:  890000, cgst:  80100, sgst:  80100, igst:      0 },
  { party: "Lucknow Agro",            gstin: "09AALCL6789C2D1", type: "customer", state: "Uttar Pradesh", taxable: 1560000, cgst:      0, sgst:      0, igst: 280800 },
];

const INR = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const NUM = new Intl.NumberFormat("en-IN");

const state = {
  search: "",
  type: "all",
  stateFilter: "all",
};

const charts = {};

function totalTax(p) { return p.cgst + p.sgst + p.igst; }

function filtered() {
  const q = state.search.trim().toLowerCase();
  return PARTY_DATA.filter(p => {
    if (state.type !== "all" && p.type !== state.type) return false;
    if (state.stateFilter !== "all" && p.state !== state.stateFilter) return false;
    if (q && !p.party.toLowerCase().includes(q) && !p.gstin.toLowerCase().includes(q)) return false;
    return true;
  });
}

function populateStates() {
  const sel = document.getElementById("state");
  const states = [...new Set(PARTY_DATA.map(p => p.state))].sort();
  for (const s of states) {
    const opt = document.createElement("option");
    opt.value = s;
    opt.textContent = s;
    sel.appendChild(opt);
  }
}

function renderKpis(rows) {
  const taxable = rows.reduce((a, p) => a + p.taxable, 0);
  const cgst = rows.reduce((a, p) => a + p.cgst, 0);
  const sgst = rows.reduce((a, p) => a + p.sgst, 0);
  const igst = rows.reduce((a, p) => a + p.igst, 0);
  document.getElementById("kpi-parties").textContent = NUM.format(rows.length);
  document.getElementById("kpi-taxable").textContent = INR.format(taxable);
  document.getElementById("kpi-tax").textContent = INR.format(cgst + sgst + igst);
  document.getElementById("kpi-cgst-sgst").textContent = INR.format(cgst + sgst);
  document.getElementById("kpi-igst").textContent = INR.format(igst);
}

function renderTable(rows) {
  const tbody = document.querySelector("#party-table tbody");
  tbody.innerHTML = "";
  const sorted = [...rows].sort((a, b) => totalTax(b) - totalTax(a));
  for (const p of sorted) {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${p.party}</td>
      <td>${p.gstin}</td>
      <td>${p.type}</td>
      <td>${p.state}</td>
      <td class="num">${INR.format(p.taxable)}</td>
      <td class="num">${INR.format(p.cgst)}</td>
      <td class="num">${INR.format(p.sgst)}</td>
      <td class="num">${INR.format(p.igst)}</td>
      <td class="num">${INR.format(totalTax(p))}</td>
    `;
    tr.addEventListener("click", () => showParty(p));
    tbody.appendChild(tr);
  }
}

function renderTopPartiesChart(rows) {
  const top = [...rows].sort((a, b) => totalTax(b) - totalTax(a)).slice(0, 8);
  const ctx = document.getElementById("chart-top-parties");
  const data = {
    labels: top.map(p => p.party),
    datasets: [{
      label: "Total tax",
      data: top.map(totalTax),
      backgroundColor: "#2563eb",
    }],
  };
  if (charts.top) charts.top.destroy();
  charts.top = new Chart(ctx, {
    type: "bar",
    data,
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: c => INR.format(c.parsed.y) } },
      },
      scales: { y: { ticks: { callback: v => INR.format(v) } } },
      onClick: (_, elements) => {
        if (!elements.length) return;
        showParty(top[elements[0].index]);
      },
    },
  });
}

function renderTaxSplitChart(rows) {
  const cgst = rows.reduce((a, p) => a + p.cgst, 0);
  const sgst = rows.reduce((a, p) => a + p.sgst, 0);
  const igst = rows.reduce((a, p) => a + p.igst, 0);
  const ctx = document.getElementById("chart-tax-split");
  if (charts.split) charts.split.destroy();
  charts.split = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: ["CGST", "SGST", "IGST"],
      datasets: [{
        data: [cgst, sgst, igst],
        backgroundColor: ["#10b981", "#6366f1", "#f59e0b"],
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        tooltip: { callbacks: { label: c => `${c.label}: ${INR.format(c.parsed)}` } },
      },
      onClick: (_, elements) => {
        if (!elements.length) return;
        const key = ["cgst", "sgst", "igst"][elements[0].index];
        const contributing = [...rows]
          .filter(p => p[key] > 0)
          .sort((a, b) => b[key] - a[key]);
        showPartyList(`Parties contributing to ${key.toUpperCase()}`, contributing);
      },
    },
  });
}

function renderTypeSplitChart(rows) {
  const byType = { customer: 0, supplier: 0 };
  for (const p of rows) byType[p.type] += totalTax(p);
  const ctx = document.getElementById("chart-type-split");
  if (charts.type) charts.type.destroy();
  charts.type = new Chart(ctx, {
    type: "pie",
    data: {
      labels: ["Customer", "Supplier"],
      datasets: [{
        data: [byType.customer, byType.supplier],
        backgroundColor: ["#0ea5e9", "#ef4444"],
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        tooltip: { callbacks: { label: c => `${c.label}: ${INR.format(c.parsed)}` } },
      },
      onClick: (_, elements) => {
        if (!elements.length) return;
        const type = elements[0].index === 0 ? "customer" : "supplier";
        const parties = [...rows].filter(p => p.type === type).sort((a, b) => totalTax(b) - totalTax(a));
        showPartyList(`${type[0].toUpperCase() + type.slice(1)} parties`, parties);
      },
    },
  });
}

function showParty(p) {
  document.getElementById("drilldown-title").textContent = p.party;
  const body = document.getElementById("drilldown-body");
  body.innerHTML = `
    <div class="drill-grid">
      <div class="label">GSTIN</div><div class="value">${p.gstin}</div>
      <div class="label">Type</div><div class="value">${p.type}</div>
      <div class="label">State</div><div class="value">${p.state}</div>
      <div class="label">Taxable value</div><div class="value">${INR.format(p.taxable)}</div>
      <div class="label">CGST</div><div class="value">${INR.format(p.cgst)}</div>
      <div class="label">SGST</div><div class="value">${INR.format(p.sgst)}</div>
      <div class="label">IGST</div><div class="value">${INR.format(p.igst)}</div>
      <div class="label">Total tax</div><div class="value">${INR.format(totalTax(p))}</div>
    </div>
  `;
  document.getElementById("drilldown").classList.remove("hidden");
}

function showPartyList(title, parties) {
  document.getElementById("drilldown-title").textContent = title;
  const body = document.getElementById("drilldown-body");
  if (!parties.length) {
    body.innerHTML = `<p>No parties.</p>`;
  } else {
    body.innerHTML = `
      <table style="width:100%;border-collapse:collapse;font-size:13px">
        <thead><tr>
          <th style="text-align:left;padding:6px;border-bottom:1px solid #e5e7eb">Party</th>
          <th style="text-align:right;padding:6px;border-bottom:1px solid #e5e7eb">Total tax</th>
        </tr></thead>
        <tbody>
          ${parties.map(p => `
            <tr>
              <td style="padding:6px;border-bottom:1px solid #f1f5f9">${p.party}</td>
              <td style="padding:6px;border-bottom:1px solid #f1f5f9;text-align:right">${INR.format(totalTax(p))}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    `;
  }
  document.getElementById("drilldown").classList.remove("hidden");
}

function render() {
  const rows = filtered();
  renderKpis(rows);
  renderTable(rows);
  renderTopPartiesChart(rows);
  renderTaxSplitChart(rows);
  renderTypeSplitChart(rows);
}

function wireEvents() {
  document.getElementById("search").addEventListener("input", e => {
    state.search = e.target.value;
    render();
  });
  document.getElementById("type").addEventListener("change", e => {
    state.type = e.target.value;
    render();
  });
  document.getElementById("state").addEventListener("change", e => {
    state.stateFilter = e.target.value;
    render();
  });
  document.getElementById("reset").addEventListener("click", () => {
    state.search = "";
    state.type = "all";
    state.stateFilter = "all";
    document.getElementById("search").value = "";
    document.getElementById("type").value = "all";
    document.getElementById("state").value = "all";
    render();
  });
  document.getElementById("drilldown-close").addEventListener("click", () => {
    document.getElementById("drilldown").classList.add("hidden");
  });
  document.getElementById("drilldown").addEventListener("click", e => {
    if (e.target.id === "drilldown") {
      e.currentTarget.classList.add("hidden");
    }
  });
}

populateStates();
wireEvents();
render();
