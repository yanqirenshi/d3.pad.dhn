// SQL（SQL($_SQL_AUTO_COMMIT_ON) { ... }）のデータクラス。
// 見た目はCommand/Export/ExportWkのセル構成に似るが、SELECT/UPDATE/DELETE/
// TRUNCATE等どの文が来るか特定できないため、意図的に別要素として定義する。
// ただしINSERT/UPDATE/DELETEはdhn-parserが対象テーブル名まで構造化パース
// できているため、tableフィールドとして持たせ、判明した場合のみ表示する。
import Theme from '../Theme.js';

const HEIGHT = 44;
const DEFAULT_DETAIL = 'SELECT|UPDATE|DELETE|TRUNCATE|…';

export default class Sql {
    dataTemplate () {
        return {
            detail: DEFAULT_DETAIL, // 右側セルに表示する内容
            table: null, // INSERT/UPDATE/DELETEの対象テーブル名。判明した場合のみ表示
            description: null, // dhn-parserがブロック直前のコメントから抽出した説明。無ければnull
            font: { family: '"Courier New", monospace', size: 14, color: Theme.text },
            stroke: { color: Theme.stroke, width: 1 },
            size: { w: 0, h: HEIGHT }, // 幅はテキスト実測後に painter が確定する
            position: { x: 0, y: 0 },
            // trueのときConnector用のanchorをbox.x（PADの縦線位置）にする。
            // 見た目（描画位置）は常にbox.xからの左詰め＝変わらない。
            anchor_at_spine: false,
            // NOTE: 幅がテキスト実測依存のため、x座標は暫定値（yのみ確定）。
            // painters/Sql.js が実測後に確定値へ更新する。
            anchors: { top: { x: 0, y: 0 }, bottom: { x: 0, y: HEIGHT } },
            _id: null,
            _core: null,
            _class: 'SQL',
        };
    }

    // core: { id, detail?: string, table?: string, description?: string }
    normalize (core, box) {
        if (!core) return null;

        const data = this.dataTemplate();
        data._core = core;
        data._id = core.id;
        data.detail = core.detail || DEFAULT_DETAIL;
        data.table = core.table || null;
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
