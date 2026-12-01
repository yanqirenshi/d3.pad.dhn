// CASE（選択）の描画クラス。
// 正規化済みデータ（datamodels/Case.js の出力）を、d3 のセレクション
// (place) に対して描画する。
//
// 左の「条件」列（WHENごとに1行、単純な1セルの箱）を積み重ね、条件列全体を
// 閉じた矩形のブラケット（条件ボックスへわずかに被る）で囲む。各条件からは
// 横線で対応する「本体」（registry.js経由でクラスごとに描画。_class省略時は
// COMMAND扱い。FOREACHのrowsと同じ考え方）へつなぐ。本体が複数行を持つ場合
// （例: ELSEで代入とSQLが連続する等）は、Pad.js本体の要素間と同じConnector
// 要素で行間をつなぎ、処理の連続性を表す。
// NOTE: CASE自身の開始-終了の縦線は引かない。トップレベルで使われる場合は
// Pad.jsが最後に描く開始-終了の縦線（Pad.js参照）で足り、FOREACH等に入れ子に
// なる場合はブラケットより下に浮いた線になってしまうだけで不要なため。
import ELEMENTS from '../registry.js';
import { attachClick } from './interactive.js';

const CONDITION_HEIGHT = 44;    // 条件ボックスの高さ（本体の実際の高さに関わらず固定）
const CONDITION_PADDING = 12;   // 条件ボックス内の左右余白
const BRACKET_GAP = 12;         // ブラケットと条件列の間隔
const BRACKET_OVERLAP = 20;     // ブラケット（ベースの四角）が条件ボックスへ被る量
const BRACKET_MARGIN = 8;       // ブラケットの上下が条件ボックスよりわずかに広がる量
const CONNECTOR_GAP = 14;       // 条件ボックス右端から本体左端までの横線の長さ

export default class Case {
    draw (place, data) {
        const g = place.append('g').attr('class', 'pad-case');

        const rowGap = data.row_gap;
        const conditionX = BRACKET_GAP;
        const connectorModel = new ELEMENTS.CONNECTOR.datamodel();
        const connectorPainter = new ELEMENTS.CONNECTOR.painter();

        // ブラケット（ベースの四角）は常に条件ボックスより下のレイヤーに置く
        // （条件ボックスの白背景で被った部分を隠すため）。寸法（高さ）は
        // 全行分の配置が確定した後に決まるため、ここでは仮の属性で追加して
        // おき、末尾で最終的な値に更新する。
        const bracket = g.append('rect')
            .attr('fill', 'none')
            .attr('stroke', data.stroke.color)
            .attr('stroke-width', data.stroke.width);

        // 1. 条件テキストをいったん描画して幅を測り、条件列の幅を揃える。
        //    when.else===trueの行はWHEN以外の場合（ELSE）を表し、条件式の
        //    かわりに固定ラベル「ELSE」を表示する。
        const conditionTexts = data.whens.map(when=>
            g.append('text')
                .attr('dominant-baseline', 'central')
                .style('font-family', data.font.family)
                .style('font-size', data.font.size)
                .attr('fill', data.font.color)
                .text(when.else ? 'ELSE' : when.condition)
        );
        const conditionWidths = conditionTexts.map(t=> t.node().getBBox().width);
        const conditionColumnWidth = (conditionWidths.length ? Math.max(...conditionWidths) : 0) + CONDITION_PADDING * 2;
        const bodyX = conditionX + conditionColumnWidth + CONNECTOR_GAP;

        // 2. WHENごとに、条件ボックス＋本体行を配置する
        let y = 0;
        let maxBodyWidth = 0;
        const rowTops = [];

        data.whens.forEach((when, i)=> {
            rowTops.push(y);

            conditionTexts[i]
                .attr('x', conditionX + CONDITION_PADDING)
                .attr('y', y + CONDITION_HEIGHT / 2);

            // ブラケットより上、条件テキストより下（'text'要素の直前に挿入）に置く。
            g.insert('rect', 'text')
                .attr('x', conditionX).attr('y', y)
                .attr('width', conditionColumnWidth).attr('height', CONDITION_HEIGHT)
                .attr('fill', '#fff')
                .attr('stroke', data.stroke.color)
                .attr('stroke-width', data.stroke.width);

            let rowY = y;
            let rowMaxWidth = 0;
            let prevRowData = null;
            (when.body || []).forEach(bodyRow=> {
                const rowClass = bodyRow._class || 'COMMAND';
                const entry = ELEMENTS[rowClass];
                if (!entry) return;

                const model = new entry.datamodel();
                const painter = new entry.painter();
                // center:trueにして、行のanchorを自身の中心ではなく左端
                // (=bodyX)にする。「連続性のある処理のベース」の規則
                // （要素の左端を線上に配置する）に合わせ、行同士を結ぶ
                // Connectorがまっすぐな縦線になるようにする。
                const rowData = model.normalize(bodyRow, { x: bodyX, y: rowY, width: 0, center: true });
                rowData.redraw = data.redraw;
                rowData.onElementClick = data.onElementClick;
                painter.draw(g, rowData);

                if (prevRowData) {
                    const connector = connectorModel.normalize(prevRowData.anchors.bottom, rowData.anchors.top);
                    connectorPainter.draw(g, connector);
                }
                prevRowData = rowData;

                rowMaxWidth = Math.max(rowMaxWidth, rowData.size ? rowData.size.w : 0);
                rowY = rowData.anchors.bottom.y + rowGap;
            });
            const bodyHeight = (when.body || []).length ? rowY - rowGap - y : 0;
            maxBodyWidth = Math.max(maxBodyWidth, rowMaxWidth);

            // 条件ボックスと本体をつなぐ横線（条件ボックスの高さの中央）
            g.append('line')
                .attr('x1', conditionX + conditionColumnWidth).attr('y1', y + CONDITION_HEIGHT / 2)
                .attr('x2', bodyX).attr('y2', y + CONDITION_HEIGHT / 2)
                .attr('stroke', data.stroke.color)
                .attr('stroke-width', data.stroke.width);

            const rowHeight = Math.max(CONDITION_HEIGHT, bodyHeight);
            y += rowHeight + rowGap;
        });

        const totalHeight = data.whens.length ? y - rowGap : 0;
        const totalWidth = bodyX + maxBodyWidth;

        // 3. 条件列を囲むブラケット（FOREACH/PARALLELと同様、閉じた矩形で表す）の
        // 最終的な寸法を確定させる。条件ボックス自体の範囲より上下にわずかに
        // 広げ、右辺は条件ボックスへ被せる（条件ボックスが上のレイヤーにある
        // ため、被った部分はその白背景で隠れる）。
        const bracketTop = (rowTops.length ? rowTops[0] : 0) - BRACKET_MARGIN;
        const bracketBottom = (rowTops.length ? rowTops[rowTops.length - 1] + CONDITION_HEIGHT : 0) + BRACKET_MARGIN;

        bracket
            .attr('x', 0).attr('y', bracketTop)
            .attr('width', BRACKET_GAP + BRACKET_OVERLAP).attr('height', bracketBottom - bracketTop);

        const x = data.position.x;
        g.attr('transform', `translate(${x},${data.position.y})`);

        data.size = { w: totalWidth, h: totalHeight };

        const anchorX = data.anchor_at_spine ? x : x + totalWidth / 2;
        data.anchors = {
            top: { x: anchorX, y: data.position.y },
            bottom: { x: anchorX, y: data.position.y + totalHeight },
        };

        attachClick(g, data);

        return g;
    }
}
