"use strict";

const fs = require("fs");
const path = require("path");

const rootDir = path.resolve(__dirname, "..");
const dataPath = path.join(rootDir, "data", "italian_questions.js");
const englishPath = path.join(rootDir, "data", "english_questions.json");
const htmlPath = path.join(rootDir, "index.html");

const data = require(dataPath);
const errors = [];

if (!data || !Array.isArray(data.questions) || typeof data.gloss !== "object") {
  console.error("ERROR: ITALIAN_QUIZ_DATA の構造が不正です（questions 配列と gloss オブジェクトが必要）。");
  process.exit(1);
}

const missingGloss = new Map();
const missingKana = new Map();
const hasKana = data.kana && typeof data.kana === "object";

data.questions.forEach((q, idx) => {
  const num = idx + 1;
  if (!Array.isArray(q) || q.length < 3 || q.length > 5) {
    errors.push(`問題#${num}: 配列長は3〜5である必要があります`);
    return;
  }
  const [chapter, ja, it, override, mode] = q;
  if (typeof chapter !== "string" || !chapter.trim()) {
    errors.push(`問題#${num}: 課番号が空または文字列ではありません`);
  }
  if (typeof ja !== "string" || !ja.trim()) {
    errors.push(`問題#${num}: 日本語訳が空または文字列ではありません`);
  }
  if (typeof it !== "string" || !it.trim()) {
    errors.push(`問題#${num}: イタリア語文が空または文字列ではありません`);
    return;
  }
  if (override !== undefined && override !== null && (typeof override !== "object" || Array.isArray(override))) {
    errors.push(`問題#${num}: 第4要素(override)はオブジェクトまたはnullである必要があります`);
  }
  if (mode !== undefined && !["writing", "recall", "both"].includes(mode)) {
    errors.push(`問題#${num}: 第5要素(mode)は 'writing' / 'recall' / 'both' のいずれかである必要があります`);
  }

  const over = override || {};
  const tokens = it.trim().split(/\s+/);
  for (const t of tokens) {
    const word = t.replace(/[.,?!;:]/g, "");
    const key = word.toLowerCase().replace(/’/g, "'");
    // ダッシュ記号のみのトークン（"—" 等）は単語ではないためスキップ
    if (!key || /^[—–-]+$/.test(key)) continue;
    if (!over[key] && !data.gloss[key]) {
      if (!missingGloss.has(key)) {
        missingGloss.set(key, `練習${chapter} (${it})`);
      }
    }
    if (hasKana && !data.kana[key]) {
      if (!missingKana.has(key)) {
        missingKana.set(key, `練習${chapter} (${it})`);
      }
    }
  }
});

