// Connector（要素間をつなぐ縦線）のデータクラス。
// PADは要素を上から下へ積み重ねた「幹」の上に並べる構造のため、隣接する
// 要素同士は必ずこの線でつながる。Pad.js が要素を並べる際に、直前の要素の
// anchors.bottom と直後の要素の anchors.top から自動的に生成する
// （データ側で個別に指定する要素ではない）。
import Theme from '../Theme.js';

export default class Connector {
    dataTemplate () {
        return {
            from: { x: 0, y: 0 },
            to: { x: 0, y: 0 },
            stroke: { color: Theme.stroke, width: 1 },
            _id: null,
            _class: 'CONNECTOR',
        };
    }

    normalize (from, to) {
        const data = this.dataTemplate();
        data.from = from;
        data.to = to;
        return data;
    }
}
