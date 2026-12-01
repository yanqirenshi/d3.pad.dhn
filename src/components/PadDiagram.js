import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';

import { useElementInspector } from './ElementInspector.js';

const ZOOM_EXTENT = [0.2, 5];

// libs/pad/js/Pad.js（データ+描画オーケストレータ）を d3 で SVG にマウントする
// 薄いReactラッパー。@yanqirenshi/d3.deployment の components/D3Deployment.js
// に倣い、実際の描画処理そのものはここには書かない。
//
// responsiveがtrueのときは、pad.canvasWidthを固定値ではなく実際の描画先
// コンテナの幅に合わせて描き直す（画面幅いっぱいに使う実スクリプトのPAD用）。
// 未指定（false）のときは、これまで通りpad.canvasWidthを固定幅として使う
// （PAD要素定義ページ側の見た目は変えない）。
//
// zoomableがtrueのときは、マウスホイールでの拡大縮小・ドラッグでの視点移動
// （d3.zoom）を有効にする。内容はsvg直下のg（layer）に描画し、zoomイベントは
// そのgのtransformだけを書き換える（Pad側の座標計算には影響しない）。
//
// heightを指定すると、その値でSVGの高さを固定する（内容が長い場合は
// zoomable併用でズーム/パンして見る想定）。未指定時はこれまで通り
// pad.draw()が返す内容の高さをそのまま使う（PAD要素定義ページ側の
// 見た目は変えない）。
// fillHeightがtrueのときは、固定値ではなく実際の描画先コンテナの高さ
// （親要素からflex/height:100%で渡された縦幅）に合わせてSVGの高さを
// 決める。コンテナ自身の高さをCSSで確保するため、この場合はコンテナ
// div自体にheight:100%を与える（SVGの内容量で高さを決めると循環して
// しまうため）。
export default function PadDiagram (props) {
    const pad = props.pad;
    const responsive = props.responsive;
    const zoomable = props.zoomable;
    const fixedHeight = props.height;
    const fillHeight = props.fillHeight;
    const containerRef = useRef(null);
    const svgRef = useRef(null);
    const layerRef = useRef(null);
    const [size, setSize] = useState({ width: pad.canvasWidth, height: fixedHeight || 80 });

    const selectElement = useElementInspector();

    useEffect(()=> {
        if (!zoomable || !svgRef.current) return;

        const svg = d3.select(svgRef.current);
        const layer = d3.select(layerRef.current);

        const zoom = d3.zoom()
              .scaleExtent(ZOOM_EXTENT)
              .on('zoom', (event)=> layer.attr('transform', event.transform));

        svg.call(zoom);

        return ()=> svg.on('.zoom', null);
    }, [zoomable]);

    useEffect(()=> {
        if (!layerRef.current) return;

        // アンマウント後（タブ切替等でこのcomponentが外れた後）に
        // ResizeObserverの通知が遅れて届くと、既にDOMから外れた
        // layerRef.current にpad.draw()しようとしてnull参照になる
        // （SetBlock等のpainterがgroupへのappend直後にnode()を
        // 使うため）。activeフラグで、片付け後の再描画を防ぐ。
        let active = true;

        const redraw = ()=> {
            if (!active || !layerRef.current) return;

            if (responsive && containerRef.current) {
                const width = containerRef.current.clientWidth;
                if (width > 0) pad.canvasWidth = width;
            }

            pad.onElementClick(selectElement);

            const place = d3.select(layerRef.current);
            const contentHeight = pad.draw(place);

            let height = fixedHeight || contentHeight;
            if (fillHeight && containerRef.current && containerRef.current.clientHeight > 0)
                height = containerRef.current.clientHeight;

            setSize({ width: pad.canvasWidth, height });
        };

        redraw();

        if ((!responsive && !fillHeight) || !containerRef.current) return ()=> { active = false; };

        const observer = new ResizeObserver(redraw);
        observer.observe(containerRef.current);
        return ()=> { active = false; observer.disconnect(); };
    }, [pad, responsive, fillHeight, fixedHeight, selectElement]);

    return (
        <div ref={containerRef} style={{width: responsive ? '100%' : size.width, height: fillHeight ? '100%' : undefined}}>
          <svg id="pad-canvas" ref={svgRef} width={size.width} height={size.height}
               style={{display: 'block', background: '#fff', cursor: zoomable ? 'grab' : undefined}}>
            <g ref={layerRef}></g>
          </svg>
        </div>
    );
}
