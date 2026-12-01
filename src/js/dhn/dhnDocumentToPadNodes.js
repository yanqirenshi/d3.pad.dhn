// dhn-parser（Rust、hub/public/dhn/**/*.dhn.json）の出力を、PAD描画用の
// ノード配列（datamodels/painters がそのまま消費できる、_classごとの
// オブジェクトの配列）へ変換する「データクラス」。
//
// dhn-parserはDHN言語の構文（CONNECT/SET/SET_FROM_QUERY/EXPORT/EXPORT_WK/
// EXECUTE_DS_CMD/PARALLEL/TASK/FOREACH/CASE/WHEN/ELSE/SQL）をブロック木として
// 出力するだけで、PADの記号（要素）が何かは一切知らない。逆にこのファイルは
// PADの記号が何かを知っているが、DHN構文をパースする責務は一切持たない
// （パーサーとレンダラーの責務を分離する）。
//
// `//`によるコメント（コメントアウトされたブロックまるごとを含む）は
// dhn-parser側で既に「commentsフィールド」として本来のコードから分離済み
// なので、ここでは単に無視する（comments を読まない）だけで、コメントアウト
// された処理を描画対象から自然に除外できる。
//
// 描画側（painters/registry.js等）は一切変更しない。ここが生成するノードの
// 形（_class/targets/table/cells/rows/whens等）は、これまで hub/src/data/
// DHN_PAD.js に手書きしてきたものと同じ形に合わせてある。
const CHEVRON_RIGHT = { type: 'chevron', direction: 'right' };

function stripQuotes (text) {
    if (typeof text !== 'string') return text;
    if (text.length >= 2 && text.startsWith('"') && text.endsWith('"')) {
        return text.slice(1, -1);
    }
    return text;
}

// dhn-parserはブロック単位（SQL/EXPORT等、直前の`//`コメント群に
// `description: ...`があればblock.descriptionへ既に抽出済み）のみを対象に
// しており、SET/SET_FROM_QUERY内の個々の代入文（statements[]）はcommentsの
// ままになっている（statement.descriptionは無い）。そのためここで同じ
// 規則（`description:`で始まる行、区切り線の有無は問わない、複数該当時は
// 最初の1つ）をJS側でも適用する（dhn-parser/src/main.rsのextract_description
// と同じロジック）。
function extractDescription (comments) {
    for (const c of (comments || [])) {
        if (typeof c !== 'string' || !c.startsWith('description:')) continue;
        const value = c.slice('description:'.length).trim();
        if (value) return value;
    }
    return null;
}

// `"${ScriptPath}cvs_商品マスタ作成.dhn"` や `"SCRIPT_ROOT/foodata/xxx.dhn"`
// から、実行対象のスクリプトファイル名だけを取り出す
// （`${変数}`プレフィックスとディレクトリパスを除去する）。
function scriptBaseName (arg) {
    const text = stripQuotes(arg).replace(/\$\{[^}]*\}/g, '');
    const parts = text.split('/');
    return parts[parts.length - 1];
}

// EXECUTE_DS_CMDのdwscr_execute（他の.dhnをまるごと呼び出す命令）呼び出しで
// あれば、呼び出し先のファイル名を返す（dwscr_execute以外はnull）。
function executeTargetFile (block) {
    const statement = block.statements && block.statements[0];
    const call = statement && statement.assign && statement.assign.value;
    if (!call || call.kind !== 'call' || call.name !== 'dwscr_execute') return null;
    return scriptBaseName((call.args || [])[0]);
}

// ブロック自体（NAME(args) { body }）を、実際にDHN上に書かれている形に
// できるだけ近い形の1つのコード片として復元する。インスペクタ（要素クリック
// 時に画面右に表示するパネル、libs/pad/components/ElementInspector.js）で
// 「実行するコード」として表示する用途。dhn-parserは`//`コメントを既に
// commentsへ分離済みなので、ここで組み立てるコードにコメントは含まれない。
function blockSource (block) {
    if (!block) return null;
    const args = (block.args || []).join(', ');
    return `${block.name}(${args}) {\n${block.body || ''}\n}`;
}

