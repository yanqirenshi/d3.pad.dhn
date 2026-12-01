// SET/SET_FROM_QUERYブロックの描画クラス。
// 正規化済みデータ（datamodels/SetBlock.js の出力）を、d3 のセレクション
// (place) に対して描画する。データの正規化には関知しない。
//
// 「複数処理の実行」の基本形そのもの: 実行元（labelを表示する単純な1つの
// ボックス。FOREACHのようなブラケット装飾は付けない）から横線を「連続性の
// ある処理のベース」（縦線）まで引き、その線の上に本体（rows）の左端を
// 揃えて積み重ねる。本体が複数行のときは、Pad.js本体の要素間と同じ
// Connector要素で行間をつなぐ。行が1つしかない場合はベースの縦線・行間の
// Connectorのどちらも不要（つなぐ相手がいないため）。
import ELEMENTS from '../registry.js';
import { attachClick } from './interactive.js';

const LABEL_HEIGHT = 44;   // 実行元ボックスの高さ
const LABEL_PADDING = 12;  // 実行元ボックス内の左右余白
const CONNECTOR_GAP = 14;  // 実行元ボックス右端から本体（ベースの線）までの横線の長さ

export default class SetBlock {
    draw (place, data) {
        const g = place.append('g').attr('class', 'pad-set-block');

        const rowGap = data.row_gap;
        const connectorModel = new ELEMENTS.CONNECTOR.datamodel();
        const connectorPainter = new ELEMENTS.CONNECTOR.painter();

        const labelText = g.append('text')
              .attr('x', LABEL_PADDING)
              .attr('y', LABEL_HEIGHT / 2)
              .attr('dominant-baseline', 'central')
              .style('font-family', data.font.family)
              .style('font-size', data.font.size)
              .attr('fill', data.font.color)
              .text(data.label);

        const labelTextWidth = labelText.node().getBBox().width;
        const labelBoxWidth = labelTextWidth + LABEL_PADDING * 2;
        const bodyX = labelBoxWidth + CONNECTOR_GAP;

        // 実行元ボックスの枠（テキストより先に挿入し、下に来るようにする）
        g.insert('rect', 'text')
            .attr('x', 0).attr('y', 0)
            .attr('width', labelBoxWidth).attr('height', LABEL_HEIGHT)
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
            // center:trueにして、行のanchorを自身の中心ではなく左端(=bodyX)に
            // する。「連続性のある処理のベース」の規則（要素の左端を線上に
            // 配置する）に合わせ、行同士を結ぶConnectorがまっすぐな縦線になる
            // ようにする。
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

        // 実行元ボックスとベースの線をつなぐ横線（ボックスの高さの中央）
        g.append('line')
            .attr('x1', labelBoxWidth).attr('y1', LABEL_HEIGHT / 2)
            .attr('x2', bodyX).attr('y2', LABEL_HEIGHT / 2)
            .attr('stroke', data.stroke.color)
            .attr('stroke-width', data.stroke.width);

        // 「連続性のある処理のベース」（縦線、本体全高）。行が1つしかない
        // 場合はつなぐ相手がいないため描画しない。
        if (data.rows.length >= 2) {
            g.append('line')
                .attr('x1', bodyX).attr('y1', 0)
                .attr('x2', bodyX).attr('y2', totalHeight)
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
