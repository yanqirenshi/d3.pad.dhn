// Terminal（開始/終了）のデータクラス。
// 元のPAD（Problem Analysis Diagram）には無い記号だが、スクリプト全体の
// 範囲を明示するためにこのプロジェクト独自に追加する。
// 開始＝白丸、終了＝黒丸（大きさは同じ、色だけで区別する）で表す。
// 入力データの正規化（既定値補完・位置決め）のみを担当し、描画は
// painters/Terminal.js が担当する（@yanqirenshi/d3.deployment の
// datamodels/painters 分離に倣う）。
import Theme from '../Theme.js';

export const START_RADIUS = 14;
export const BORDER_WIDTH = 1.5;

const RADIUS = {
    start: START_RADIUS,
    end: START_RADIUS,
};

export default class Terminal {
    dataTemplate () {
        return {
            type: null, // 'start' | 'end'
            radius: 0,
            center: { x: 0, y: 0 },
            background: { color: '#fff' },
            border: { color: Theme.stroke, width: BORDER_WIDTH },
            anchors: { top: { x: 0, y: 0 }, bottom: { x: 0, y: 0 } },
            _id: null,
            _core: null,
            _class: 'TERMINAL',
        };
    }

    // box: { x, y, width, center } 配置先の左上座標と使用可能な幅。
    // center未指定時は幅の中央、centerがtrueのときはbox.x（PADの縦線位置）に円を置く。
    normalize (core, box) {
        if (!core) return null;

        const data = this.dataTemplate();
        data._core = core;
        data._id = core.id;
        data.type = core.type;
        data.radius = RADIUS[core.type] || RADIUS.start;

        const cx = box.center ? box.x : box.x + box.width / 2;
        const cy = box.y + data.radius;
        data.center = { x: cx, y: cy };
        data.anchors = {
            top: { x: cx, y: cy - data.radius },
            bottom: { x: cx, y: cy + data.radius },
        };

        if ('end'===core.type)
            data.background = { color: Theme.fill };

        return data;
    }
}
