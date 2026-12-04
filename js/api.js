
// ==============================
// SmartList GAS API 設定
// ==============================

const SMARTLIST_GAS_URL =
  "https://script.google.com/macros/s/AKfycbzicBQgqQaclfx7smsklzO1m-wLgwDyHN8D9tP4k9GBbkuL8iHMAC8uiULHkjOaO5RO/exec";

// ==============================
// SmartList GAS API 整合
// V1.2 連線優化版
// ==============================
// 更新網頁連線狀態
function updateGasStatus(status, message) {
  const statusBox = document.getElementById("gas-status");
  const statusText = document.getElementById("gas-status-text");

  if (!statusBox || !statusText) {
    return;
  }

  statusBox.classList.remove(
    "connecting",
    "connected",
    "disconnected"
  );

  statusBox.classList.add(status);
  statusText.textContent = message;
}


// 測試 GAS API 連線
async function testSmartListAPI() {

  updateGasStatus(
    "connecting",
    "正在連接 GAS 後端..."
  );

  const controller = new AbortController();

  const timeout = setTimeout(function () {
    controller.abort();
  }, 60000);

  try {

    console.log("正在連接 SmartList GAS API...");

    const response = await fetch(SMARTLIST_GAS_URL, {
      signal: controller.signal
    });

    if (!response.ok) {
      throw new Error("HTTP 錯誤：" + response.status);
    }

    const data = await response.json();

    if (data.success !== true) {
      throw new Error("API 回應異常");
    }

    // 連線成功
    updateGasStatus(
      "connected",
      "GAS 後端已連線"
    );

    console.log("SmartList API 連線成功！");
    console.log("API 回傳資料：", data);

    return data;

  } catch (error) {

    // 連線失敗
    updateGasStatus(
      "disconnected",
      "GAS 連線失敗（本機功能仍可使用）"
    );

    console.error("SmartList API 連線失敗：", error);

    return null;

  } finally {

    clearTimeout(timeout);

  }
}


// 網頁載入後自動測試 API
document.addEventListener("DOMContentLoaded", function () {
  testSmartListAPI();
});

// ==============================
// SmartList 雲端購物清單功能
// ==============================

// 讀取 Google Sheets 雲端資料
async function loadCloudLists() {

  const container = document.getElementById(
    "cloud-lists-container"
  );

  const status = document.getElementById(
    "cloud-lists-status"
  );

  const refreshBtn = document.getElementById(
    "cloud-refresh-btn"
  );

  if (!container || !status || !refreshBtn) {
    return;
  }

  // 避免重複發送請求
  if (refreshBtn.disabled) {
    return;
  }

  refreshBtn.disabled = true;

  status.className = "cloud-lists-status";
  status.textContent = "正在讀取雲端資料...";

  const controller = new AbortController();

  const timeout = setTimeout(function () {
    controller.abort();
  }, 20000);

  try {

    const response = await fetch(
      SMARTLIST_GAS_URL + "?action=getLists",
      {
        signal: controller.signal,
        cache: "no-store"
      }
    );

    if (!response.ok) {
      throw new Error("HTTP 錯誤：" + response.status);
    }

    const result = await response.json();

    if (
      result.success !== true ||
      !Array.isArray(result.data)
    ) {
      throw new Error("雲端資料讀取失敗");
    }

    // 清除舊的顯示內容
    container.replaceChildren();

    // 沒有雲端資料
    if (result.data.length === 0) {

      status.textContent = "目前沒有雲端購物清單";

      return;
    }

    // 將每筆資料轉換成卡片
    result.data.forEach(function (list) {

      const card = document.createElement("article");
      card.className = "cloud-list-card";

      const name = document.createElement("h3");
      name.className = "cloud-list-name";
      name.textContent = list.name;

      const budgetRow = document.createElement("div");
      budgetRow.className = "cloud-budget-row";

      const budgetLabel = document.createElement("span");
      budgetLabel.className = "cloud-budget-label";
      budgetLabel.textContent = "購物預算";

      const budgetValue = document.createElement("span");
      budgetValue.className = "cloud-budget-value";

      budgetValue.textContent =
        "NT$" + Number(list.budget).toLocaleString("zh-TW");

      budgetRow.appendChild(budgetLabel);
      budgetRow.appendChild(budgetValue);

      card.appendChild(name);
      card.appendChild(budgetRow);

      container.appendChild(card);

    });

    // 顯示成功訊息
    status.className = "cloud-lists-status success";

    status.textContent =
      "✓ 雲端資料讀取成功 · 共 " +
      result.data.length +
      " 筆清單";

    console.log("SmartList 雲端購物清單：", result.data);

  } catch (error) {

    container.replaceChildren();

    status.className = "cloud-lists-status error";

    status.textContent =
      "雲端資料讀取失敗，請重新整理。";

    console.error("雲端資料讀取失敗：", error);

  } finally {

    clearTimeout(timeout);

    refreshBtn.disabled = false;

  }
}


// 網頁載入後啟動雲端購物清單
document.addEventListener("DOMContentLoaded", function () {

  const refreshBtn = document.getElementById(
    "cloud-refresh-btn"
  );

  if (refreshBtn) {

    refreshBtn.addEventListener(
      "click",
      loadCloudLists
    );

  }

  loadCloudLists();

});
