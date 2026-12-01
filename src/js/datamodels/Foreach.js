// FOREACH（繰返し）のデータクラス。
// 元のPAD（Problem Analysis Diagram）が持つ「繰返し」記号に相当する
// （PARALLEL等とは異なり、拡張ではなく本来のPAD要素）。
// ループ対象（variable、例:'@CALENDAR'）を左側に固定表示し、右側に
// 本体（rows）を積み重ねる。各行は { _class, ...そのクラスの入力形式 } を
// 持ち、Pad本体と同じレジストリ（registry.js）で対応するデータクラスに
// 振り分ける（_class省略時はCOMMAND扱い）。これにより、本体の1行として
// PARALLEL等を入れ子にできる。
// 入力データの正規化のみを担当し、描画は painters/Foreach.js が担当する
// （@yanqirenshi/d3.deployment の datamodels/painters 分離に倣う）。
import Theme from '../Theme.js';
import ELEMENTS from '../registry.js';

const ROW_GAP = 11;

export default class Foreach {
    dataTemplate () {
        return {
            variable: '', // ループ対象（例:'@CALENDAR'）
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
            // painters/Foreach.js が実測後に確定値へ更新する。
            anchors: { top: { x: 0, y: 0 }, bottom: { x: 0, y: 0 } },
            _id: null,
            _core: null,
            _class: 'FOREACH',
        };
    }

    // 各行のデータクラスにnormalizeさせて高さだけを求める。COMMAND/PARALLEL
    // 等どの要素も高さは常にデータ（引数の個数・PARALLELならtasksの数）から
    // 確定できるため、ここではDOM計測を伴わない（幅の実測は描画時のみ必要）。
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

    // core: { id, variable: string, rows: ({_class?, ...})[] }
    normalize (core, box) {
        if (!core) return null;

        const data = this.dataTemplate();
        data._core = core;
        data._id = core.id;
        data.variable = core.variable || '';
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
