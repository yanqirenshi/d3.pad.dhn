// FOREACH（繰返し）の描画クラス。
// 正規化済みデータ（datamodels/Foreach.js の出力）を、d3 のセレクション
// (place) に対して描画する。データの正規化には関知しない。
//
// ループ対象のラベル（本体の先頭行に揃えて配置）: 左にブラケット（矩形、
// ラベルの高さぶんのみ）を添え、右端から横線で内側セパレータへつなぐ。
// 内側セパレータ（縦線、本体全高）が本体の縦の連続性を表すため、ブラケット
// 自体はラベルの高さぶんだけでよい（CASEの条件列のような「その場所自体が
// スパインの一部」ではなく、ブラケットの右に本体が続く構造のため）。
// 内側セパレータの右に本体（各行はregistry.jsで対応するクラスを引き、その
// painterでそのまま描画する。_class省略時はCOMMAND扱い。これによりPARALLEL
// 等を本体の1行として入れ子にできる）を積み重ねる。本体が複数行のときは、
// Pad.js本体の要素間と同じConnector要素で行間をつなぎ、処理の連続性を表す。
import ELEMENTS from '../registry.js';
import { attachClick } from './interactive.js';

const BRACKET_WIDTH = 12;  // ループ対象ラベル左のブラケット（矩形）の幅
const LABEL_PADDING = 12;  // ループ対象ラベル内の左右余白
const LABEL_HEIGHT = 44;   // ループ対象ラベルの高さ（本体行の実際の高さに関わらず固定）
const INNER_GAP = 14;      // ループ対象ラベルと内側セパレータの間隔
const BODY_GAP = 0;        // 内側セパレータと本体の間隔

export default class Foreach {
    draw (place, data) {
        const g = place.append('g').attr('class', 'pad-foreach');

        const rowGap = data.row_gap;
        const connectorModel = new ELEMENTS.CONNECTOR.datamodel();
        const connectorPainter = new ELEMENTS.CONNECTOR.painter();

        const varBoxX = BRACKET_WIDTH;
        const varBoxY = 0;
        const varBoxHeight = LABEL_HEIGHT;

        // ループ対象ラベル左のブラケット（矩形。ラベルの高さぶんのみ）
        g.append('rect')
            .attr('x', 0).attr('y', varBoxY)
            .attr('width', BRACKET_WIDTH).attr('height', varBoxHeight)
            .attr('fill', 'none')
            .attr('stroke', data.stroke.color)
            .attr('stroke-width', data.stroke.width);

        const varText = g.append('text')
              .attr('x', varBoxX + LABEL_PADDING)
              .attr('y', varBoxY + varBoxHeight / 2)
              .attr('dominant-baseline', 'central')
              .style('font-family', data.font.family)
              .style('font-size', data.font.size)
              .attr('fill', data.font.color)
              .text(data.variable);

        const varTextWidth = varText.node().getBBox().width;
        const varBoxWidth = varTextWidth + LABEL_PADDING * 2;
        const innerSeparatorX = varBoxX + varBoxWidth + INNER_GAP;
        const bodyX = innerSeparatorX + BODY_GAP;

        // ループ対象ラベルの枠（ブラケットより上、テキストより下に挿入する）
        g.insert('rect', 'text')
            .attr('x', varBoxX).attr('y', varBoxY)
            .attr('width', varBoxWidth).attr('height', varBoxHeight)
            .attr('fill', '#fff')
            .attr('stroke', data.stroke.color)
            .attr('stroke-width', data.stroke.width);

        // 本体（各行。_classごとにregistry.jsで対応するデータクラス/描画クラスを引く）
        let y = 0;
        let maxRowWidth = 0;
        let prevRowData = null;
        data.rows.forEach(row=> {
            const rowClass = row._class || 'COMMAND';
            const entry = ELEMENTS[rowClass];
            if (!entry) return;

            const model = new entry.datamodel();
            const painter = new entry.painter();
            // center:trueにして、行のanchor（Connector計算に使う）を自身の
            // 中心ではなく左端(=内側セパレータの位置)にする。「連続性のある
            // 処理のベース」の規則（要素の左端を線上に配置する）に合わせる
            // ことで、行同士を結ぶConnectorがまっすぐな縦線になる。
            const rowData = model.normalize(row, { x: bodyX, y, width: 0, center: true });
            rowData.redraw = data.redraw;
            rowData.onElementClick = data.onElementClick;
            painter.draw(g, rowData);

            if (prevRowData) {
                const connector = connectorModel.normalize(prevRowData.anchors.bottom, rowData.anchors.top);
                connectorPainter.draw(g, connector);
            }
            prevRowData = rowData;

            maxRowWidth = Math.max(maxRowWidth, rowData.size ? rowData.size.w : 0);
            y = rowData.anchors.bottom.y + rowGap;
        });

        const totalHeight = data.rows.length ? y - rowGap : 0;
        const totalWidth = bodyX + maxRowWidth;

        // ループ対象ラベルと内側セパレータをつなぐ横線（ラベルの高さの中央）
        g.append('line')
            .attr('x1', varBoxX + varBoxWidth).attr('y1', varBoxY + varBoxHeight / 2)
            .attr('x2', innerSeparatorX).attr('y2', varBoxY + varBoxHeight / 2)
            .attr('stroke', data.stroke.color)
            .attr('stroke-width', data.stroke.width);

        // 内側セパレータ（縦線、本体全高。「連続性のある処理のベース」＝
        // 複数の処理をつなぐための線のため、行が1つしかない場合はつなぐ
        // 相手がおらず不要。ラベルからの横線が行自身の左端まで届いている
        // ため、それだけで十分）。
        if (data.rows.length >= 2) {
            g.append('line')
                .attr('x1', innerSeparatorX).attr('y1', 0)
                .attr('x2', innerSeparatorX).attr('y2', totalHeight)
                .attr('stroke', data.stroke.color)
                .attr('stroke-width', data.stroke.width);
        }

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