// テーブル名セルにwbs_idが解決できれば、そのセルだけWBSページへのリンクに
// する links 配列（cellsと同じ長さ、リンクしないセルはnull）を作る。
function tableLinks (cellCount, tableCellIndex, tableName, resolveTableWbsId) {
    const wbsId = resolveTableWbsId ? resolveTableWbsId(tableName) : null;
    if (!wbsId) return undefined;
    const links = new Array(cellCount).fill(null);
    links[tableCellIndex] = `/wbs/${wbsId}`;
    return links;
}

// EXECUTE_DS_CMD（*EXECUTE_DS_CMDも同じ扱い。starの有無はコマンドの中身の
// 見た目に影響しない）の呼び出し（dwmem_load/dwtab_rebuild/dwtab_export_csv。
// dwscr_executeはEXECUTE要素として別扱いのため、ここには来ない）を、
// COMMANDのセル構成（cells/dividers/links）に変換する。
//
// resolveTableWbsId: テーブル名を受け取り、そのテーブルのWBSページのwbs_id
// （解決できない場合はnull）を返す関数。dwmem_load/dwtab_rebuildが対象と
// するテーブル名のセルを、そのWBSページへのリンクにするために使う
// （呼び出し元はDHN_SCRIPTS.js全体のoutputs/inputsから構築する。
// dhn/dhnFetch.jsのresolveTableWbsId参照）。
function commandFromExecuteDsCmd (block, resolveTableWbsId) {
    const statement = block.statements && block.statements[0];
    const call = statement && statement.assign && statement.assign.value;
    if (!call || call.kind !== 'call') return null;

    const args = call.args || [];
    switch (call.name) {
    case 'dwmem_load': {
        const table = stripQuotes(args[2]);
        return {
            cells: ['load', table, stripQuotes(args[0])],
            dividers: ['dotted', 'solid'],
            links: tableLinks(3, 1, table, resolveTableWbsId),
        };
    }
    case 'dwtab_rebuild': {
        const table = stripQuotes(args[1]);
        return {
            cells: ['rebuild', table, stripQuotes(args[2]), stripQuotes(args[3]), stripQuotes(args[4])],
            dividers: ['dotted', 'solid', 'solid', 'solid'],
            links: tableLinks(5, 1, table, resolveTableWbsId),
        };
    }
    case 'dwtab_export_csv':
        return {
            cells: ['export csv', '{SQL}', stripQuotes(args[3]), stripQuotes(args[4]), stripQuotes(args[6])],
            dividers: ['dotted', CHEVRON_RIGHT, 'solid', 'solid'],
        };
    default:
        // 未知のコマンド。セルの並びを決め打ちできないため、名前と引数を
        // そのまま列挙する。
        return { cells: [call.name, ...args.map(stripQuotes)], dividers: args.map(()=> 'solid') };
    }
}

// 表示上、極端に長いテキスト（例: `;`区切りが無いDHNソースで複数行の
// リテラル連結が1文としてまとまってしまった場合等）は箱の幅が際限なく
// 広がってしまうため切り詰める。通常の代入文・SQL文の長さは超えない
// 閾値にしてあるので、普段はそのまま全文を表示する。
const VALUE_TEXT_MAX_LENGTH = 200;

function truncateValueText (text) {
    if (typeof text !== 'string' || text.length <= VALUE_TEXT_MAX_LENGTH) return text;
    return `${text.slice(0, VALUE_TEXT_MAX_LENGTH)}…`;
}

