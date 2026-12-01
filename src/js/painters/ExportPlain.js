// EXPORT（*なし）の描画クラス。
// 正規化済みデータ（datamodels/ExportPlain.js の出力）を、d3 のセレクション
// (place) に対して描画する。データの正規化には関知しない。
//
// セル（ラベル｜{SQL}｜出力先テーブル）の描画はpainters/Command.jsの
// drawCellsを再利用する（Export/ExportWkと同様、共通ロジックの再利用で
// あって要素としては別物）。
import { drawCells } from './Command.js';
import { attachClick } from './interactive.js';

const LABEL = 'EXPORT';
const DESCRIPTION_GAP = 16;

export default class ExportPlain {
    draw (place, data) {
        const g = place.append('g').attr('class', 'pad-export-plain');

        const cells = data.mode ? [LABEL, data.detail, data.mode, data.table] : [LABEL, data.detail, data.table];
        const dividers = data.mode
            ? ['dotted', 'solid', { type: 'chevron', direction: 'right' }]
            : ['dotted', { type: 'chevron', direction: 'right' }];
        const links = data.wbsId
            ? (data.mode ? [null, null, null, `/wbs/${data.wbsId}`] : [null, null, `/wbs/${data.wbsId}`])
            : undefined;

        const totalWidth = drawCells(g, {
            cells,
            dividers,
            links,
            font: data.font,
            stroke: data.stroke,
            chevron_depth: data.chevron_depth,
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
