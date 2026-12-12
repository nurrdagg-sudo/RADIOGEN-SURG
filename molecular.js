
"use strict";

const records = [];

const fileInput = document.getElementById("fileInput");
const importButton = document.getElementById("importButton");
const fileMessage = document.getElementById("fileMessage");
const form = document.getElementById("molecularForm");
const table = document.getElementById("dataTable");

const transferButton = document.getElementById("sendMolecularReport");
const transferStatus = document.getElementById("molecularTransferStatus");

const STORAGE_MODULE = "molecular";

function saveMolecularData() {
    if (!window.RADIOGEN || typeof window.RADIOGEN.set !== "function") {
        return false;
    }

    return window.RADIOGEN.set(STORAGE_MODULE, records);
}

function loadMolecularData() {
    if (!window.RADIOGEN || typeof window.RADIOGEN.get !== "function") {
        return;
    }

    try {
        const saved = window.RADIOGEN.get(STORAGE_MODULE);

        if (Array.isArray(saved)) {
            records.push(...saved);
        }
    } catch (error) {
        console.error("Moleküler veri yükleme hatası:", error);
    }
}

function normalizeHeader(header) {
    return String(header || "")
        .trim()
        .toLowerCase()
        .replaceAll("ı", "i")
        .replaceAll("ş", "s")
        .replaceAll("ğ", "g")
        .replaceAll("ü", "u")
        .replaceAll("ö", "o")
        .replaceAll("ç", "c")
        .replace(/[\s_-]/g, "");
}

function getField(row, aliases) {
    const keys = Object.keys(row);

    for (const alias of aliases) {
        const found = keys.find(
            key => normalizeHeader(key) === normalizeHeader(alias)
        );

        if (found !== undefined) {
            return row[found];
        }
    }

    return "";
}

function addRecord(record) {
    if (
        String(record.marker || "").trim() === "" ||
        String(record.value || "").trim() === ""
    ) {
        return false;
    }

    records.push({
        category: String(record.category || "Diğer").trim(),
        marker: String(record.marker).trim(),
        value: String(record.value).trim(),
        unit: String(record.unit || "").trim(),
        source: String(record.source || "Manuel").trim(),
        description: String(record.description || "").trim()
    });

    return true;
}

function renderTable() {
    table.innerHTML = "";

    if (records.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 7;
        cell.textContent = "Henüz veri eklenmedi.";

        row.appendChild(cell);
        table.appendChild(row);
    }

    records.forEach((record, index) => {
        const row = document.createElement("tr");

        const values = [
            record.category,
            record.marker,
            record.value,
            record.unit,
            record.source,
            record.description
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        const actionCell = document.createElement("td");
        const deleteButton = document.createElement("button");

        deleteButton.type = "button";
        deleteButton.textContent = "Sil";

        deleteButton.addEventListener("click", () => {
            records.splice(index, 1);
            saveMolecularData();
            renderTable();
        });

        actionCell.appendChild(deleteButton);
        row.appendChild(actionCell);
        table.appendChild(row);
    });

    updateSummary();
}

function updateSummary() {
    document.getElementById("recordCount").textContent =
        records.length + " kayıt";

    const countCategory = category =>
        records.filter(record =>
            record.category.toLowerCase() === category.toLowerCase()
        ).length;

    document.getElementById("mirnaCount").textContent =
        countCategory("miRNA");

    document.getElementById("ctdnaCount").textContent =
        countCategory("ctDNA");

    document.getElementById("mutationCount").textContent =
        countCategory("Mutasyon");

    document.getElementById("mgmtCount").textContent =
        countCategory("MGMT");
}

// Manuel veri girişi
form.addEventListener("submit", event => {
    event.preventDefault();

    const record = {
        category: document.getElementById("category").value,
        marker: document.getElementById("marker").value,
        value: document.getElementById("value").value,
        unit: document.getElementById("unit").value,
        description: document.getElementById("description").value,
        source: "Manuel"
    };

    if (addRecord(record)) {
        saveMolecularData();
        form.reset();
        renderTable();
    }
});

// CSV ve TXT okuma
function parseDelimitedText(text) {
    const firstLine = text.split(/\r?\n/)[0] || "";

    const delimiters = [",", ";", "\t"];
    let delimiter = ",";

    for (const candidate of delimiters) {
        if (
            firstLine.split(candidate).length >
            firstLine.split(delimiter).length
        ) {
            delimiter = candidate;
        }
    }

    const rows = [];
    let row = [];
    let field = "";
    let insideQuotes = false;

    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        const next = text[i + 1];

        if (char === '"' && insideQuotes && next === '"') {
            field += '"';
            i++;
        } else if (char === '"') {
            insideQuotes = !insideQuotes;
        } else if (char === delimiter && !insideQuotes) {
            row.push(field);
            field = "";
        } else if (
            (char === "\n" || char === "\r") &&
            !insideQuotes
        ) {
            if (char === "\r" && next === "\n") i++;

            row.push(field);

            if (row.some(value => value.trim() !== "")) {
                rows.push(row);
            }

            row = [];
            field = "";
        } else {
            field += char;
        }
    }

    row.push(field);

    if (row.some(value => value.trim() !== "")) {
        rows.push(row);
    }

    if (rows.length < 2) {
        throw new Error(
            "Dosyada başlık ve en az bir veri satırı bulunmalı."
        );
    }

    const headers = rows[0].map(value => value.trim());

    return rows.slice(1).map(values => {
        const object = {};

        headers.forEach((header, index) => {
            object[header] = values[index] || "";
        });

        return object;
    });
}

