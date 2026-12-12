
(function () {
    "use strict";

    const STORAGE_KEY = "RADIOGEN_SURG_RESEARCH_DATA";

    function readAll() {
        try {
            const saved = sessionStorage.getItem(STORAGE_KEY);
            return saved ? JSON.parse(saved) : {};
        } catch (error) {
            console.error("RADIOGEN veri okuma hatası:", error);
            return {};
        }
    }

    function writeAll(data) {
        try {
            sessionStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(data)
            );
            return true;
        } catch (error) {
            console.error("RADIOGEN veri kaydetme hatası:", error);
            return false;
        }
    }

    window.RADIOGEN = {

        // Bir modülün verisini kaydet
        set: function (moduleName, data) {
            const allData = readAll();

            allData[moduleName] = {
                updatedAt: new Date().toISOString(),
                data: data
            };

            return writeAll(allData);
        },

        // Bir modülün verisini getir
        get: function (moduleName) {
            const allData = readAll();

            return allData[moduleName]?.data ?? null;
        },

        // Bütün modüllerin verisini getir
        getAll: function () {
            return readAll();
        },

        // Modül verisini sil
        remove: function (moduleName) {
            const allData = readAll();

            delete allData[moduleName];

            return writeAll(allData);
        },

        // Bütün oturum verilerini temizle
        clear: function () {
            sessionStorage.removeItem(STORAGE_KEY);
        },

        // Araştırma verilerini JSON olarak dışa aktar
        exportJSON: function () {
            const data = readAll();

            const blob = new Blob(
                [JSON.stringify(data, null, 2)],
                { type: "application/json" }
            );

            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");

            link.href = url;
            link.download = "RADIOGEN-SURG-research-data.json";
            link.click();

            URL.revokeObjectURL(url);
        }
    };

})();
