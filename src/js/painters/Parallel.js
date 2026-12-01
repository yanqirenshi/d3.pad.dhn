// Parallel（PARALLEL { TASK{...} TASK{...} }）の描画クラス。
// 正規化済みデータ（datamodels/Parallel.js の出力）を、d3 のセレクション
// (place) に対して描画する。データの正規化には関知しない。
//
// 各TASKは、{rows: [...]}を持つ場合はFOREACH/CASEの本体と同じくregistry.js
// 経由で行ごとに描画し（複数の文が連続するTASKを表す）、持たない場合は
// 従来通りpainters/Command.jsのCommandクラスをそのまま流用して1行の矩形として
// 描画する（要素間・行間はrow_gapぶんの余白を空けて縦に並べる）。
// 左端には、並行実行であることを表す矩形のブラケット
// （元のPADには無い、このプロジェクト独自の拡張記号）を添える。
// {rows: [...]}を持つTASKで複数行を描画するときは、Pad.js本体の要素間と
// 同じConnector要素で行間をつなぎ、処理の連続性を表す。
import Command from './Command.js';
import ELEMENTS from '../registry.js';
import { attachClick } from './interactive.js';

const commandPainter = new Command();

export default class Parallel {
    draw (place, data) {
        // 幅がテキスト実測に依存するため、先にローカル座標(0,0起点)で内容を
        // 描いてから、実測幅を使ってg全体の配置(x)とanchorsを確定する。
        const g = place.append('g').attr('class', 'pad-parallel');

        const bodyX = data.bracket.width + data.bracket.margin;
        const rowHeight = data.row_height;
        const rowGap = data.row_gap;
        const connectorModel = new ELEMENTS.CONNECTOR.datamodel();
        const connectorPainter = new ELEMENTS.CONNECTOR.painter();

        let y = 0;
        let maxWidth = 0;

        data.tasks.forEach(task=> {
            if (task.rows) {
                let rowY = y;
                let prevRowData = null;
                task.rows.forEach(row=> {
                    const rowClass = row._class || 'COMMAND';
                    const entry = ELEMENTS[rowClass];
                    if (!entry) return;

                    const model = new entry.datamodel();
                    const painter = new entry.painter();
                    // center:trueにして、行のanchorを自身の中心ではなく左端
                    // (=bodyX)にする。「連続性のある処理のベース」の規則
                    // （要素の左端を線上に配置する）に合わせ、行同士を結ぶ
                    // Connectorがまっすぐな縦線になるようにする。
                    const rowData = model.normalize(row, { x: bodyX, y: rowY, width: 0, center: true });
                    rowData.redraw = data.redraw;
                    rowData.onElementClick = data.onElementClick;
                    painter.draw(g, rowData);

                    if (prevRowData) {
                        const connector = connectorModel.normalize(prevRowData.anchors.bottom, rowData.anchors.top);
                        connectorPainter.draw(g, connector);
                    }
                    prevRowData = rowData;

                    maxWidth = Math.max(maxWidth, rowData.size ? rowData.size.w : 0);
                    rowY = rowData.anchors.bottom.y + rowGap;
                });
                // 行の後ろに足したrowGapは、行間としては正しいが末尾の行の後ろ分は
                // TASK自身の高さには含めない（直後の共通のy += rowGapと二重に
                // なり、次のTASK/要素と重なってしまうため。datamodels/Parallel.js
                // のtaskHeight()と同じ考え方）。
                y = task.rows.length ? rowY - rowGap : y + rowHeight;
            } else {
                const rowData = {
                    cells: task.cells,
                    dividers: task.dividers,
                    font: data.font,
                    stroke: data.stroke,
                    chevron_depth: data.chevron_depth,
                    position: { x: bodyX, y },
                    size: { w: 0, h: rowHeight },
                    onElementClick: data.onElementClick,
                };
                commandPainter.draw(g, rowData);
                maxWidth = Math.max(maxWidth, rowData.size.w);
                y += rowHeight;
            }
            y += rowGap;
        });

        const totalHeight = data.tasks.length ? y - rowGap : 0;
        const totalWidth = bodyX + maxWidth;

        // 左端のブラケット（並行実行を表す矩形。先頭に挿入し、下に来るようにする）
        g.insert('rect', ':first-child')
            .attr('x', 0).attr('y', 0)
            .attr('width', data.bracket.width).attr('height', totalHeight)
            .attr('fill', 'none')
            .attr('stroke', data.stroke.color)
            .attr('stroke-width', data.stroke.width);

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
