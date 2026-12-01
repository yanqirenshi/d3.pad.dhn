// Assignment（代入文）のデータクラス。
// dhn-parser が出力する statement.assign（targets/value）をそのまま可視化する
// 要素。SQL代入（SET_FROM_QUERY等）・リテラル代入（SET等）のいずれも
// 「代入先 ← 値」という同じ形で表す。
// 入力データの正規化のみを担当し、描画は painters/Assignment.js が担当する
// （@yanqirenshi/d3.deployment の datamodels/painters 分離に倣う）。
import Theme from '../Theme.js';

const HEIGHT = 44;
const NOTCH_WIDTH = 12; // 代入先と値を区切る「＜」の横幅（浅め）

export default class Assignment {
    dataTemplate () {
        return {
            targets_text: '',
            value_text: '',
            description: null, // dhn-parserがブロック直前のコメントから抽出した説明。無ければnull
            size: { w: 0, h: HEIGHT }, // 幅はテキスト実測後に painter が確定する
            position: { x: 0, y: 0 },
            font: { family: '"Courier New", monospace', size: 14, color: Theme.text },
            stroke: { color: Theme.stroke, width: 1 },
            notch: { width: NOTCH_WIDTH },
            // trueのときConnector用のanchorをbox.x（PADの縦線位置）にする。
            // 見た目（描画位置）は常にbox.xからの左詰め＝変わらない。
            anchor_at_spine: false,
            // NOTE: 幅がテキスト実測依存のため、x座標は暫定値（yのみ確定）。
            // painters/Assignment.js が実測後に確定値へ更新する。
            anchors: { top: { x: 0, y: 0 }, bottom: { x: 0, y: HEIGHT } },
            _id: null,
            _core: null,
            _class: 'ASSIGNMENT',
        };
    }

    // core: { id, targets: string[], value_text: string, description?: string }
    // box: { x, y, width, center } 配置先の左上座標。widthはこの要素では
    // 使わない（テキストにちょうど収まる幅で描画するため）。
    normalize (core, box) {
        if (!core) return null;

        const data = this.dataTemplate();
        data._core = core;
        data._id = core.id;
        data.targets_text = (core.targets || []).join(', ');
        data.value_text = core.value_text || '';
        data.description = core.description || null;
        data.position = { x: box.x, y: box.y };
        data.anchor_at_spine = !!box.center;
        data.anchors = {
            top: { x: box.x, y: box.y },
            bottom: { x: box.x, y: box.y + HEIGHT },
        };

        return data;
    }
}
