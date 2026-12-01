// SET/SET_FROM_QUERYブロックのデータクラス。
// 「連続性のある処理のベース」＋「複数処理の実行」の考え方に基づき、SET(){}/
// SET_FROM_QUERY(){}の実行元（label、例:'SET'/'SET QUERY'）を左側に表示し、
// 右側に本体（rows、{}内の代入文ごとにASSIGNMENT/GENERATE_WKNAMEを1行として
// 積み重ねる）を並べる。FOREACHと同じくPad本体のレジストリ（registry.js）で
// 対応するデータクラスに振り分ける（_class省略時はCOMMAND扱い）。
// 入力データの正規化のみを担当し、描画は painters/SetBlock.js が担当する
// （@yanqirenshi/d3.deployment の datamodels/painters 分離に倣う）。
import Theme from '../Theme.js';
import ELEMENTS from '../registry.js';

const ROW_GAP = 11;

export default class SetBlock {
    dataTemplate () {
        return {
            label: 'SET', // 実行元に表示するラベル（例:'SET'/'SET QUERY'）
            rows: [],     // { _class?: string, ... }[]（_class省略時はCOMMAND扱い）
            font: { family: '"Courier New", monospace', size: 14, color: Theme.text },
            stroke: { color: Theme.stroke, width: 1 },
            row_gap: ROW_GAP,
            chevron_depth: 12,
            size: { w: 0, h: 0 }, // 幅・高さともに描画時（実測後）に確定する
            position: { x: 0, y: 0 },
            // trueのときConnector用のanchorをbox.x（PADの縦線位置）にする。
            // 見た目（描画位置）は常にbox.xからの左詰め＝変わらない。
            anchor_at_spine: false,
            // NOTE: 幅がテキスト実測依存のため、x座標は暫定値（yのみ確定）。
            // painters/SetBlock.js が実測後に確定値へ更新する。
            anchors: { top: { x: 0, y: 0 }, bottom: { x: 0, y: 0 } },
            _id: null,
            _core: null,
            _class: 'SET_BLOCK',
        };
    }

    // 各行のデータクラスにnormalizeさせて高さだけを求める（FOREACHと同じ
    // 考え方。高さは常にデータから確定できるためDOM計測を伴わない）。
    measureRowsHeight (rows, rowGap) {
        let y = 0;
        for (const row of rows) {
            const rowClass = row._class || 'COMMAND';
            const entry = ELEMENTS[rowClass];
            if (!entry) continue;
            const model = new entry.datamodel();
            const rowData = model.normalize(row, { x: 0, y, width: 0, center: false });
            y = rowData.anchors.bottom.y + rowGap;
        }
        return rows.length ? y - rowGap : 0;
    }

    // core: { id, label: string, rows: ({_class?, ...})[] }
    normalize (core, box) {
        if (!core) return null;

        const data = this.dataTemplate();
        data._core = core;
        data._id = core.id;
        data.label = core.label || 'SET';
        data.rows = core.rows || [];
        data.position = { x: box.x, y: box.y };
        data.anchor_at_spine = !!box.center;

        const height = this.measureRowsHeight(data.rows, data.row_gap);
        data.anchors = {
            top: { x: box.x, y: box.y },
            bottom: { x: box.x, y: box.y + height },
        };

        return data;
    }
}
