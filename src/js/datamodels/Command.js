// Command（EXECUTE_DS_CMD呼び出し）のデータクラス。
// dwscr_execute / dwmem_load / dwtab_rebuild / dwtab_export_csv など、
// EXECUTE_DS_CMDの中で呼ばれる各コマンドを「ラベル＋引数」の並びとして
// 表す。表示する引数はコマンドごとに人が選んだ重要なものだけを固定で
// 持たせる（汎用的な自動選択ロジックは持たない）。
// 入力データの正規化のみを担当し、描画は painters/Command.js が担当する
// （@yanqirenshi/d3.deployment の datamodels/painters 分離に倣う）。
import Theme from '../Theme.js';

const HEIGHT = 44;
const CHEVRON_DEPTH = 12;

export default class Command {
    dataTemplate () {
        return {
            // cells: string[]（先頭はラベル。以降は表示する引数）
            // dividers: ('dotted'|'solid'|{type:'chevron', direction:'left'|'right'})[]
            //   要素数は cells.length - 1。dotted=ラベルと最初の引数の区切り、
            //   solid=引数同士の区切り、chevron=前の値が次の値へ流れ込む
            //   （Assignmentの「＜」と同じ役割）ことを表す。
            cells: [],
            dividers: [],
            // cellsと同じ長さの配列（省略可）。リンクさせたいセルの位置に
            // URL文字列、それ以外はnullを入れる（例: dwmem_load/dwtab_rebuild
            // が対象とするテーブル名セルをWBSページへのリンクにする）。
            links: [],
            description: null, // dhn-parserがブロック直前のコメントから抽出した説明。無ければnull
            font: { family: '"Courier New", monospace', size: 14, color: Theme.text },
            stroke: { color: Theme.stroke, width: 1 },
            chevron_depth: CHEVRON_DEPTH,
            size: { w: 0, h: HEIGHT }, // 幅はテキスト実測後に painter が確定する
            position: { x: 0, y: 0 },
            // trueのときConnector用のanchorをbox.x（PADの縦線位置）にする。
            // 見た目（描画位置）は常にbox.xからの左詰め＝変わらない。
            anchor_at_spine: false,
            // NOTE: 幅がテキスト実測依存のため、x座標は暫定値（yのみ確定）。
            // painters/Command.js が実測後に確定値へ更新する。
            anchors: { top: { x: 0, y: 0 }, bottom: { x: 0, y: HEIGHT } },
            _id: null,
            _core: null,
            _class: 'COMMAND',
        };
    }

    normalize (core, box) {
        if (!core) return null;

        const data = this.dataTemplate();
        data._core = core;
        data._id = core.id;
        data.cells = core.cells || [];
        data.dividers = core.dividers || [];
        data.links = core.links || [];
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
