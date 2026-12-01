// Connector（要素間をつなぐ縦線）の描画クラス。
// 正規化済みデータ（datamodels/Connector.js の出力）を、d3 のセレクション
// (place) に対して描画する。
export default class Connector {
    draw (place, data) {
        return place.append('line')
            .attr('class', 'pad-connector')
            .attr('x1', data.from.x)
            .attr('y1', data.from.y)
            .attr('x2', data.to.x)
            .attr('y2', data.to.y)
            .attr('stroke', data.stroke.color)
            .attr('stroke-width', data.stroke.width);
    }
}
