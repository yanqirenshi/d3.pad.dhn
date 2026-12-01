// GENERATE_WKNAME（ワークテーブル名の生成）のデータクラス。
// 見た目はAssignment（代入文）に似ているが、意図的に別要素として定義する。
// GENERATE_WKNAMEは名前付きの関数であり、単なるSQL/リテラルの代入とは
// 異なる意味（ワークテーブル名の払い出し）を持つ可能性があるため。
// 入力データの正規化のみを担当し、描画は painters/GenerateWkname.js が
// 担当する（@yanqirenshi/d3.deployment の datamodels/painters 分離に倣う）。
import Theme from '../Theme.js';

const HEIGHT = 44;
const NOTCH_WIDTH = 12; // 代入先と値を区切る「＜」の横幅（浅め）
const DEFAULT_LABEL = 'work table';

export default class GenerateWkname {
    dataTemplate () {
        return {
            target_text: '',
            label: DEFAULT_LABEL, // 太字で表示する種別ラベル
            arg: '',              // GENERATE_WKNAMEの引数（例:'wk_idpos'）
            wbsId: null,          // argのwbs_id（解決できた場合のみ。WBSページへのリンクに使う）
            description: null,   // dhn-parserがブロック直前のコメントから抽出した説明。無ければnull
            size: { w: 0, h: HEIGHT }, // 幅はテキスト実測後に painter が確定する
            position: { x: 0, y: 0 },
            font: { family: '"Courier New", monospace', size: 14, color: Theme.text },
            stroke: { color: Theme.stroke, width: 1 },
            notch: { width: NOTCH_WIDTH },
            // trueのときConnector用のanchorをbox.x（PADの縦線位置）にする。
            // 見た目（描画位置）は常にbox.xからの左詰め＝変わらない。
            anchor_at_spine: false,
            // NOTE: 幅がテキスト実測依存のため、x座標は暫定値（yのみ確定）。
            // painters/GenerateWkname.js が実測後に確定値へ更新する。
            anchors: { top: { x: 0, y: 0 }, bottom: { x: 0, y: HEIGHT } },
            _id: null,
            _core: null,
            _class: 'GENERATE_WKNAME',
        };
    }

    // core: { id, target: string, arg: string, label?: string, description?: string }
    normalize (core, box) {
        if (!core) return null;

        const data = this.dataTemplate();
        data._core = core;
        data._id = core.id;
        data.target_text = core.target || '';
        data.arg = core.arg || '';
        data.wbsId = core.wbsId || null;
        data.label = core.label || DEFAULT_LABEL;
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
