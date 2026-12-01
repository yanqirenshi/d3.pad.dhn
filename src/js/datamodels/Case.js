// CASE（選択）のデータクラス。
// 元のPAD（Problem Analysis Diagram）が持つ「選択」記号に相当する
// （PARALLEL等とは異なり、拡張ではなく本来のPAD要素）。
// CASE { WHEN(条件){本体} WHEN(条件){本体} ... ELSE{本体} } のように、条件
// (WHEN)を複数持てる形で表す（構文上は複数許容される可能性があるため）。
// 末尾にELSE（どのWHENにも合致しない場合の処理）を1つ持てる。whens配列内で
// { else: true, body } と表す（条件式のかわりに固定ラベル「ELSE」を表示する
// だけで、構造上はWHENと同じ1行として扱う）。
// 各行の本体（body）は { _class?: string, ... }[] を持ち、Pad本体と同じ
// レジストリ（registry.js）で対応するデータクラスに振り分ける（FOREACHの
// rowsと同じ考え方。_class省略時はCOMMAND扱い）。
// 入力データの正規化のみを担当し、描画は painters/Case.js が担当する
// （@yanqirenshi/d3.deployment の datamodels/painters 分離に倣う）。
import Theme from '../Theme.js';
import ELEMENTS from '../registry.js';

const CONDITION_HEIGHT = 44;
const ROW_GAP = 11;

export default class Case {
    dataTemplate () {
        return {
            whens: [], // ({ condition: string } | { else: true })[] & { body: ({_class?, ...})[] }[]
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
            // painters/Case.js が実測後に確定値へ更新する。
            anchors: { top: { x: 0, y: 0 }, bottom: { x: 0, y: 0 } },
            _id: null,
            _core: null,
            _class: 'CASE',
        };
    }

    // 本体（body）のデータクラスにnormalizeさせて高さだけを求める。COMMAND/
    // PARALLEL等どの要素も高さは常にデータから確定できるため、ここでは
    // DOM計測を伴わない（幅の実測は描画時のみ必要）。
    measureBodyHeight (body, rowGap) {
        let y = 0;
        for (const row of body) {
            const rowClass = row._class || 'COMMAND';
            const entry = ELEMENTS[rowClass];
            if (!entry) continue;
            const model = new entry.datamodel();
            const rowData = model.normalize(row, { x: 0, y, width: 0, center: false });
            y = rowData.anchors.bottom.y + rowGap;
        }
        return body.length ? y - rowGap : 0;
    }

    // core: { id, whens: { condition: string, body: ({_class?, ...})[] }[] }
    normalize (core, box) {
        if (!core) return null;

        const data = this.dataTemplate();
        data._core = core;
        data._id = core.id;
        data.whens = core.whens || [];
        data.position = { x: box.x, y: box.y };
        data.anchor_at_spine = !!box.center;

        let y = 0;
        for (const when of data.whens) {
            const bodyHeight = this.measureBodyHeight(when.body || [], data.row_gap);
            const rowHeight = Math.max(CONDITION_HEIGHT, bodyHeight);
            y += rowHeight + data.row_gap;
        }
        const totalHeight = data.whens.length ? y - data.row_gap : 0;

        data.anchors = {
            top: { x: box.x, y: box.y },
            bottom: { x: box.x, y: box.y + totalHeight },
        };

        return data;
    }
}