// SET/SET_FROM_QUERYの各代入文（statements[]）を、ASSIGNMENT/GENERATE_WKNAMEの
// PADノードに変換する。{}内の文をまとめず、文ごとに個別のノードとして描画する
// （現状の方針。SET(){}をひとつのグラフ要素にまとめるかは将来の検討事項）。
// resolveWorkTableWbsId: GENERATE_WKNAMEが払い出すワークテーブル名（1引数、
// 呼び出し元でこのスクリプトのファイル名に束縛済み）を受け取り、そのWBS
// ページのwbs_id（解決できない場合はnull）を返す関数。ワークテーブルは
// スクリプトごとのローカルな一時テーブルのため、WBS上は「テーブル名@
// ファイル名」の複合キーで登録されている（dhn/dhnFetch.jsのresolveWorkTableWbsId
// ／hub/src/data/WBS/WORKPACKAGES.js参照）。dwmem_load/dwtab_rebuild/EXPORTが
// 対象とする実テーブル（resolveTableWbsId）とは別の索引を使う。
function nodesFromSetStatements (block, resolveWorkTableWbsId) {
    return (block.statements || []).map(statement=> {
        const assign = statement.assign;
        if (!assign) return null;
        const value = assign.value;
        const description = extractDescription(statement.comments);

        if (value.kind === 'call' && value.name === 'GENERATE_WKNAME') {
            const arg = stripQuotes((value.args || [])[0]);
            return {
                _class: 'GENERATE_WKNAME',
                target: assign.targets[0],
                arg,
                wbsId: resolveWorkTableWbsId ? resolveWorkTableWbsId(arg) : null,
                description,
                code: statement.raw,
            };
        }

        let valueText;
        if (value.kind === 'sql' || value.kind === 'literal') {
            valueText = value.text;
        } else if (value.kind === 'call') {
            valueText = `${value.name}(${(value.args || []).join(', ')})`;
        } else {
            valueText = '';
        }

        return { _class: 'ASSIGNMENT', targets: assign.targets, value_text: truncateValueText(valueText), description, code: statement.raw };
    }).filter(Boolean);
}

// dhn-parserが構造化パースに失敗した生SQL（`${...}`マクロがSQL文中に混ざる
// 等）でも、先頭のSQLキーワードだけは読み取れることがほとんどのため、
// それを命令種別として使う（あくまで表示用の簡易判定。SQLの妥当性検証等は
// 行わない）。
const SQL_KEYWORD_PATTERN = /^\s*(SELECT|UPDATE|DELETE|INSERT|TRUNCATE|MERGE)\b/i;

// SQL(...)の中身から対象の文の種類（UPDATE/DELETE/INSERT/SELECT等）を判定する。
// dhn-parser側で構造化パースに失敗した場合は、生SQLの先頭キーワードで代用する。
// それも読み取れない場合のみ汎用のプレースホルダーにフォールバックする。
// plain=trueのときは種別のみ（例: "UPDATE"）を返す（SQL要素用。テーブル名を
// 別セルで表示するため`{SQL: ...}`の囲みは不要）。falseまたは省略時は
// EXPORT/EXPORT_WK用に従来通り`{SQL: XXX}`の形で返す。
function sqlDetail (block, plain) {
    const statement = block.sql_statements && block.sql_statements[0];
    const type = statement && statement.parsed && statement.parsed.type;
    if (type) return plain ? type.toUpperCase() : `{SQL: ${type.toUpperCase()}}`;

    const keywordMatch = statement && typeof statement.raw === 'string' && statement.raw.match(SQL_KEYWORD_PATTERN);
    if (keywordMatch) return plain ? keywordMatch[1].toUpperCase() : `{SQL: ${keywordMatch[1].toUpperCase()}}`;

    return plain ? 'SELECT|UPDATE|DELETE|TRUNCATE|…' : '{SQL : SELECT|UPDATE|DELETE|TRUNCATE|…}';
}

// INSERT/UPDATE/DELETEのみ、dhn-parserが構造化パース済みならparsed.tableに
// 対象テーブル名が入っている（SELECTはFROM/JOINが複数あり得るため対象外）。
function sqlTargetTable (block) {
    const statement = block.sql_statements && block.sql_statements[0];
    const parsed = statement && statement.parsed;
    if (!parsed || !['insert', 'update', 'delete'].includes(parsed.type)) return null;

    return parsed.table || null;
}

// EXPORT/EXPORT_WKの出力先（テーブル名の文字列リテラル、またはワークテーブル
// を指す変数）を取り出す。
function exportTarget (block) {
    return stripQuotes(block.args[1]);
}

// EXPORT/EXPORT_WKの3番目の引数（$_EXPORT_MODE_*）から、書き込みモードの
// 表示用ラベルを取り出す。未知の値・引数自体が無い場合はnull（セル自体を
// 表示しない）。
const EXPORT_MODE_LABELS = {
    '$_EXPORT_MODE_TRUNCATE': 'TRUNCATE',
    '$_EXPORT_MODE_APPEND': 'APPEND',
    '$_EXPORT_MODE_RECREATE': 'RECREATE',
};

