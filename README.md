# イタリア語作文・英語小テスト ゲームライブラリ (`ita-quiz-22`)

## ファイル構成
- `index.html` — ゲーム本体（UI・ロジック）。収録範囲セレクトとモード別問題数はデータから自動生成。
- `data/italian_questions.js` — イタリア語問題配列 (`questions`) と単語辞書 (`gloss`)。
- `scripts/validate.js` — データ形式・モード区分・未登録単語（GLOSS漏れ）・`index.html` スクリプト構文の一括検証スクリプト。
- `AGENTS.md` — GitHub / AI ツールから編集する際の共通ルール・問題追加手順。

## 問題追加ルールと反映手順
1. `data/italian_questions.js` の `questions` 末尾へ以下の形式で追記する:
   ```js
   // イタリア語 → 意味確認 の問題
   ['8.1', '日本語訳', 'イタリア語文', null, 'recall'],
   // 日本語 → イタリア語（作文） の問題
   ['8.1', '日本語訳', 'イタリア語文', null, 'writing'],
   ```
   - **モード分離**: 必ず第5要素に `'recall'`（伊→日）または `'writing'`（日→伊）を指定する。文脈限定の意味上書きがあるときだけ第4要素に `{ word: '文脈訳' }` を入れ、不要なら `null` にする。
   - **除外対象語**: 除外指定された語（例: `sigarette`, `tabaccheria`, `fumare`, `giornale`, `edicola` 等）を含む問題文は、単語だけ削らず問題ごと除外する。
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
