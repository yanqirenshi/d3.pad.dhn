// PAD要素の<g>にクリックハンドラを付与する共通ヘルパー。
// data.onElementClick は Pad.js の draw() が data.redraw と同じ仕組みで
// スタンプし、FOREACH/CASE/PARALLEL/SET_BLOCKの各painterがdata.redrawと
// 同様に本体の行（rowData.onElementClick）へ伝播させるため、どれだけ
// 入れ子になっていても常に呼び出し元（PadDiagram.js）まで辿り着く。
// 未設定（インスペクタ機能を使わない呼び出し元）の場合は何もしない。
export function attachClick (g, data) {
    if (!data.onElementClick) return;

    g.style('cursor', 'pointer')
        .on('click', (event)=> {
            event.stopPropagation();
            data.onElementClick(data);
        });
}
