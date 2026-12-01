# @yanqirenshi/d3.pad.dhn

Dr.Sum DataDeliverer の `.dhn` スクリプトの処理の流れを、PAD（Problem Analysis Diagram）として SVG に描画する React コンポーネント。
描画には d3 を使う。

foodata プロジェクトの `hub/src/libs/pad/` を、npm で公開するために別リポジトリへ切り出したもの。

## クラス構成

- `Pad` — PAD の描画オーケストレータ。
  要素を上から下へ一列に積み重ねる「幹」の構造でレイアウトし、d3 の selection に描画する。
- `datamodels/` `painters/` — PAD の記号（要素）ごとのデータクラスと描画クラス。
  対応する要素は `ELEMENTS`（`js/registry.js`）に登録されている。
- `dhnDocumentToPadNodes` — dhn-parser の出力（`*.dhn.json`）を、`Pad` に渡すノード配列へ変換する。
- `PadDiagram`（default export） — `Pad` を SVG にマウントする薄い React ラッパー。
- `ElementInspectorProvider` / `useElementInspector` — PAD 要素をクリックしたときに、画面右へ要素の詳細パネル（@yanqirenshi/colonoscope）を表示する仕組み。

## インストール

```sh
npm install @yanqirenshi/d3.pad.dhn
```

`react` と `react-dom` は peerDependencies。

## 使い方

```jsx
import PadDiagram, { Pad, dhnDocumentToPadNodes, ElementInspectorProvider } from '@yanqirenshi/d3.pad.dhn';

// document: dhn-parser が出力した *.dhn.json を読み込んだオブジェクト
const nodes = dhnDocumentToPadNodes(document);
const pad = new Pad({ width: 800, center: true }).data(nodes);

export default function App () {
    return (
        <ElementInspectorProvider>
          <PadDiagram pad={pad} responsive zoomable/>
        </ElementInspectorProvider>
    );
}
```

### dhnDocumentToPadNodes の引数

```js
dhnDocumentToPadNodes(document, resolveCallee, resolveTableWbsId, resolveWorkTableWbsId)
```

- `document` — dhn-parser の出力。
- `resolveCallee(file)` — `dwscr_execute` で呼び出している別の `.dhn` の `{ nodes, wbsId }` を返す関数（省略可）。
- `resolveTableWbsId(table)` — テーブル名から WBS ID を返す関数（省略可）。
- `resolveWorkTableWbsId(table, file)` — ワークテーブル名とファイル名から WBS ID を返す関数（省略可）。

WBS ID が分かった要素は `/wbs/<wbs_id>` へのリンクとして描画される。

### PadDiagram の props

| prop | 説明 |
|---|---|
| `pad` | `Pad` のインスタンス |
| `responsive` | `true` なら描画先コンテナの幅に合わせて描き直す |
| `zoomable` | `true` ならホイールで拡大縮小・ドラッグで視点移動できる |
| `height` | SVG の高さを固定する |
| `fillHeight` | `true` なら描画先コンテナの高さに合わせる |

## ビルドと公開

```sh
npm install
npm run transpile   # src -> dist
npm publish         # prepublishOnly で transpile も自動実行される
```

## ライセンス

MIT
