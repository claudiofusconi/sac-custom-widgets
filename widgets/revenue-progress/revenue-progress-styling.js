(() => {
  "use strict";
  const template = document.createElement("template");
  template.innerHTML = `
    <style>
      :host { display:block; box-sizing:border-box; padding:16px; font-family:Arial,sans-serif; color:#333; }
      h3 { margin:0 0 20px; font-size:16px; }
      .field { margin-bottom:16px; }
      label { display:block; margin-bottom:6px; font-size:12px; font-weight:600; }
      input, select { box-sizing:border-box; width:100%; padding:8px; border:1px solid #ccc; border-radius:5px; }
      input[type=color] { height:40px; padding:3px; }
      input[type=checkbox] { width:auto; }
      .checkbox { display:flex; align-items:center; gap:8px; }
      .checkbox label { margin:0; }
    </style>
    <h3>Stile Revenue Progress</h3>
    <div class="field"><label for="title">Titolo</label><input id="title" type="text" placeholder="REVENUE VS BUDGET"></div>
    <div class="field"><label for="primaryColor">Colore barra</label><input id="primaryColor" type="color"></div>
    <div class="field"><label for="backgroundColor">Colore sfondo</label><input id="backgroundColor" type="color"></div>
    <div class="field checkbox"><input id="showPercentage" type="checkbox"><label for="showPercentage">Mostra percentuale</label></div>
    <div class="field"><label for="numberFormat">Formato numerico</label>
      <select id="numberFormat">
        <option value="number">Numero</option>
        <option value="currency">Valuta EUR</option>
        <option value="percent">Percentuale</option>
      </select>
    </div>`;
 
  class RevenueProgressStyling extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: "open" });
      this.shadowRoot.appendChild(template.content.cloneNode(true));
      this._properties = { title: "", primaryColor: "#35d5f0", backgroundColor: "#20364a",
        showPercentage: true, numberFormat: "number" };
      this._syncControls();
      this.shadowRoot.querySelectorAll("input,select").forEach(control => {
        control.addEventListener("change", () => this._emitChanges());
      });
    }
    onCustomWidgetAfterUpdate(changedProperties) {
      Object.assign(this._properties, changedProperties || {});
      this._syncControls();
    }
    _syncControls() {
      const root = this.shadowRoot;
      const isColor = value => /^#[0-9a-fA-F]{6}$/.test(value);
      root.getElementById("title").value = this._properties.title ?? "";
      root.getElementById("primaryColor").value =
        isColor(this._properties.primaryColor) ? this._properties.primaryColor : "#35d5f0";
      root.getElementById("backgroundColor").value =
        isColor(this._properties.backgroundColor) ? this._properties.backgroundColor : "#20364a";
      root.getElementById("showPercentage").checked = this._properties.showPercentage !== false;
      const format = this._properties.numberFormat;
      root.getElementById("numberFormat").value =
        ["number", "currency", "percent"].includes(format) ? format : "number";
    }
    _emitChanges() {
      const root = this.shadowRoot;
      const properties = {
        title: root.getElementById("title").value,
        primaryColor: root.getElementById("primaryColor").value,
        backgroundColor: root.getElementById("backgroundColor").value,
        showPercentage: root.getElementById("showPercentage").checked,
        numberFormat: root.getElementById("numberFormat").value
      };
      Object.assign(this._properties, properties);
      this.dispatchEvent(new CustomEvent("propertiesChanged", { detail: { properties } }));
    }
  }
 
  if (!customElements.get("com-sap-sac-revenue-progress-styling")) {
    customElements.define("com-sap-sac-revenue-progress-styling", RevenueProgressStyling);
  }
})();