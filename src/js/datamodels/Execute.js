// EXECUTE（EXECUTE_DS_CMDのdwscr_execute呼び出し）のデータクラス。
// 「execute | ファイル名」の箱自体はCommandと同じ見た目だが、呼び出し先の
// .dhnのPADノード配列（dhn/dhnFetch.jsのresolveExecuteCallees経由で、
// さらにその先の呼び出しも含めて全階層再帰的に解決済みなら core.calleeに
// 入っている。解決できなければnull）と、呼び出し先のwbs_id（core.wbsId。
// ファイル名の表示をWBSページへのリンクにするために使う。PADの展開に失敗
// していてもwbs_idだけ分かっていれば設定される）をそのまま保持する。
// 入力データの正規化のみを担当し、描画は painters/Execute.js が担当する。
import Theme from '../Theme.js';
import Pad from '../Pad.js';

const HEIGHT = 44;
const CHEVRON_DEPTH = 12;
const CALLEE_PAD_WIDTH = 750;
const CALLEE_PAD_GAP = 24;

// 呼び出し先のPADノード配列から、実際に描画・高さ計測に使うPadインスタンス
// を組み立てる。datamodel側の事前の高さ計算（後続要素と重ならないための
// スペース確保）と、painter側の実描画とで同じジオメトリになるよう、
// 生成方法をここに1箇所だけ持つ。
export function buildCalleePad (nodes) {
    return new Pad({ width: CALLEE_PAD_WIDTH, gap: CALLEE_PAD_GAP, center: true }).data(nodes);
}

export default class Execute {
    dataTemplate () {
        return {
            file: '',
            callee: null, // 呼び出し先のPADノード配列（全階層分。解決できた場合のみ）
            wbsId: null, // 呼び出し先のwbs_id（解決できた場合のみ。WBSページへのリンクに使う）
            expanded: true, // falseなら呼び出し先PADを畳んで隠す（painters/Execute.jsの「開く／閉じる」）
            font: { family: '"Courier New", monospace', size: 14, color: Theme.text },
            stroke: { color: Theme.stroke, width: 1 },
            chevron_depth: CHEVRON_DEPTH,
            size: { w: 0, h: HEIGHT }, // 幅はテキスト実測後に painter が確定する
            position: { x: 0, y: 0 },
            // trueのときConnector用のanchorをbox.x（PADの縦線位置）にする。
            // 見た目（描画位置）は常にbox.xからの左詰め＝変わらない。
            anchor_at_spine: false,
            anchors: { top: { x: 0, y: 0 }, bottom: { x: 0, y: HEIGHT } },
            _id: null,
            _core: null,
            _class: 'EXECUTE',
        };
    }

    normalize (core, box) {
        if (!core) return null;

        const data = this.dataTemplate();
        data._core = core;
        data._id = core.id;
        data.file = core.file || '';
        data.callee = core.callee || null;
        data.wbsId = core.wbsId || null;
        data.expanded = core.expanded !== false;
        data.position = { x: box.x, y: box.y };
        data.anchor_at_spine = !!box.center;

        // 呼び出し先PAD（あれば、かつ「開く」状態のときだけ）は自分の箱の
        // 上端に揃えて（下方向にだけ）配置する（painters/Execute.js参照）。
        // 上方向には広がらないため、前の行との間で重なることはない。その
        // 全高が自分の箱の高さより大きい分だけ、後続の要素と重ならないよう
        // 自分の高さ（anchors.bottom.y）を広げておく。「閉じる」状態では
        // 呼び出し先PADぶんの高さを確保しない（自分の箱の高さだけに戻る）。
        let height = HEIGHT;
        if (data.expanded && data.callee && data.callee.length) {
            const calleeHeight = buildCalleePad(data.callee).layout().height;
            height = Math.max(HEIGHT, calleeHeight);
        }

        data.anchors = {
            top: { x: box.x, y: box.y },
            bottom: { x: box.x, y: box.y + height },
        };

        return data;
    }
}