function importRows(rows) {
    let imported = 0;

    rows.forEach(row => {
        const marker = getField(row, [
            "marker", "belirteç", "belirtec", "gen", "gene", "name"
        ]);

        const value = getField(row, [
            "value", "deger", "ölçüm değeri",
            "olcumdegeri", "expression"
        ]);

        const category = getField(row, [
            "category", "kategori", "type", "tur", "veri tipi"
        ]);

        const unit = getField(row, ["unit", "birim"]);

        const description = getField(row, [
            "description", "aciklama", "note", "not"
        ]);

        if (addRecord({
            marker,
            value,
            category: category || "Diğer",
            unit,
            description,
            source: "Dosya"
        })) {
            imported++;
        }
    });

    if (imported > 0) {
        saveMolecularData();
    }

    renderTable();
    return imported;
}

// Dosyadan aktarım
importButton.addEventListener("click", async () => {
    const file = fileInput.files[0];

    if (!file) {
        fileMessage.textContent = "Önce bir dosya seçmelisiniz.";
        return;
    }

    try {
        const extension = file.name.split(".").pop().toLowerCase();
        let rows = [];

        if (extension === "csv" || extension === "txt") {
            const text = await file.text();
            rows = parseDelimitedText(text);
        } else if (extension === "xlsx" || extension === "xls") {
            if (typeof XLSX === "undefined") {
                throw new Error(
                    "Excel kütüphanesi yüklenemedi. İnternet bağlantınızı kontrol edin."
                );
            }

            const buffer = await file.arrayBuffer();
            const workbook = XLSX.read(buffer, { type: "array" });
            const firstSheet = workbook.Sheets[workbook.SheetNames[0]];

            rows = XLSX.utils.sheet_to_json(firstSheet, {
                defval: ""
            });
        } else {
            throw new Error("Desteklenmeyen dosya türü.");
        }

        const imported = importRows(rows);

        fileMessage.textContent =
            imported + " kayıt başarıyla aktarıldı.";

        fileInput.value = "";

    } catch (error) {
        fileMessage.textContent =
            "Aktarım hatası: " + error.message;
    }
});

// CSV dışa aktarma
function csvEscape(value) {
    const text = String(value ?? "");
    return '"' + text.replace(/"/g, '""') + '"';
}

document.getElementById("exportButton").addEventListener("click", () => {
    if (records.length === 0) {
        alert("Dışa aktarılacak veri bulunmuyor.");
        return;
    }

    const headers = [
        "category",
        "marker",
        "value",
        "unit",
        "source",
        "description"
    ];

    const lines = [
        headers.map(csvEscape).join(","),
        ...records.map(record =>
            headers.map(header => csvEscape(record[header])).join(",")
        )
    ];

    const csv = "\uFEFF" + lines.join("\r\n");

    const blob = new Blob([csv], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "radiogen_molecular_data.csv";
    link.click();

    URL.revokeObjectURL(url);
});

// Tüm verileri temizleme
document.getElementById("clearButton").addEventListener("click", () => {
    if (!confirm("Bütün kayıtlar silinsin mi?")) {
        return;
    }

    records.length = 0;

    saveMolecularData();
    renderTable();

    fileMessage.textContent = "";
    transferStatus.textContent = "Moleküler veriler temizlendi.";
});

// Ortak rapor sistemine aktarım
transferButton.addEventListener("click", () => {
    if (records.length === 0) {
        transferStatus.textContent =
            "Aktarılacak moleküler veri bulunmuyor.";
        return;
    }

    const saved = saveMolecularData();

    if (saved) {
        transferStatus.textContent =
            records.length +
            " moleküler kayıt RADIOGEN ortak veri merkezine aktarıldı.";
    } else {
        transferStatus.textContent =
            "Aktarım yapılamadı. RADIOGEN veri sistemi kontrol edilmeli.";
    }
});

// Sayfa açılırken kayıtlı verileri yükle
loadMolecularData();
renderTable();

