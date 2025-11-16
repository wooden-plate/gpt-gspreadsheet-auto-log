/*************************************
 * GPT 日次ログ（gpt-4.1-mini）
 *************************************/

const API_KEY = "YOUR_KEY";

const MODEL = "YOUR_MODEL";

// ★ スプレッドシートURL（/edit で終わるもの）
const SPREADSHEET_URL = "YOUR_SPREADSHEET";


/*************************************
 * GPT 呼び出し
 *************************************/
function callGPT(promptText) {
  const url = "https://api.openai.com/v1/chat/completions";

  if (!promptText) {
    promptText = ""; // 念のための保険
  }

  const payload = {
    model: MODEL,
    messages: [
      {
        role: "user",
        content: String(promptText)   // ★ ここが超重要：必ずstring化
      }
    ]
  };

  const params = {
    method: "post",
    contentType: "application/json",
    headers: {
      Authorization: "Bearer " + API_KEY
    },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  };

  const res = UrlFetchApp.fetch(url, params);
  const data = JSON.parse(res.getContentText());

  if (data.error) throw new Error("GPT API error: " + data.error.message);

  // 返却は string
  return data.choices[0].message.content;
}



/*************************************
 * 当月シート取得（強制URL紐付け）
 *************************************/
function getMonthlySheet() {
  const ss = SpreadsheetApp.openByUrl(SPREADSHEET_URL);

  const now = new Date();
  const year = now.getFullYear();
  const month = ("0" + (now.getMonth() + 1)).slice(-2);

  const name = `${year}年${month}月`;
  let sheet = ss.getSheetByName(name);

  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(["timestamp", "role", "message"]);
  }

  return sheet;
}


/*************************************
 * 日次ログ書き込み（重複防止）
 *************************************/
function dailyAppend() {
  const sheet = getMonthlySheet();
  const now = new Date();
  const today = Utilities.formatDate(now, "Asia/Tokyo", "yyyy-MM-dd");

  const lastRow = sheet.getLastRow();

  if (lastRow > 1) {
    const lastTime = sheet.getRange(lastRow, 1).getValue();
    const lastDate =
      Utilities.formatDate(new Date(lastTime), "Asia/Tokyo", "yyyy-MM-dd");

    if (lastDate === today) return; // 2重書き込み防止
  }

  const prompt = "今日の要点まとめを一言で返して。";
  const reply = callGPT(prompt);

  sheet.appendRow([now, "user", prompt]);
  sheet.appendRow([now, "assistant", reply || "(空の返答)"]);
}


/*************************************
 * 動作テスト用
 *************************************/
function testCallGPT() {
  Logger.log(callGPT("テストです"));
}
