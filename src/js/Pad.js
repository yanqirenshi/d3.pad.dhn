import ELEMENTS from './registry.js';

const DEFAULT_MARGIN = 24;
const DEFAULT_WIDTH = 200;
const DEFAULT_GAP = 180;

// PAD（Problem Analysis Diagram）の描画オーケストレータ。
// @yanqirenshi/d3.deployment の Rectum に倣い、要素ごとの
// データクラス(datamodels)・描画クラス(painters)を分離して保持する
// （実体は registry.js。painters/Foreach.js の本体行からも同じ
// レジストリを参照する）。対応する記号（要素）が増えるたびに、
// datamodels/painters にファイルを追加し、registry.js にエントリを
// 増やしていく。
export default class Pad {
    constructor (params) {
        this.canvasWidth = (params && params.width) || DEFAULT_WIDTH;
        this._gap = (params && params.gap!==undefined) ? params.gap : DEFAULT_GAP;
        this._margin = (params && params.margin!==undefined) ? params.margin : DEFAULT_MARGIN;
        // true の場合、内容量に応じて幅が変わる要素（COMMAND/PARALLEL）を
        // 全幅の中央に寄せて描画する。複数種類の要素を1本の幹でつなぐ
        // 実際のスクリプト全体図で使う（既定はfalseで、EXECUTE_DS_CMD等の
        // 単体定義ページの左寄せ表示は変わらない）。
        this._center = !!(params && params.center);

        this._datamodels = {};
        this._painters = {};
        for (const _class of Object.keys(ELEMENTS)) {
            this._datamodels[_class] = new ELEMENTS[_class].datamodel();
            this._painters[_class] = new ELEMENTS[_class].painter();
        }
        this._nodes = [];
        this._onElementClick = null;
    }

    data (nodes) {
        this._nodes = nodes || [];
        return this;
    }

    // 要素クリック時のコールバック（クリックされた要素のdataを受け取る）を
    // 登録する。@yanqirenshi/colonoscope 等でインスペクタ表示に使う想定
    // （libs/pad/components/PadDiagram.js参照）。未登録（null）でも問題ない
    // （painters/interactive.jsのattachClickがdata.onElementClickの有無を
    // 見て何もしない）。
    onElementClick (handler) {
        this._onElementClick = handler || null;
        return this;
    }

    // PADは要素を上から下へ一列に積み重ねた「幹」の構造を取る。
    // 各要素は { x: 左端, y: 上端, width: 使用可能幅, center: 中央寄せするか }
    // を受け取り、自分の形状（円で中央寄せ／矩形で全幅使用等）を決める。
    //
    // NOTE: 高さ(anchors.*.y)は常にデータから確定できるためここで積み上げに
    // 使えるが、幅依存の要素(COMMAND/PARALLEL)の中心x(anchors.*.x)はテキスト
    // 実測後でないと確定しない。そのため Connector の生成は layout() ではなく
    // draw() で全要素を描画した後に行う（要素間の隙間だけを描くので、
    // 描画順が前後しても要素本体と重ならず問題ない）。
    layout () {
        const margin = this._margin;
        const leftX = margin;
        const contentWidth = this.canvasWidth - margin * 2;
        let topY = margin;

        const elements = [];

        for (const core of this._nodes) {
            const model = this._datamodels[core._class];
            if (!model) continue;

            const data = model.normalize(core, { x: leftX, y: topY, width: contentWidth, center: this._center });
            elements.push(data);

            topY = data.anchors.bottom.y + this._gap;
        }

        const height = elements.length ? elements[elements.length - 1].anchors.bottom.y + margin : margin * 2;

        return { elements, height };
    }

    draw (place) {
        place.selectAll('*').remove();

        const { elements, height } = this.layout();

        // 1. 各要素を描画する（幅依存の要素はここでanchorsを実測確定する）。
        // redraw: このPAD全体を最初から描き直す関数。EXECUTE要素の「開く／
        // 閉じる」など、要素側の状態（_core側のフラグ）を変更した後に
        // レイアウトからやり直したい場合に使う。FOREACH/CASE/PARALLEL/
        // SET_BLOCKの各painterは、自分が受け取ったdata.redrawをそのまま
        // 本体の行（rowData.redraw）へ伝播させるため、どれだけ入れ子に
        // なっていても常にこのPADのdraw()に辿り着く。
        const redraw = () => this.draw(place);
        for (const data of elements) {
            const painter = this._painters[data._class];
            if (!painter) continue;
            data.redraw = redraw;
            data.onElementClick = this._onElementClick;
            painter.draw(place, data);
        }

        // 2. 開始要素の上端から終了要素の下端まで、PAD全体の縦線を最後に
        //    1本だけ引く（要素間の隙間だけでなく、要素の内部実装が自身の
        //    報告高さぶん描画しきれていない場合も、この1本でまとめて
        //    吸収できる。個々の要素（FOREACH/CASE等）が自分の内部だけで
        //    継ぎ足し線を用意する必要がなくなる）。中心x（anchor_at_spine）
        //    が要素間で揃っている前提の実スクリプト全体図（center:true）で
        //    意味を持つ描画方法。
        if (elements.length >= 2) {
            const top = elements[0].anchors.top;
            const bottom = elements[elements.length - 1].anchors.bottom;
            const connector = this._datamodels.CONNECTOR.normalize(top, bottom);
            this._painters.CONNECTOR.draw(place, connector);
        }

        // 3. 開始・終了ターミネータ（あれば）を、いま引いた縦線の上に来るよう
        //    最後に再描画する（開始の白丸・終了の丸の中で線が透けて見えない
        //    ようにするため）。
        const firstElement = elements[0];
        const lastElement = elements[elements.length - 1];
        if (firstElement && firstElement._class === 'TERMINAL') {
            this._painters.TERMINAL.draw(place, firstElement);
        }
        if (lastElement && lastElement._class === 'TERMINAL' && lastElement !== firstElement) {
            this._painters.TERMINAL.draw(place, lastElement);
        }

        return height;
    }
}
