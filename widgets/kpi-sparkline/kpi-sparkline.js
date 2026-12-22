(function () {
    "use strict";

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

            .badge.negative {
                background: #593039;
                color: #ff8585;
            }

            .badge.neutral {
                background: #34465a;
                color: #c0cbd8;
            }

            .sparkline {
                width: 100%;
                height: 55px;
                margin-top: 10px;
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
                 preserveAspectRatio="none"
                 role="img"
                 aria-label="Andamento mensile">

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
                title: "",
                primaryColor: "#35d5f0",
                backgroundColor: "#20364a",
                numberFormat: "number",
                showVariation: true,
                showSparkline: true
            };
        }

        connectedCallback() {
            this.render();
        }

        onCustomWidgetAfterUpdate(changedProperties) {
            Object.assign(this._props, changedProperties);
            this.render();
        }

        // --------------------------------------------------
        // CONFIGURAZIONE GRAFICA
        // --------------------------------------------------

        applyAppearance() {
            const root = this.shadowRoot;

            const primaryColor =
                this._props.primaryColor || "#35d5f0";

            const backgroundColor =
                this._props.backgroundColor || "#20364a";

            const showVariation =
                this._props.showVariation !== false;

            const showSparkline =
                this._props.showSparkline !== false;

            // Titolo provvisorio.
            // Viene sostituito con il nome dell'account SAC
            // nel metodo render(), se disponibile.

            root.getElementById("title").textContent =
                this._props.title?.trim() || "KPI";

            root.querySelector(".card").style.background =
                `linear-gradient(
                    145deg,
                    ${backgroundColor},
                    #111d2c
                )`;

            root.getElementById("sparkLine")
                .setAttribute("stroke", primaryColor);

            root.querySelectorAll("#sparkGradient stop")
                .forEach(stop => {
                    stop.setAttribute(
                        "stop-color",
                        primaryColor
                    );
                });

            root.querySelector(".variation").style.display =
                showVariation ? "flex" : "none";

            root.querySelector(".sparkline").style.display =
                showSparkline ? "block" : "none";
        }

        // --------------------------------------------------
        // FORMATTAZIONE NUMERICA
        // --------------------------------------------------

        formatValue(value) {
            const numberFormat =
                this._props.numberFormat || "number";

            switch (numberFormat) {

                case "currency":
                    return new Intl.NumberFormat(
                        "it-IT",
                        {
                            style: "currency",
                            currency: "EUR",
                            maximumFractionDigits: 2
                        }
                    ).format(value);

                case "percent":
                    return new Intl.NumberFormat(
                        "it-IT",
                        {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2
                        }
                    ).format(value) + "%";

                default:
                    return new Intl.NumberFormat(
                        "it-IT",
                        {
                            maximumFractionDigits: 2
                        }
                    ).format(value);
            }
        }

        // --------------------------------------------------
        // RENDER PRINCIPALE
        // --------------------------------------------------

        render() {
            const root = this.shadowRoot;

            this.applyAppearance();

            const binding = this.kpiData;

            if (!binding || !Array.isArray(binding.data)) {
                this.showEmpty("In attesa dei dati SAC");
                return;
            }

            const metadata = binding.metadata || {};

            const measureAliases =
                metadata.feeds?.measures?.values || [];

            const dimensionAliases =
                metadata.feeds?.dimensions?.values || [];

            if (
                measureAliases.length !== 1 ||
                dimensionAliases.length !== 2
            ) {
                this.showEmpty(
                    "Seleziona un account, Anno e Mese"
                );
                return;
            }

            const measureKey = measureAliases[0];

            // --------------------------------------------------
            // TITOLO AUTOMATICO DALL'ACCOUNT SAC
            // --------------------------------------------------

            const accountInfo =
                metadata.mainStructureMembers?.[measureKey];

            const accountLabel =
                accountInfo?.label || "KPI";

            // Il titolo personalizzato ha la precedenza.
            // Se vuoto, viene utilizzato il nome dell'account.

            root.getElementById("title").textContent =
                this._props.title?.trim() || accountLabel;

            // --------------------------------------------------
            // IDENTIFICAZIONE DELLE DIMENSIONI
            // --------------------------------------------------

            const dimensions = dimensionAliases.map(alias => {
                const info =
                    metadata.dimensions?.[alias] || {};

                return {
                    alias,
                    description: String(
                        info.description || ""
                    ).toLowerCase(),
                    id: String(
                        info.id || ""
                    ).toLowerCase()
                };
            });

            const isYear = d =>
                d.description.includes("anno") ||
                d.description.includes("year") ||
                d.id.includes("0calyear");

            const isMonth = d =>
                d.description.includes("mese") ||
                d.description.includes("month") ||
                d.id.includes("0calmonth");

            const yearDimension =
                dimensions.find(isYear);

            const monthDimension =
                dimensions.find(isMonth);

            if (
                !yearDimension ||
                !monthDimension ||
                yearDimension.alias === monthDimension.alias
            ) {
                this.showEmpty(
                    "Dimensioni Anno/Mese non riconosciute"
                );
                return;
            }

            const yearKey = yearDimension.alias;
            const monthKey = monthDimension.alias;

            // --------------------------------------------------
            // RAGGRUPPAMENTO PER ANNO / MESE
            // --------------------------------------------------

            const periods = new Map();

            for (const row of binding.data) {

                const year = this.parsePeriod(
                    row[yearKey],
                    "year"
                );

                const month = this.parsePeriod(
                    row[monthKey],
                    "month"
                );

                const value = row[measureKey]?.raw;

                if (
                    !Number.isInteger(year) ||
                    year < 1900 ||
                    year > 9999 ||
                    !Number.isInteger(month) ||
                    month < 1 ||
                    month > 12 ||
                    typeof value !== "number" ||
                    !Number.isFinite(value)
                ) {
                    continue;
                }

                const key = year * 100 + month;

                if (!periods.has(key)) {
                    periods.set(key, {
                        year,
                        month,
                        value: 0
                    });
                }

                periods.get(key).value += value;
            }

            const ordered =
                Array.from(periods.values())
                    .sort((a, b) =>
                        a.year - b.year ||
                        a.month - b.month
                    );

            if (ordered.length === 0) {
                this.showEmpty(
                    "Nessun periodo mensile valido"
                );
                return;
            }

            // --------------------------------------------------
            // KPI ULTIMO MESE
            // --------------------------------------------------

            const latest =
                ordered[ordered.length - 1];

            root.getElementById("value").textContent =
                this.formatValue(latest.value);

            // --------------------------------------------------
            // MESE PRECEDENTE
            // --------------------------------------------------

            const previousDate = new Date(
                Date.UTC(
                    latest.year,
                    latest.month - 2,
                    1
                )
            );

            const previousYear =
                previousDate.getUTCFullYear();

            const previousMonth =
                previousDate.getUTCMonth() + 1;

            const previous = ordered.find(p =>
                p.year === previousYear &&
                p.month === previousMonth
            );

            this.renderVariation(latest, previous);

            // --------------------------------------------------
            // SPARKLINE
            // --------------------------------------------------

            if (this._props.showSparkline !== false) {
                this.renderSparkline(ordered);
            } else {
                this.clearSparkline();
            }

            // --------------------------------------------------
            // PERIODO VISUALIZZATO
            // --------------------------------------------------

            const monthLabel =
                new Intl.DateTimeFormat(
                    "it-IT",
                    {
                        month: "long",
                        year: "numeric",
                        timeZone: "UTC"
                    }
                ).format(
                    new Date(
                        Date.UTC(
                            latest.year,
                            latest.month - 1,
                            1
                        )
                    )
                );

            root.getElementById("status").textContent =
                "Periodo: " + monthLabel;
        }

        // --------------------------------------------------
        // PARSING ANNO / MESE
        // --------------------------------------------------

        parsePeriod(member, type) {
            if (!member) return null;

            const candidates = [
                member.label,
                member.id
            ];

            for (const candidate of candidates) {
                if (candidate == null) continue;

                const text =
                    String(candidate).trim();

                if (type === "year") {
                    const match = text.match(
                        /(?:^|[^\d])((?:19|20)\d{2})(?!\d)/
                    );

                    if (match) {
                        return Number(match[1]);
                    }
                }

                if (type === "month") {

                    if (/^\d{1,2}$/.test(text)) {
                        return Number(text);
                    }

                    const match = text.match(
                        /&\[(\d{1,2})\]/
                    );

                    if (match) {
                        return Number(match[1]);
                    }
                }
            }

            return null;
        }

        // --------------------------------------------------
        // VARIAZIONE MENSILE
        // --------------------------------------------------

        renderVariation(latest, previous) {
            const root = this.shadowRoot;

            const badge =
                root.getElementById("variation");

            const label =
                root.getElementById("variationLabel");

            badge.className = "badge";

            if (!previous) {
                badge.textContent = "N/D";
                badge.classList.add("neutral");

                label.textContent =
                    "mese precedente non disponibile";

                return;
            }

            if (previous.value === 0) {
                badge.textContent = "N/D";
                badge.classList.add("neutral");

                label.textContent =
                    "mese precedente pari a zero";

                return;
            }

            const variation =
                ((latest.value - previous.value) /
                    Math.abs(previous.value)) * 100;

            const formatted =
                new Intl.NumberFormat(
                    "it-IT",
                    {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    }
                ).format(Math.abs(variation));

            const sign =
                variation > 0 ? "+" :
                variation < 0 ? "-" : "";

            badge.textContent =
                sign + formatted + "%";

            if (variation < 0) {
                badge.classList.add("negative");
            } else if (variation === 0) {
                badge.classList.add("neutral");
            }

            label.textContent =
                "vs mese prec.";
        }

        // --------------------------------------------------
        // SPARKLINE
        // --------------------------------------------------

        renderSparkline(periods) {
            const root = this.shadowRoot;

            this.clearSparkline();

            if (periods.length < 2) {
                return;
            }

            const values =
                periods.map(p => p.value);

            const min = Math.min(...values);
            const max = Math.max(...values);

            const range = max - min || 1;

            const firstIndex =
                periods[0].year * 12 +
                periods[0].month;

            const last =
                periods[periods.length - 1];

            const lastIndex =
                last.year * 12 +
                last.month;

            const span =
                lastIndex - firstIndex;

            if (span <= 0) return;

            const points = periods.map(p => {

                const index =
                    p.year * 12 + p.month;

                const x =
                    ((index - firstIndex) / span) * 300;

                const y =
                    85 - ((p.value - min) / range) * 65;

                return { x, y };
            });

            const segments = [];
            let current = [];

            points.forEach((point, i) => {

                if (i > 0) {
                    const prev = periods[i - 1];
                    const curr = periods[i];

                    const diff =
                        (curr.year * 12 + curr.month) -
                        (prev.year * 12 + prev.month);

                    if (diff !== 1) {
                        if (current.length) {
                            segments.push(current);
                        }
                        current = [];
                    }
                }

                current.push(point);
            });

            if (current.length) {
                segments.push(current);
            }

            const linePath = segments.map(segment =>
                segment.map((p, i) =>
                    (i === 0 ? "M " : "L ") +
                    p.x + "," + p.y
                ).join(" ")
            ).join(" ");

            const areaPath = segments
                .filter(segment => segment.length >= 2)
                .map(segment => {

                    const first = segment[0];

                    const lastPoint =
                        segment[segment.length - 1];

                    const path = segment.map((p, i) =>
                        (i === 0 ? "M " : "L ") +
                        p.x + "," + p.y
                    ).join(" ");

                    return path +
                        " L " + lastPoint.x + ",100" +
                        " L " + first.x + ",100 Z";
                })
                .join(" ");

            root.getElementById("sparkLine")
                .setAttribute("d", linePath);

            root.getElementById("sparkArea")
                .setAttribute("d", areaPath);
        }

        clearSparkline() {
            const root = this.shadowRoot;

            root.getElementById("sparkLine")
                .setAttribute("d", "");

            root.getElementById("sparkArea")
                .setAttribute("d", "");
        }

        // --------------------------------------------------
        // STATO SENZA DATI
        // --------------------------------------------------

        showEmpty(message) {
            const root = this.shadowRoot;

            root.getElementById("value").textContent =
                "N/D";

            const badge =
                root.getElementById("variation");

            badge.textContent = "N/D";
            badge.className = "badge neutral";

            root.getElementById(
                "variationLabel"
            ).textContent = "";

            root.getElementById(
                "status"
            ).textContent = message;

            this.clearSparkline();
        }
    }

    if (!customElements.get(
        "com-sap-sac-kpi-sparkline"
    )) {
        customElements.define(
            "com-sap-sac-kpi-sparkline",
            SACKPISparkline
        );
    }
})();
