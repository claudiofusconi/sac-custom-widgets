(function () {
    "use strict";

    const template = document.createElement("template");

    template.innerHTML = `
        <style>
            :host {
                display: block;
                padding: 16px;
                font-family: Arial, sans-serif;
                color: #333;
            }

            h3 {
                margin: 0 0 20px;
                font-size: 16px;
            }

            .field {
                margin-bottom: 16px;
            }

            label {
                display: block;
                margin-bottom: 6px;
                font-size: 12px;
                font-weight: 600;
            }

            input, select {
                box-sizing: border-box;
                width: 100%;
                padding: 8px;
                border: 1px solid #ccc;
                border-radius: 5px;
            }

            input[type="checkbox"] {
                width: auto;
            }

            input[type="color"] {
                height: 40px;
                padding: 3px;
            }

            .checkbox {
                display: flex;
                align-items: center;
                gap: 8px;
            }

            .checkbox label {
                margin: 0;
            }
        </style>

        <h3>Configurazione KPI</h3>

        <div class="field">
            <label for="title">Titolo</label>
            <input id="title"
                   type="text"
                   placeholder="Automatico dall'account SAC">
        </div>

        <div class="field">
            <label for="primaryColor">
                Colore principale
            </label>
            <input id="primaryColor" type="color">
        </div>

        <div class="field">
            <label for="backgroundColor">
                Colore sfondo
            </label>
            <input id="backgroundColor" type="color">
        </div>

        <div class="field">
            <label for="numberFormat">
                Formato numerico
            </label>

            <select id="numberFormat">
                <option value="number">Numero</option>
                <option value="currency">Valuta EUR</option>
                <option value="percent">Percentuale</option>
            </select>
        </div>

        <div class="field checkbox">
            <input id="showVariation" type="checkbox">
            <label for="showVariation">
                Mostra variazione
            </label>
        </div>

        <div class="field checkbox">
            <input id="showSparkline" type="checkbox">
            <label for="showSparkline">
                Mostra sparkline
            </label>
        </div>
    `;

    class KPISparklineBuilder extends HTMLElement {

        constructor() {
            super();

            this.attachShadow({ mode: "open" });

            this.shadowRoot.appendChild(
                template.content.cloneNode(true)
            );

            this._properties = {
                title: "",
                primaryColor: "#35d5f0",
                backgroundColor: "#20364a",
                numberFormat: "number",
                showVariation: true,
                showSparkline: true
            };

            this._syncControls();

            this.shadowRoot
                .querySelectorAll("input, select")
                .forEach(element => {
                    element.addEventListener(
                        "change",
                        () => this._emitChanges()
                    );
                });
        }

        onCustomWidgetAfterUpdate(changedProperties) {
            Object.assign(
                this._properties,
                changedProperties
            );

            this._syncControls();
        }

        _syncControls() {
            const root = this.shadowRoot;

            root.getElementById("title").value =
                this._properties.title ?? "";

            root.getElementById("primaryColor").value =
                this._properties.primaryColor;

            root.getElementById("backgroundColor").value =
                this._properties.backgroundColor;

            root.getElementById("numberFormat").value =
                this._properties.numberFormat;

            root.getElementById("showVariation").checked =
                this._properties.showVariation;

            root.getElementById("showSparkline").checked =
                this._properties.showSparkline;
        }

        _emitChanges() {
            const root = this.shadowRoot;

            const properties = {
                title:
                    root.getElementById("title").value,

                primaryColor:
                    root.getElementById("primaryColor").value,

                backgroundColor:
                    root.getElementById("backgroundColor").value,

                numberFormat:
                    root.getElementById("numberFormat").value,

                showVariation:
                    root.getElementById("showVariation").checked,

                showSparkline:
                    root.getElementById("showSparkline").checked
            };

            Object.assign(this._properties, properties);

            this.dispatchEvent(
                new CustomEvent("propertiesChanged", {
                    detail: {
                        properties: properties
                    }
                })
            );
        }
    }

    if (!customElements.get(
        "com-sap-sac-kpi-sparkline-builder"
    )) {
        customElements.define(
            "com-sap-sac-kpi-sparkline-builder",
            KPISparklineBuilder
        );
    }
})();