// data/english_questions.json の検証
let englishSetsCount = 0;
let englishPairsCount = 0;
if (fs.existsSync(englishPath)) {
  try {
    const enData = JSON.parse(fs.readFileSync(englishPath, "utf8"));
    if (!enData || !Array.isArray(enData.sets) || enData.sets.length === 0) {
      errors.push("data/english_questions.json: sets 配列（1件以上）が必要です");
    } else {
      const seenIds = new Set();
      enData.sets.forEach((s, idx) => {
        const label = `英語セット#${idx + 1}`;
        if (!s || typeof s.id !== "string" || !s.id.trim()) {
          errors.push(`${label}: id が空または文字列ではありません`);
        } else if (seenIds.has(s.id)) {
          errors.push(`${label}: id "${s.id}" が重複しています`);
        } else {
          seenIds.add(s.id);
        }
        if (typeof s.title !== "string" || !s.title.trim()) {
          errors.push(`${label}: title が空または文字列ではありません`);
        }
        if (!Array.isArray(s.pairs) || s.pairs.length === 0) {
          errors.push(`${label}: pairs 配列（1件以上）が必要です`);
        } else {
          s.pairs.forEach((p, pIdx) => {
            if (!Array.isArray(p) || (p.length !== 2 && p.length !== 3) || typeof p[0] !== "string" || !p[0].trim() || typeof p[1] !== "string" || !p[1].trim() || (p.length === 3 && typeof p[2] !== "string")) {
              errors.push(`${label} 問題#${pIdx + 1}: [英語, 日本語(, 活用補足)] の配列である必要があります`);
            }
          });
          englishPairsCount += s.pairs.length;
        }
        if (s.spellPairs !== undefined) {
          if (!Array.isArray(s.spellPairs) || s.spellPairs.length === 0) {
            errors.push(`${label}: spellPairs は空でない配列である必要があります`);
          } else {
            s.spellPairs.forEach((p, pIdx) => {
              if (!Array.isArray(p) || (p.length !== 2 && p.length !== 3) || typeof p[0] !== "string" || !p[0].trim() || typeof p[1] !== "string" || !p[1].trim() || (p.length === 3 && typeof p[2] !== "string")) {
                errors.push(`${label} spellPairs#${pIdx + 1}: [英語, 日本語(, 活用補足)] の配列である必要があります`);
              }
            });
          }
        }
        if (s.blankQuestions !== undefined) {
          if (!Array.isArray(s.blankQuestions) || s.blankQuestions.length === 0) {
            errors.push(`${label}: blankQuestions は空でない配列である必要があります`);
          } else {
            s.blankQuestions.forEach((q, qIdx) => {
              const okArr = Array.isArray(q) && (q.length === 2 || q.length === 3) && typeof q[0] === "string" && q[0].trim() && typeof q[1] === "string" && q[1].trim() && (q.length !== 3 || typeof q[2] === "string");
              const okObj = q && typeof q === "object" && !Array.isArray(q) && typeof q.answer === "string" && q.answer.trim() && (typeof q.sentence === "string" || typeof q.ja === "string");
              if (!okArr && !okObj) {
                errors.push(`${label} blankQuestions#${qIdx + 1}: 配列または {answer, sentence, ja, forms?} オブジェクトである必要があります`);
              }
            });
          }
        }
      });
      englishSetsCount = enData.sets.length;
    }
  } catch (err) {
    errors.push(`data/english_questions.json パースエラー: ${err.message}`);
  }
} else {
  errors.push("data/english_questions.json が見つかりません");
}

// index.html のインラインスクリプト構文チェック
const html = fs.readFileSync(htmlPath, "utf8");
if (!html.includes('src="data/italian_questions.js"')) {
  errors.push('index.html: <script src="data/italian_questions.js"></script> の読み込みが見つかりません');
}
const scriptMatches = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)];
scriptMatches.forEach((m, i) => {
  try {
    new Function(m[1]);
  } catch (err) {
    errors.push(`index.html インライン<script>#${i + 1} 構文エラー: ${err.message}`);
  }
});

if (missingGloss.size > 0) {
  console.error(`未登録単語が ${missingGloss.size} 件見つかりました（data/italian_questions.js の gloss に追加してください）:`);
  for (const [word, ctx] of missingGloss.entries()) {
    console.error(`  - "${word}": ${ctx}`);
  }
}

if (missingKana.size > 0) {
  console.error(`カタカナ未登録単語が ${missingKana.size} 件見つかりました（data/italian_questions.js の kana に追加してください）:`);
  for (const [word, ctx] of missingKana.entries()) {
    console.error(`  - "${word}": ${ctx}`);
  }
}

if (errors.length > 0) {
  console.error("構造・構文エラー:");
  errors.forEach((e) => console.error("  - " + e));
}

if (errors.length > 0 || missingGloss.size > 0 || missingKana.size > 0) {
  process.exit(1);
}

const chapters = [...new Set(data.questions.map((q) => q[0]))];
const writingCount = data.questions.filter((q) => !q[4] || q[4] === "writing" || q[4] === "both").length;
const recallCount = data.questions.filter((q) => !q[4] || q[4] === "recall" || q[4] === "both").length;
const kanaInfo = hasKana ? `・KANA ${Object.keys(data.kana).length} 語` : "";
console.log(
  `OK: イタリア語 ${data.questions.length} 件（作文 ${writingCount} 問 / 意味確認 ${recallCount} 問、課: ${chapters[0]}〜${chapters[chapters.length - 1]} / 全${chapters.length}課）、GLOSS ${Object.keys(data.gloss).length} 語${kanaInfo}、英語 ${englishSetsCount} セット（計 ${englishPairsCount} 語）、未登録単語 0 件、index.html 構文OK`
);
