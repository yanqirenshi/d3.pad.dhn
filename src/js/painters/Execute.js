// EXECUTEの描画クラス。「execute | ファイル名」の箱自体はCommandと全く同じ
// 見た目（painters/Command.jsのdrawCellsをそのまま再利用）。呼び出し先の
// wbs_idが分かっていれば、ファイル名セルをそのWBSページ（/wbs/<wbs_id>）への
// リンクにする（PADの展開に失敗していてもwbs_idだけ分かっていればリンクは
// 表示する）。
// 呼び出し先のPADノード配列（さらにその先の呼び出しも含めて全階層分。
// 解決できた場合のみ）があり、かつ「開く」状態（data.expanded）のときは、
// 箱の右側に呼び出し先スクリプトの丸ごとのPAD（開始～終了ターミネータ込み。
// 呼び出し先自身がさらにexecuteしていれば、その箱も同じ規則で再帰的に
// 展開されている）を別のPadインスタンスとして描画し、「複数処理の実行」と
// 同じ規則（実行元となるこの箱から、横線を1本、呼び出し先PADの縦線へ好きな
// 高さでつなぐ）に従って1本の横線を引く。呼び出し先が解決できない場合は、
// これまで通り「execute ファイル名」の箱だけを描画する。
//
// 呼び出し先が解決できている場合は、箱の左側に「開く／閉じる」のテキスト
// リンクを添え（展開・折りたたみのどちらでも常に同じ位置）、クリックで
// data._core.expanded を反転し、data.redraw()（このPAD全体を描き直す関数。
// Pad.js／FOREACH・CASE・PARALLEL・SET_BLOCKの各painterがdata.redrawとして
// 伝播させる）を呼んでレイアウトからやり直す。
import { drawCells } from './Command.js';
import { buildCalleePad } from '../datamodels/Execute.js';
import { START_RADIUS, BORDER_WIDTH } from '../datamodels/Terminal.js';
import { attachClick } from './interactive.js';

const CALLEE_GAP = 40;
const CALLEE_Y_OFFSET = START_RADIUS + BORDER_WIDTH;
const TOGGLE_LABEL_GAP = 12; // 箱の左端とラベルの間隔

// 「開く」「閉じる」のクリック可能なテキストラベルを、箱の左端から
// TOGGLE_LABEL_GAPだけ離れた位置に、右揃え（text-anchor:end）で描画する。
// ページ遷移ではないため<a>にはせず、下線付きテキストにクリックハンドラを
// 直接つける。
function drawToggleLabel (g, y, text, data, onClick) {
    g.append('text')
        .attr('x', -TOGGLE_LABEL_GAP).attr('y', y)
        .attr('text-anchor', 'end')
        .attr('dominant-baseline', 'central')
        .style('font-family', data.font.family)
        .style('font-size', data.font.size)
        .style('text-decoration', 'underline')
        .style('cursor', 'pointer')
        .attr('fill', data.font.color)
        .text(text)
        .on('click', onClick);
}

export default class Execute {
    draw (place, data) {
        const g = place.append('g').attr('class', 'pad-execute');

        const totalWidth = drawCells(g, {
            cells: ['execute', data.file],
            dividers: ['dotted'],
            links: data.wbsId ? [null, `/wbs/${data.wbsId}`] : undefined,
            font: data.font,
            stroke: data.stroke,
            chevron_depth: data.chevron_depth,
            height: data.size.h,
        });

        // 外枠（テキストより先に挿入し、下に来るようにする）
        g.insert('rect', ':first-child')
            .attr('width', totalWidth)
            .attr('height', data.size.h)
            .attr('fill', '#fff')
            .attr('stroke', data.stroke.color)
            .attr('stroke-width', data.stroke.width);

        // 呼び出し先PADがある場合、後続の要素（同じ本体内の次の行、または
        // Pad本体の次の要素）と重ならないよう、自分の高さ（anchors.bottom.y）
        // をdatamodels/Execute.jsのnormalize()と同じ式で広げておく。
        // ここで先に確定させないと、呼び出し元コンテナ（FOREACH/CASE/
        // PARALLEL/SET_BLOCK）側の行間隔の計算がこの描画結果（post-draw）の
        // anchorsを参照するため、広げた分が反映されない。
        let anchorHeight = data.size.h;

        const hasCallee = !!(data.callee && data.callee.length);
        const toggle = ()=> {
            if (data._core) data._core.expanded = !data.expanded;
            if (data.redraw) data.redraw();
        };

        if (hasCallee && data.expanded) {
            const calleePad = buildCalleePad(data.callee);
            const calleeHeight = calleePad.layout().height;
            anchorHeight = Math.max(data.size.h, calleeHeight);

            // 呼び出し元の箱の上端に揃えて（下方向にだけ）呼び出し先PADを
            // 並べる。上方向にはほぼ広がらないため、直前の行（の呼び出し先
            // PAD）と重なることがない。開始ターミネータの中心が横線の高さに
            // 来るよう、開始円の半径＋枠線の太さ分だけ上にずらす（開始円は
            // 自身の中心がbox.y+半径の位置に来るよう描画されるため、
            // そのままだと横線が円の上端付近を通ってしまう。枠線の太さぶんも
            // 加味してより中心に近づける）。横線は箱の高さの中央から、
            // 呼び出し先PADの縦線へつなぐ（縦線のどの高さでつないでも良い
            // という「複数処理の実行」の規則を満たす配置）。
            const calleeX = totalWidth + CALLEE_GAP;
            const calleeG = g.append('g').attr('transform', `translate(${calleeX}, ${-CALLEE_Y_OFFSET})`);
            calleePad.onElementClick(data.onElementClick);
            calleePad.draw(calleeG);

            g.append('line')
                .attr('x1', totalWidth).attr('y1', data.size.h / 2)
                .attr('x2', calleeX + calleePad._margin).attr('y2', data.size.h / 2)
                .attr('stroke', data.stroke.color)
                .attr('stroke-width', data.stroke.width);
        }

        // 「開く」「閉じる」は展開・折りたたみのどちらでも箱の左側の同じ位置
        // に添える（畳んだ状態では呼び出し先PADぶんのスペースは確保しない
        // ＝anchorHeightは箱自身の高さのまま）。
        if (hasCallee) {
            drawToggleLabel(g, data.size.h / 2, data.expanded ? '閉じる' : '開く', data, toggle);
        }

        const x = data.position.x;
        g.attr('transform', `translate(${x},${data.position.y})`);

        data.size.w = totalWidth;

        // anchor_at_spine=true（PAD全体を1本の縦線でつなぐ用途）のときは
        // 縦線の位置(=左端)をそのままanchorにする。falseのときは自分自身の
        // 中央をanchorにする（単体表示ページ用）。
        const anchorX = data.anchor_at_spine ? x : x + totalWidth / 2;
        data.anchors = {
            top: { x: anchorX, y: data.position.y },
            bottom: { x: anchorX, y: data.position.y + anchorHeight },
        };

        attachClick(g, data);

        return g;
    }
}
