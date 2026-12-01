// Parallel（PARALLEL { TASK{...} TASK{...} }）のデータクラス。
// 元のPAD（Problem Analysis Diagram）には無い記号だが、DataDelivererの
// PARALLEL構文をそのまま図示するためにこのプロジェクト独自に追加する。
// 各TASKは、従来通りCommand要素そのもの（{cells, dividers}）1行として
// 描画するか、あるいは複数の文が連続するTASK（例: EXPORT_WKをRECREATE→
// APPENDと2回連続で呼ぶ等）を表すために{rows: [...]}として複数行を持てる
// （rowsはFOREACH/CASEの本体と同じくregistry.js経由で_classごとに描画する。
// _class省略時はCOMMAND扱い）。
// 入力データの正規化のみを担当し、描画は painters/Parallel.js が担当する
// （@yanqirenshi/d3.deployment の datamodels/painters 分離に倣う）。
import Theme from '../Theme.js';
import ELEMENTS from '../registry.js';

const ROW_HEIGHT = 44;
const ROW_GAP = 11;         // TASK同士（要素間）・TASK内の行同士の余白
const BRACKET_WIDTH = 12;   // 左のブラケット（矩形）の幅
const BRACKET_MARGIN = 0;   // ブラケットと本体（行）の間隔

// 1つのTASKの高さを求める。{rows: [...]}を持つTASKは本体（FOREACH/CASEの
// bodyと同じ考え方）としてregistry.js経由で各行の高さを積み上げる。
// 持たないTASK（従来通りの{cells, dividers}）は固定のROW_HEIGHTとする。
function taskHeight (task, rowGap) {
    if (!task.rows) return ROW_HEIGHT;

    let y = 0;
    for (const row of task.rows) {
        const rowClass = row._class || 'COMMAND';
        const entry = ELEMENTS[rowClass];
        if (!entry) continue;
        const model = new entry.datamodel();
        const rowData = model.normalize(row, { x: 0, y, width: 0, center: false });
        y = rowData.anchors.bottom.y + rowGap;
    }
    return task.rows.length ? y - rowGap : 0;
}

export default class Parallel {
    dataTemplate () {
        return {
            // tasks: ({ cells: string[], dividers: (...)[] } | { rows: ({_class?, ...})[] })[]
            tasks: [],
            font: { family: '"Courier New", monospace', size: 14, color: Theme.text },
            stroke: { color: Theme.stroke, width: 1 },
            row_height: ROW_HEIGHT,
            row_gap: ROW_GAP,
            bracket: { width: BRACKET_WIDTH, margin: BRACKET_MARGIN },
            chevron_depth: 12,
            size: { w: 0, h: 0 }, // 幅・高さともに描画時（実測後）に確定する
            position: { x: 0, y: 0 },
            // trueのときConnector用のanchorをbox.x（PADの縦線位置）にする。
            // 見た目（描画位置）は常にbox.xからの左詰め＝変わらない。
            anchor_at_spine: false,
            // NOTE: 幅がテキスト実測依存のため、x座標は暫定値（yのみ確定）。
            // painters/Parallel.js が実測後に確定値へ更新する。
            anchors: { top: { x: 0, y: 0 }, bottom: { x: 0, y: 0 } },
            _id: null,
            _core: null,
            _class: 'PARALLEL',
        };
    }

    normalize (core, box) {
        if (!core) return null;

        const data = this.dataTemplate();
        data._core = core;
        data._id = core.id;
        data.tasks = core.tasks || [];
        data.position = { x: box.x, y: box.y };
        data.anchor_at_spine = !!box.center;

        const n = data.tasks.length;
        const h = data.tasks.reduce((sum, task)=> sum + taskHeight(task, ROW_GAP) + ROW_GAP, 0) - (n ? ROW_GAP : 0);
        data.anchors = {
            top: { x: box.x, y: box.y },
            bottom: { x: box.x, y: box.y + h },
        };

        return data;
    }
}
