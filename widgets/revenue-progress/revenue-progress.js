(() => {
  "use strict";
  const template = document.createElement("template");
  template.innerHTML = `
    <style>
      :host { display:block; width:100%; height:100%; font-family:Arial,sans-serif; }
      .card { box-sizing:border-box; width:100%; height:100%; min-height:160px; padding:20px;
        border-radius:16px; background:#20364a; color:white; display:flex;
        flex-direction:column; gap:14px; overflow:hidden; }
      .title { font-size:13px; font-weight:700; letter-spacing:.6px; }
      .values { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; }
      .label { font-size:12px; color:#c3d4e2; overflow-wrap:anywhere; }
      .value { font-size:clamp(16px,3vw,26px); font-weight:700; overflow-wrap:anywhere; }
      .progress { height:13px; border-radius:20px; background:#40556a; overflow:hidden; }
      .fill { width:0; height:100%; background:#35d5f0; border-radius:inherit; transition:width .25s; }
      .footer { display:flex; align-items:center; justify-content:space-between; gap:8px; }
      .percentage { font-size:22px; font-weight:700; }
      .status { font-size:12px; color:#c3d4e2; }
      @media(max-width:240px) { .card { padding:12px; } .values { grid-template-columns:1fr; } }
    </style>
    <section class="card">
      <div class="title" id="title"></div>
      <div class="values">
        <div><div class="label" id="revenueLabel">Revenue</div><div class="value" id="revenue">N/D</div></div>
        <div><div class="label" id="budgetLabel">Budget</div><div class="value" id="budget">N/D</div></div>
      </div>
      <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div class="fill" id="fill"></div></div>
      <div class="footer"><span class="percentage" id="percentage">N/D</span><span class="status" id="status"></span></div>
    </section>`;

  class RevenueProgress extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: "open" });
      this.shadowRoot.appendChild(template.content.cloneNode(true));
      this._props = { title: "", primaryColor: "#35d5f0", backgroundColor: "#20364a",
        showPercentage: true, numberFormat: "number" };
    }
    connectedCallback() { this.render(); }
    onCustomWidgetAfterUpdate(changedProperties) {
      Object.assign(this._props, changedProperties || {});
      this.render();
    }
    format(value) {
      if (!Number.isFinite(value)) return "N/D";
      const mode = this._props.numberFormat;
      const options = mode === "currency" ? { style: "currency", currency: "EUR", maximumFractionDigits: 2 }
        : { maximumFractionDigits: 2 };
      const result = new Intl.NumberFormat("it-IT", options).format(value);
      return mode === "percent" ? result + "%" : result;
    }
    render() {
      const root = this.shadowRoot;
      const el = id => root.getElementById(id);
      el("title").textContent = String(this._props.title || "").trim() || "REVENUE VS BUDGET";
      const color = value => /^#[0-9a-fA-F]{6}$/.test(value) ? value : null;
      root.querySelector(".card").style.backgroundColor = color(this._props.backgroundColor) || "#20364a";
      el("fill").style.backgroundColor = color(this._props.primaryColor) || "#35d5f0";
      el("revenue").textContent = el("budget").textContent = el("percentage").textContent = "N/D";
      el("fill").style.width = "0%";
      const track = root.querySelector(".progress");
      track.setAttribute("aria-valuenow", "0");
      el("status").textContent = "";
      el("revenueLabel").textContent = "Revenue";
      el("budgetLabel").textContent = "Budget";
      el("percentage").style.display = this._props.showPercentage === false ? "none" : "";
      const binding = this.progressData;
      if (!binding || !Array.isArray(binding.data) || !binding.data.length) {
        el("status").textContent = "Dati SAC non disponibili";
        return;
      }
      const metadata = binding.metadata || {};
      const aliases = metadata.feeds?.measures?.values;
      if (!Array.isArray(aliases) || aliases.length !== 2 || aliases[0] === aliases[1]) {
        el("status").textContent = "Selezionare due Account";
        return;
      }
      const [revenueAlias, budgetAlias] = aliases;
      el("revenueLabel").textContent = metadata.mainStructureMembers?.[revenueAlias]?.label || "Revenue";
      el("budgetLabel").textContent = metadata.mainStructureMembers?.[budgetAlias]?.label || "Budget";
      const sum = alias => {
        let total = 0, count = 0;
        for (const row of binding.data) {
          const raw = row?.[alias]?.raw;
          if (typeof raw === "number" && Number.isFinite(raw)) { total += raw; count++; }
        }
        return count && Number.isFinite(total) ? total : null;
      };
      const revenue = sum(revenueAlias), budget = sum(budgetAlias);
      el("revenue").textContent = this.format(revenue);
      el("budget").textContent = this.format(budget);
      if (revenue === null || budget === null) {
        el("status").textContent = "Valori non disponibili";
        return;
      }
      if (budget === 0) {
        el("status").textContent = "Budget pari a zero";
        return;
      }
      const percentage = revenue / budget * 100;
      if (!Number.isFinite(percentage)) {
        el("status").textContent = "Rapporto non disponibile";
        return;
      }
      el("percentage").textContent = new Intl.NumberFormat("it-IT", { maximumFractionDigits: 2 }).format(percentage) + "%";
      const width = Math.max(0, Math.min(100, percentage));
      el("fill").style.width = width + "%";
      track.setAttribute("aria-valuenow", String(width));
      track.setAttribute("aria-valuetext", el("percentage").textContent);
      if (percentage < 0) el("status").textContent = "Valore negativo";
    }
  }
  if (!customElements.get("com-sap-sac-revenue-progress"))
    customElements.define("com-sap-sac-revenue-progress", RevenueProgress);
})();
