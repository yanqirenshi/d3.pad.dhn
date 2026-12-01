// *EXPORT_WK のデータクラス。
// 見た目はCommand（EXECUTE_DS_CMD呼び出し）・Export（*EXPORT）のセル構成に
// 似るが、*の意味がまだ確定していないこと・出力先がワークテーブルである
// ことから、意図的に別要素として定義する。
import Theme from '../Theme.js';

const HEIGHT = 44;
const CHEVRON_DEPTH = 12;
const SQL_PLACEHOLDER = '{SQL : SELECT|UPDATE|DELETE|TRUNCATE|…}';

export default class ExportWk {
    dataTemplate () {
        return {
            table: '', // 出力先ワークテーブル（変数）名
            // 実行するSQLの種類（painters/Sql.jsのsqlDetail相当。dhnDocumentToPadNodes
            // が解決できなかった場合はプレースホルダーのまま）。
            detail: SQL_PLACEHOLDER,
            mode: null, // $_EXPORT_MODE_*（TRUNCATE/APPEND/RECREATE）。判明した場合のみ表示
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
            // painters/ExportWk.js が実測後に確定値へ更新する。
            anchors: { top: { x: 0, y: 0 }, bottom: { x: 0, y: HEIGHT } },
            _id: null,
            _core: null,
            _class: 'EXPORT_WK',
        };
    }

    // core: { id, table: string, description?: string }
    normalize (core, box) {
        if (!core) return null;

        const data = this.dataTemplate();
        data._core = core;
        data._id = core.id;
        data.table = core.table || '';
        data.detail = core.detail || SQL_PLACEHOLDER;
        data.mode = core.mode || null;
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
