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
                    145deg,
                    #20364a,
                    #111d2c
                );
                color: white;
                overflow: hidden;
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
            }
        </style>

        <div class="card">
            <div class="title" id="title"></div>

            <div class="value" id="value"></div>

            <div class="variation">
                <span class="badge" id="variation"></span>
                <span id="variationLabel"></span>
            </div>

            <svg
                class="sparkline"
                viewBox="0 0 300 100"
                preserveAspectRatio="none"
                aria-label="Andamento temporale"
            >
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
                title: "FATTURATO MENSILE",
                value: "€148.500",
                variation: "+24%",
                variationLabel: "vs mese prec.",
                trendData: [15, 30, 25, 48, 35, 55, 45, 75]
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
                this._props.title;

            root.getElementById("value").textContent =
                this._props.value;

            root.getElementById("variation").textContent =
                this._props.variation;

            root.getElementById("variationLabel").textContent =
                this._props.variationLabel;

            this.renderSparkline();
        }

        renderSparkline() {
            const data = this._props.trendData;

            if (!Array.isArray(data) || data.length < 2) {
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

            const linePath =
                "M " + points.join(" L ");

            const areaPath =
                linePath + " L 300,100 L 0,100 Z";

            this.shadowRoot
                .getElementById("sparkLine")
                .setAttribute("d", linePath);

            this.shadowRoot
                .getElementById("sparkArea")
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
