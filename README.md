# イタリア語作文・英語小テスト ゲームライブラリ (`ita-quiz-22`)

## ファイル構成
- `index.html` — ゲーム本体（UI・ロジック）。収録範囲セレクトと総問題数はデータから自動生成。
- `data/italian_questions.js` — イタリア語問題配列 (`questions`) と単語辞書 (`gloss`)。
- `scripts/validate.js` — データ形式・未登録単語（GLOSS漏れ）・`index.html` スクリプト構文の一括検証スクリプト。

## 問題追加と反映手順
1. `data/italian_questions.js` の `questions` に `['課番号', '日本語訳', 'イタリア語文']` を追記する。
2. 検証を実行し、未登録単語が出た場合は `gloss` へ追加する:
   ```powershell
   node scripts/validate.js
   ```
3. `OK` を確認後、GitHub へ反映する:
   ```powershell
   git add data/italian_questions.js
   git commit -m "Add Italian quiz questions (<課番号>)"
   git push origin main
   ```