function exportMode (block) {
    const raw = block.args && block.args[2];
    return (raw && EXPORT_MODE_LABELS[raw]) || null;
}

// 1ブロックをPADノードに変換する。0個（CONNECTなど対応する記号を持たない
// ブロック）・1個（EXPORT/PARALLEL/FOREACH/CASE/SQL/EXECUTE等）・複数個
// （SET/SET_FROM_QUERYは文の数だけ）のいずれの場合もあるため、常に配列を返す。
//
// resolveCallee: EXECUTE_DS_CMDのdwscr_executeが呼び出しているファイル名
// （scriptBaseName後）を受け取り、{nodes, wbsId}（解決できない場合はnull）を
// 返す関数。呼び出し元（dhn/dhnFetch.jsのresolveExecuteCallees）が、
// DHN_SCRIPTS.jsのexecution.callsを使って呼び出し先の.dhn.jsonを事前に取得し、
// 呼び出し先がさらに呼び出している.dhnも再帰的に解決した上でdhnDocumentToPadNodes
// へ渡す（全階層展開。循環参照はresolveExecuteCallees側のvisitedで防ぐ）。
// resolveTableWbsId: commandFromExecuteDsCmd参照。
// resolveWorkTableWbsId: nodesFromSetStatements参照。
function blockToNodes (block, resolveCallee, resolveTableWbsId, resolveWorkTableWbsId) {
    switch (block.name) {
    case 'CONNECT':
        return [];

    case 'SET':
    case 'SET_FROM_QUERY': {
        // 「連続性のある処理のベース」＋「複数処理の実行」の考え方に基づき、
        // SET(){}/SET_FROM_QUERY(){}自体を実行元（SET_BLOCK）とし、{}内の
        // 代入文（1つとは限らない）をその本体（rows）としてまとめる。
        const rows = nodesFromSetStatements(block, resolveWorkTableWbsId);
        if (!rows.length) return [];
        return [{
            _class: 'SET_BLOCK',
            label: block.name === 'SET_FROM_QUERY' ? 'SET QUERY' : 'SET',
            rows,
        }];
    }

    case 'EXECUTE_DS_CMD': {
        const file = executeTargetFile(block);
        if (file) {
            const resolved = resolveCallee ? resolveCallee(file) : null;
            return [{ _class: 'EXECUTE', file, callee: resolved && resolved.nodes, wbsId: resolved && resolved.wbsId, code: blockSource(block) }];
        }
        const command = commandFromExecuteDsCmd(block, resolveTableWbsId);
        return command ? [{ _class: 'COMMAND', ...command, description: block.description || null, code: blockSource(block) }] : [];
    }

    case 'EXPORT': {
        // EXPORT_WKと異なり出力先は常に実テーブル名（ワークテーブル変数では
        // ない）のため、resolveTableWbsIdでWBSページへのリンクを解決できる。
        const table = exportTarget(block);
        return [{
            _class: block.starred ? 'EXPORT' : 'EXPORT_PLAIN',
            table,
            detail: sqlDetail(block),
            mode: exportMode(block),
            description: block.description || null,
            wbsId: resolveTableWbsId ? resolveTableWbsId(table) : null,
            code: blockSource(block),
        }];
    }

    case 'EXPORT_WK':
        return [{ _class: block.starred ? 'EXPORT_WK' : 'EXPORT_WK_PLAIN', table: exportTarget(block), detail: sqlDetail(block), mode: exportMode(block), description: block.description || null, code: blockSource(block) }];

    case 'SQL':
        // DELETE FROM <table>（WHERE無し、いわゆる洗い替えの削除）を含め、
        // 対象テーブルの有無によらず汎用のSQL要素（ラベル｜種別｜対象テーブル）で
        // 表す。テーブル名を別セルで表示するためsqlDetailはplain（`{SQL: }`の
        // 囲みなし）で呼ぶ。block.descriptionはdhn-parserがブロック直前の
        // コメントから抽出したもので、無いブロックも多いため存在する場合のみ渡す。
        return [{ _class: 'SQL', detail: sqlDetail(block, true), description: block.description || null, table: sqlTargetTable(block), code: blockSource(block) }];

    case 'PARALLEL':
        return [{
            _class: 'PARALLEL',
            tasks: (block.children || []).map(task=> ({ rows: bodyNodes(task, resolveCallee, resolveTableWbsId, resolveWorkTableWbsId) })),
        }];

    case 'FOREACH':
        return [{
            _class: 'FOREACH',
            variable: block.args[0],
            rows: bodyNodes(block, resolveCallee, resolveTableWbsId, resolveWorkTableWbsId),
        }];

    case 'CASE':
        return [{
            _class: 'CASE',
            whens: (block.children || []).map(branch=> (
                branch.name === 'ELSE'
                    ? { else: true, body: bodyNodes(branch, resolveCallee, resolveTableWbsId, resolveWorkTableWbsId) }
                    : { condition: branch.args[0], body: bodyNodes(branch, resolveCallee, resolveTableWbsId, resolveWorkTableWbsId) }
            )),
        }];

    default:
        return [];
    }
}

