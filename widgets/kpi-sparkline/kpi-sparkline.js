(function () {
    const template = document.createElement("template");

    template.innerHTML = `
        <style>
            :host {
                display: block;
                width: 100%;
                height: 100%;
                font-family: Arial, sans-serif;
            }

            .card {
                box-sizing: border-box;
                width: 100%;
                height: 100%;
                min-height: 150px;
                padding: 16px;
                border-radius: 16px;
                border: 1px solid #334b63;
                background: linear-gradient(
                    145deg, #20364a, #111d2c
                );
                color: white;
                overflow: hidden;
                display: flex;
                flex-direction: column;
            }

            .title {
                font-size: 12px;
                font-weight: 600;
                letter-spacing: 0.3px;
                margin-bottom: 14px;
            }

            .value {
                font-size: 28px;
                font-weight: 700;
                margin-bottom: 8px;
            }

            .variation {
                display: flex;
                align-items: center;
                gap: 8px;
                font-size: 11px;
                color: #aab9c8;
            }

            .badge {
                background: #174f47;
                color: #35d6a0;
                padding: 3px 6px;
                border-radius: 5px;
                font-weight: bold;
            }

            .sparkline {
                width: 100%;
                height: 55px;
                margin-top: 10px;
                overflow: visible;
            }

            .status {
                font-size: 11px;
                color: #aab9c8;
                margin-top: 6px;
            }
        </style>

        <div class="card">
            <div class="title" id="title"></div>
            <div class="value" id="value"></div>

            <div class="variation">
                <span class="badge" id="variation"></span>
                <span id="variationLabel"></span>
            </div>

            <svg class="sparkline"
                 viewBox="0 0 300 100"
                 preserveAspectRatio="none">

                <defs>
                    <linearGradient id="sparkGradient"
                        x1="0" y1="0" x2="0" y2="1">

                        <stop offset="0%"
                            stop-color="#35d5f0"
                            stop-opacity="0.30"/>

                        <stop offset="100%"
                            stop-color="#35d5f0"
                            stop-opacity="0"/>
                    </linearGradient>
                </defs>

                <path id="sparkArea"
                    fill="url(#sparkGradient)"/>

                <path id="sparkLine"
                    fill="none"
                    stroke="#35d5f0"
                    stroke-width="3"
                    stroke-linecap="round"/>
            </svg>

            <div class="status" id="status"></div>
        </div>
    `;

    class SACKPISparkline extends HTMLElement {

        constructor() {
            super();

            this.attachShadow({ mode: "open" });

            this.shadowRoot.appendChild(
                template.content.cloneNode(true)
            );

            this._props = {
                title: "FATTURATO MENSILE"
            };
        }

        connectedCallback() {
            this.render();
        }

        onCustomWidgetAfterUpdate(changedProperties) {
            Object.assign(this._props, changedProperties);
            this.render();
        }

        render() {
            const root = this.shadowRoot;

            root.getElementById("title").textContent =
                this._props.title || "FATTURATO MENSILE";

            const binding = this.kpiData;

            if (!binding || !Array.isArray(binding.data)) {
                this.showEmpty("In attesa del collegamento dati");
                return;
            }

            const rows = binding.data;

            const measureAliases =
                binding.metadata?.feeds?.measures?.values || [];

            if (rows.length === 0 || measureAliases.length === 0) {
                this.showEmpty("Nessun dato disponibile");
                return;
            }

            const measureKey = measureAliases[0];

            const validRows = rows.filter(row =>
                Number.isFinite(row[measureKey]?.raw)
            );

            if (validRows.length === 0) {
                this.showEmpty("Nessun valore numerico disponibile");
                return;
            }

            const values = validRows.map(row =>
                row[measureKey].raw
            );

            const total = values.reduce(
                (sum, value) => sum + value, 0
            );

            const formatter = new Intl.NumberFormat("it-IT", {
                maximumFractionDigits: 2
            });

            root.getElementById("value").textContent =
                formatter.format(total);

            root.getElementById("variation").textContent = "N/D";

            root.getElementById("variationLabel").textContent =
                "Variazione da configurare";

            const dimensions =
                binding.metadata?.feeds?.dimensions?.values || [];

            if (dimensions.length > 0 && values.length >= 2) {
                this.renderSparkline(values);

                root.getElementById("status").textContent =
                    "Andamento dei dati restituiti da SAC";
            } else {
                this.clearSparkline();

                root.getElementById("status").textContent =
                    "Seleziona una dimensione temporale";
            }
        }

        showEmpty(message) {
            const root = this.shadowRoot;

            root.getElementById("value").textContent = "N/D";
            root.getElementById("variation").textContent = "";
            root.getElementById("variationLabel").textContent = "";

            root.getElementById("status").textContent = message;

            this.clearSparkline();
        }

        clearSparkline() {
            this.shadowRoot.getElementById("sparkLine")
                .setAttribute("d", "");

            this.shadowRoot.getElementById("sparkArea")
                .setAttribute("d", "");
        }

        renderSparkline(data) {
            if (!Array.isArray(data) || data.length < 2) {
                this.clearSparkline();
                return;
            }

            const min = Math.min(...data);
            const max = Math.max(...data);
            const range = max - min || 1;

            const points = data.map((value, index) => {
                const x = index * 300 / (data.length - 1);
                const y = 85 - ((value - min) / range) * 65;

                return `${x},${y}`;
            });

            const linePath = "M " + points.join(" L ");
            const areaPath =
                linePath + " L 300,100 L 0,100 Z";

            this.shadowRoot.getElementById("sparkLine")
                .setAttribute("d", linePath);

            this.shadowRoot.getElementById("sparkArea")
                .setAttribute("d", areaPath);
        }
    }

    if (!customElements.get("com-sap-sac-kpi-sparkline")) {
        customElements.define(
            "com-sap-sac-kpi-sparkline",
            SACKPISparkline
        );
    }
})();
