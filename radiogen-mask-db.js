
(function () {
    "use strict";

    const DB_NAME = "RADIOGEN_SURG_DB";
    const STORE_NAME = "volumes";
    const DB_VERSION = 1;

    function openDatabase() {
        return new Promise((resolve, reject) => {
            if (!window.indexedDB) {
                reject(new Error("IndexedDB desteklenmiyor."));
                return;
            }

            const request = indexedDB.open(DB_NAME, DB_VERSION);

            request.onupgradeneeded = function () {
                const db = request.result;

                if (!db.objectStoreNames.contains(STORE_NAME)) {
                    db.createObjectStore(STORE_NAME, {
                        keyPath: "id"
                    });
                }
            };

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async function saveMask(mask) {
        const db = await openDatabase();

        return new Promise((resolve, reject) => {
            const transaction = db.transaction(STORE_NAME, "readwrite");

            transaction.objectStore(STORE_NAME).put({
                id: "tumor-mask",
                data: mask.data,
                nx: mask.nx,
                ny: mask.ny,
                nz: mask.nz,
                dx: mask.dx,
                dy: mask.dy,
                dz: mask.dz,
                savedAt: new Date().toISOString()
            });

            transaction.oncomplete = () => {
                db.close();
                resolve(true);
            };

            transaction.onerror = () => {
                db.close();
                reject(transaction.error);
            };

            transaction.onabort = () => {
                db.close();
                reject(transaction.error || new Error("Kayıt iptal edildi."));
            };
        });
    }

    async function getMask() {
        const db = await openDatabase();

        return new Promise((resolve, reject) => {
            const transaction = db.transaction(STORE_NAME, "readonly");
            const request = transaction.objectStore(STORE_NAME).get("tumor-mask");

            request.onsuccess = () => {
                resolve(request.result || null);
            };

            request.onerror = () => reject(request.error);

            transaction.oncomplete = () => db.close();
            transaction.onerror = () => db.close();
        });
    }

    window.RADIOGEN_MASK_DB = {
        saveMask,
        getMask
    };
})();
