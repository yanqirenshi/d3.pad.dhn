// Command（EXECUTE_DS_CMD呼び出し）の描画クラス。
// 正規化済みデータ（datamodels/Command.js の出力）を、d3 のセレクション
// (place) に対して描画する。データの正規化には関知しない。
//
// 各セルの幅はテキスト量に合わせて可変にするため、まず全セルのテキストを
// 描画してから実測（getBBox）し、その幅を元にセル位置・区切り位置・
// 全体幅を決める（Assignmentと同じ考え方をセル数分に一般化したもの）。
//
// セルの描画ロジック（drawCells）は外枠（rect）を持たないため、
// painters/Parallel.js から複数行をひとつの外枠にまとめる用途でも
// そのまま再利用できる。
import { attachClick } from './interactive.js';

const PADDING_LEFT = 12;
const PADDING_AFTER_TEXT = 14;
const DESCRIPTION_GAP = 16;

// g: セルを描画するd3セレクション（外枠は描かない）。
// spec: { cells, dividers, font, stroke, chevron_depth, height, links? }
//   links（省略可）: cellsと同じ数だけ並ぶ配列で、リンク先のURLまたはnull。
//   指定したセルのテキストを<a>で包み、WBSページ等へのリンクにする
//   （EXECUTE要素のファイル名セル用。他の要素は指定しなければ従来通り）。
// 戻り値: 全セルを描画した後の全体幅。
export function drawCells (g, spec) {
    const h = spec.height;
    const chevronDepth = spec.chevron_depth;
    const links = spec.links || [];

    const textEls = spec.cells.map((text, i)=> {
        const href = links[i];
        const container = href ? g.append('a').attr('xlink:href', href).attr('href', href) : g;

        return container.append('text')
            .attr('y', h / 2)
            .attr('dominant-baseline', 'central')
            .style('font-family', spec.font.family)
            .style('font-size', spec.font.size)
            .style('text-decoration', href ? 'underline' : null)
            .style('cursor', href ? 'pointer' : null)
            .attr('fill', spec.font.color)
            .text(text);
    });
    const textWidths = textEls.map(t=> t.node().getBBox().width);

    const cellStartX = [];
    const dividers = []; // { type, x, depth, direction }
    let x = PADDING_LEFT;

    for (let i=0; i<spec.cells.length; i++) {
        cellStartX.push(x);
        x += textWidths[i];

        if (i < spec.dividers.length) {
            x += PADDING_AFTER_TEXT;
            const divider = spec.dividers[i];
            const isChevron = divider && 'chevron'===divider.type;
            const depth = isChevron ? chevronDepth : 0;
            dividers.push({
                type: isChevron ? 'chevron' : divider,
                direction: isChevron ? (divider.direction || 'left') : null,
                x,
                depth,
            });
            x += depth + PADDING_LEFT;
        } else {
            x += PADDING_LEFT;
        }
    }

    const totalWidth = x;

    textEls.forEach((t, i)=> t.attr('x', cellStartX[i]));

    dividers.forEach(d=> {
        if ('chevron'===d.type) {
            const apexX = 'right'===d.direction ? d.x + d.depth : d.x;
            const openX  = 'right'===d.direction ? d.x : d.x + d.depth;
            g.append('path')
                .attr('d', `M ${openX} 0 L ${apexX} ${h / 2} L ${openX} ${h}`)
                .attr('fill', 'none')
                .attr('stroke', spec.stroke.color)
                .attr('stroke-width', spec.stroke.width);
            return;
        }

        const line = g.append('line')
              .attr('x1', d.x).attr('y1', 0)
              .attr('x2', d.x).attr('y2', h)
              .attr('stroke', spec.stroke.color)
              .attr('stroke-width', spec.stroke.width);

        if ('dotted'===d.type)
            line.attr('stroke-dasharray', '2,3');
    });

    return totalWidth;
}

export default class Command {
    draw (place, data) {
        // 幅がテキスト実測に依存するため、先にローカル座標(0,0起点)で内容を
        // 描いてから、実測幅を使ってanchorsを確定する。描画位置(x)は常に
        // data.position.x からの左詰め（anchor_at_spineの有無で変わらない）。
        const g = place.append('g').attr('class', 'pad-command');

        const totalWidth = drawCells(g, {
            cells: data.cells,
            dividers: data.dividers,
            links: data.links,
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

        // anchor_at_spine=true（PAD全体を1本の縦線でつなぐ用途）のときは
        // 縦線の位置(=左端)をそのままanchorにする。falseのときは自分自身の
        // 中央をanchorにする（単体表示ページ用）。
        const anchorX = data.anchor_at_spine ? x : x + totalWidth / 2;
        data.anchors = {
            top: { x: anchorX, y: data.position.y },
            bottom: { x: anchorX, y: data.position.y + data.size.h },
        };

        attachClick(g, data);

        return g;
    }
}