function blocksToNodes (blocks, resolveCallee, resolveTableWbsId, resolveWorkTableWbsId) {
    return (blocks || []).flatMap(block=> blockToNodes(block, resolveCallee, resolveTableWbsId, resolveWorkTableWbsId));
}

// PARALLELのTASK・FOREACH・CASEのWHEN/ELSEなど、`{...}`本体を持つブロックを
// PADノード配列に変換する。本体が入れ子のブロック列であればそのまま
// blocksToNodesに委ねるが、実行文が無くコメントだけの本体（例:
// 「WHEN(...){ // 何もしない }」）の場合は、dhn-parserがそのコメントを
// `{raw:"", comments:[...]}`という文として残すため、それを検出して
// プレースホルダー（COMMAND、コメント文言をそのままラベルにする）を表示する。
function bodyNodes (block, resolveCallee, resolveTableWbsId, resolveWorkTableWbsId) {
    if (block.children) return blocksToNodes(block.children, resolveCallee, resolveTableWbsId, resolveWorkTableWbsId);

    if (block.statements) {
        const nodes = nodesFromSetStatements(block, resolveWorkTableWbsId);
        if (nodes.length) return nodes;

        const commentOnly = block.statements.find(s=> !s.assign && s.comments && s.comments.length);
        if (commentOnly) {
            return [{ _class: 'COMMAND', cells: [commentOnly.comments.join(' ')], dividers: [] }];
        }
    }

    return [];
}

// idはPad.jsが要素を並べる際のReact key用途にのみ使うため、通し番号で十分。
function assignIds (nodes) {
    return nodes.map((node, i)=> ({ ...node, id: `${node._class}-${i}` }));
}

// dhn-parserの出力（{file, blocks, lineage}）から、PAD描画用のノード配列
// （開始・終了ターミネータを含む）を生成する。resolveCalleeを渡すと、
// EXECUTE_DS_CMD(dwscr_execute)で呼び出している.dhnのPADを併せて表示できる
// （省略時は「execute ファイル名」の通常表示のまま）。resolveTableWbsIdを
// 渡すと、dwmem_load/dwtab_rebuild/EXPORTが対象とする実テーブル名をそのWBS
// ページへのリンクにできる。resolveWorkTableWbsId（{table, file}を受け取る
// 2引数の関数）を渡すと、GENERATE_WKNAMEが払い出すワークテーブル名を、この
// ドキュメント自身のファイル名（document.file）に束縛した上でWBSページへの
// リンクにできる（ワークテーブルはスクリプトごとのローカルな一時テーブルの
// ため、同じ名前でもファイルが違えば別のWBSページになる）。いずれも省略時は
// リンクなしの通常表示のまま。
export default function dhnDocumentToPadNodes (document, resolveCallee, resolveTableWbsId, resolveWorkTableWbsId) {
    const file = scriptBaseName(document && document.file);
    const resolveArgWbsId = resolveWorkTableWbsId ? (arg)=> resolveWorkTableWbsId(arg, file) : null;
    const nodes = blocksToNodes(document && document.blocks, resolveCallee, resolveTableWbsId, resolveArgWbsId);
    return assignIds([
        { _class: 'TERMINAL', type: 'start' },
        ...nodes,
        { _class: 'TERMINAL', type: 'end' },
    ]);
}
