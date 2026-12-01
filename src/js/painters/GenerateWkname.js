// GENERATE_WKNAME（ワークテーブル名の生成）の描画クラス。
// 正規化済みデータ（datamodels/GenerateWkname.js の出力）を、d3 の
// セレクション(place) に対して描画する。データの正規化には関知しない。
//
// 「代入先 ＜ 太字ラベル ┊(点線) 引数」の3セル構成。代入先とラベル/引数は
// テキスト量に合わせて幅を可変にするため、まず全テキストを描画してから
// 実測（getBBox）し、その幅を元に区切り位置・全体幅を決める。
// 引数（ワークテーブル名）のwbs_idが分かっていれば、そのセルをWBSページへの
// リンクにする。
import { attachClick } from './interactive.js';

const PADDING_LEFT = 12;
const PADDING_AFTER_TEXT = 14;
const DESCRIPTION_GAP = 16;

export default class GenerateWkname {
    draw (place, data) {
        const g = place.append('g').attr('class', 'pad-generate-wkname');

        const h = data.size.h;
        const notchDepth = data.notch.width;

        const targetText = g.append('text')
              .attr('x', PADDING_LEFT)
              .attr('y', h / 2)
              .attr('dominant-baseline', 'central')
              .style('font-family', data.font.family)
              .style('font-size', data.font.size)
              .attr('fill', data.font.color)
              .text(data.target_text);

        const targetWidth = targetText.node().getBBox().width;
        const notchX = PADDING_LEFT + targetWidth + PADDING_AFTER_TEXT;
        const labelX = notchX + notchDepth + PADDING_LEFT;

        const labelText = g.append('text')
              .attr('x', labelX)
              .attr('y', h / 2)
              .attr('dominant-baseline', 'central')
              .style('font-family', data.font.family)
              .style('font-size', data.font.size)
              .attr('fill', data.font.color)
              .text(data.label);

        const labelWidth = labelText.node().getBBox().width;
        const dividerX = labelX + labelWidth + PADDING_AFTER_TEXT;
        const argX = dividerX + PADDING_LEFT;

        const href = data.wbsId ? `/wbs/${data.wbsId}` : null;
        const argContainer = href ? g.append('a').attr('xlink:href', href).attr('href', href) : g;
        const argText = argContainer.append('text')
              .attr('x', argX)
              .attr('y', h / 2)
              .attr('dominant-baseline', 'central')
              .style('font-family', data.font.family)
              .style('font-size', data.font.size)
              .style('text-decoration', href ? 'underline' : null)
              .style('cursor', href ? 'pointer' : null)
              .attr('fill', data.font.color)
              .text(data.arg);

        const argWidth = argText.node().getBBox().width;
        const totalWidth = argX + argWidth + PADDING_LEFT;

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

        // ラベルと引数を区切る点線
        g.append('line')
            .attr('x1', dividerX).attr('y1', 0)
            .attr('x2', dividerX).attr('y2', h)
            .attr('stroke', data.stroke.color)
            .attr('stroke-width', data.stroke.width)
            .attr('stroke-dasharray', '2,3');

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
