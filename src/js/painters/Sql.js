// SQL（SQL($_SQL_AUTO_COMMIT_ON) { ... }）の描画クラス。
// 正規化済みデータ（datamodels/Sql.js の出力）を、d3 のセレクション(place)に
// 対して描画する。データの正規化には関知しない。
//
// セル（ラベル｜内容）の描画はpainters/Command.jsのdrawCellsを再利用する
// （Export/ExportWkと同様、共通ロジックの再利用であって要素としては別物）。
import { drawCells } from './Command.js';
import { attachClick } from './interactive.js';

const LABEL = 'SQL';
const DESCRIPTION_GAP = 16;

export default class Sql {
    draw (place, data) {
        const g = place.append('g').attr('class', 'pad-sql');

        const cells = data.table ? [LABEL, data.detail, data.table] : [LABEL, data.detail];
        const dividers = data.table ? ['dotted', 'solid'] : ['dotted'];

        const totalWidth = drawCells(g, {
            cells,
            dividers,
            font: data.font,
            stroke: data.stroke,
            chevron_depth: 0,
            height: data.size.h,
        });

        const x = data.position.x;
        g.attr('transform', `translate(${x},${data.position.y})`);

        // 外枠（テキストより先に挿入し、下に来るようにする）
        g.insert('rect', ':first-child')
            .attr('width', totalWidth)
            .attr('height', data.size.h)
            .attr('fill', '#fff')
            .attr('stroke', data.stroke.color)
            .attr('stroke-width', data.stroke.width);

        if (data.description) {
            g.append('text')
                .attr('x', totalWidth + DESCRIPTION_GAP)
                .attr('y', data.size.h / 2)
                .attr('dominant-baseline', 'central')
                .style('font-family', data.font.family)
                .style('font-size', data.font.size)
                .attr('fill', data.font.color)
                .text(data.description);
        }

        data.size.w = totalWidth;

        const anchorX = data.anchor_at_spine ? x : x + totalWidth / 2;
        data.anchors = {
            top: { x: anchorX, y: data.position.y },
            bottom: { x: anchorX, y: data.position.y + data.size.h },
        };

        attachClick(g, data);

        return g;
    }
}
