// Terminal（開始/終了）の描画クラス。
// 正規化済みデータ（datamodels/Terminal.js の出力）を、d3 のセレクション
// (place) に対して描画する。データの正規化には関知しない。
import { attachClick } from './interactive.js';

export default class Terminal {
    draw (place, data) {
        const g = place.append('g')
              .attr('class', 'pad-terminal');

        g.append('circle')
            .attr('cx', data.center.x)
            .attr('cy', data.center.y)
            .attr('r', data.radius)
            .attr('fill', data.background.color)
            .attr('stroke', data.border.color)
            .attr('stroke-width', data.border.width);

        attachClick(g, data);

        return g;
    }
}
