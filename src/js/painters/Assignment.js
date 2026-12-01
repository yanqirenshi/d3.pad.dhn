// Assignment（代入文）の描画クラス。
// 正規化済みデータ（datamodels/Assignment.js の出力）を、d3 のセレクション
// (place) に対して描画する。データの正規化には関知しない。
//
// 代入先・値のどちらもテキスト量に合わせて幅を可変にするため、まず両方の
// テキストを描画してから実測（getBBox）し、その幅を元に区切り（＜）の位置・
// 全体幅を決める（Commandのセル描画と同じ考え方）。
import { attachClick } from './interactive.js';

const PADDING_LEFT = 12;
const PADDING_AFTER_TEXT = 14;
const DESCRIPTION_GAP = 16;

export default class Assignment {
    draw (place, data) {
        const g = place.append('g').attr('class', 'pad-assignment');

        const h = data.size.h;
        const notchDepth = data.notch.width;

        const targetText = g.append('text')
              .attr('x', PADDING_LEFT)
              .attr('y', h / 2)
              .attr('dominant-baseline', 'central')
              .style('font-family', data.font.family)
              .style('font-size', data.font.size)
              .attr('fill', data.font.color)
              .text(data.targets_text);

        const targetWidth = targetText.node().getBBox().width;
        const notchX = PADDING_LEFT + targetWidth + PADDING_AFTER_TEXT;
        const valueX = notchX + notchDepth + PADDING_LEFT;

        const valueText = g.append('text')
              .attr('x', valueX)
              .attr('y', h / 2)
              .attr('dominant-baseline', 'central')
              .style('font-family', data.font.family)
              .style('font-size', data.font.size)
              .attr('fill', data.font.color)
              .text(data.value_text);

        const valueWidth = valueText.node().getBBox().width;
        const totalWidth = valueX + valueWidth + PADDING_LEFT;

        const x = data.position.x;
        g.attr('transform', `translate(${x},${data.position.y})`);

        // 外枠（テキストより先に挿入し、下に来るようにする）
        g.insert('rect', ':first-child')
            .attr('width', totalWidth)
            .attr('height', h)
            .attr('fill', '#fff')
            .attr('stroke', data.stroke.color)
            .attr('stroke-width', data.stroke.width);

        // 代入先と値を区切る「＜」
        g.append('path')
            .attr('d', `M ${notchX + notchDepth} 0 L ${notchX} ${h / 2} L ${notchX + notchDepth} ${h}`)
            .attr('fill', 'none')
            .attr('stroke', data.stroke.color)
            .attr('stroke-width', data.stroke.width);

        if (data.description) {
            g.append('text')
                .attr('x', totalWidth + DESCRIPTION_GAP)
                .attr('y', h / 2)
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
            bottom: { x: anchorX, y: data.position.y + h },
        };

        attachClick(g, data);

        return g;
    }
}
